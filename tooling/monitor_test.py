"""Tests of deploy/monitor.py. `monitor_test.py serve <dir>` is the fake Telegram of check-deploy.sh."""

import contextlib
import io
import json
import os
import sys
import tempfile
import threading
import time
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest import mock

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "deploy"))
import monitor  # noqa: E402

TOKEN = "123456:fake-token-of-the-test"
CHAT = "42"
START = 1798772400  # 2027-01-01 10:00 in Vietnam
MINUTE, HOUR = 60, 3600


def telegram(folder):
    """Answers with the code in `status`, gives out `updates` once, and keeps each call in `calls`."""
    folder, one_at_a_time = Path(folder), threading.Lock()

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def do_POST(self):
            body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            method = self.path.rsplit("/", 1)[1]
            status, result = 200, True
            if method == "getUpdates":
                time.sleep(0.2)
                updates = folder / "updates"
                result = json.loads(updates.read_text("utf-8")) if updates.exists() else []
                result = [one for one in result if one["update_id"] >= body["offset"]]
            elif method == "sendMessage" and (folder / "status").exists():
                status = int((folder / "status").read_text())
            with one_at_a_time, open(folder / "calls", "a", encoding="utf-8") as calls:
                calls.write(json.dumps([status, method, body], ensure_ascii=False) + "\n")
            answer = {"ok": status == 200, "result": result}
            if status == 429:
                answer = {"ok": False, "error_code": 429, "parameters": {"retry_after": 1}}
            self.send_response(status)
            self.end_headers()
            self.wfile.write(json.dumps(answer).encode())

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    # A monitor that was stopped in the middle of a call is part of the tests.
    server.handle_error = lambda *_: None
    return server


def serve(folder):
    server = telegram(folder)
    port = Path(folder, "port")
    port.with_suffix(".tmp").write_text(str(server.server_address[1]))
    port.with_suffix(".tmp").replace(port)
    server.serve_forever()


def seen(container="a", status="running", health="healthy", restarts=0, exit=None, oom=False):
    return dict(id=container, status=status, health=health, restarts=restarts, exit=exit, oom=oom)


def error_line(**changes):
    """In the order and with the fields of logError in packages/core/src/request/log.server.ts."""
    line = {
        "time": "2027-01-01T03:00:00.000Z",
        "requestId": "7f3a0000-0000-4000-8000-000000000000",
        "kind": "loader",
        "method": "GET",
        "path": "/danh-muc",
        "status": 503,
        "name": "ApiError",
        "message": "unavailable",
        "stack": "ApiError: unavailable\n    at read (server/index.mjs:1:1)",
        "cause": "Error: connect ECONNREFUSED",
    }
    return json.dumps(line | changes)


def auth_line(event, **more):
    return json.dumps(
        {"time": "2027-01-01T03:00:00.000Z", "requestId": "1", "kind": "auth", "event": event} | more
    )


def update(text, chat=42, number=7, at=START):
    return {"update_id": number, "message": {"chat": {"id": chat}, "date": at, "text": text}}


class Rules(unittest.TestCase):
    def setUp(self):
        self.state = monitor.fresh(START)
        self.now = START

    def reload(self):
        self.state = json.loads(json.dumps(self.state))

    def watch(self, seconds, web, releasing=False):
        """Looks at web every 5 seconds, with a restart of the monitor before each look."""
        messages = []
        for _ in range(seconds // 5):
            self.now += 5
            self.reload()
            messages += monitor.check_services(self.state, self.now, {"web": web}, releasing)
        return messages

    def read(self, line, service="web"):
        self.reload()
        return monitor.read_line(self.state, self.now, service, line)

    def groups(self, later=0):
        self.now += later
        self.reload()
        return monitor.check_groups(self.state, self.now)

    def results(self, deploy=None, daily=None, before=None, later=0):
        self.now += later
        self.reload()
        return monitor.check_results(
            self.state, self.now, deploy or {}, {"daily": daily or {}, "deploy": before or {}}
        )


class Services(Rules):
    def test_down_and_well_again(self):
        self.assertEqual(self.watch(60, seen()), [])
        dead = seen(status="exited", health="unhealthy", exit=137, oom=True)
        self.assertEqual(self.watch(20, dead), [])
        [down] = self.watch(600, dead)
        self.assertEqual(
            down.text, "🔴 <b>Web không chạy</b>\nTừ 10:01, mã thoát 137, hết bộ nhớ."
        )
        self.assertFalse(down.silent)
        self.assertEqual(down.weight, monitor.SERVICE)
        self.assertEqual(self.watch(30, seen()), [])
        [well] = self.watch(600, seen())
        self.assertEqual(well.text, "🟢 <b>Web đã ổn lại</b>\nHỏng trong 10 phút 20 giây.")
        self.assertFalse(well.silent)

    def test_out_of_memory_only_when_docker_says_so(self):
        [down] = self.watch(60, seen(status="exited", exit=137))
        self.assertIn("mã thoát 137", down.text)
        self.assertNotIn("bộ nhớ", down.text)

    def test_unhealthy_and_missing(self):
        [down] = self.watch(60, seen(health="unhealthy"))
        self.assertIn("Web không khỏe", down.text)
        self.assertNotIn("mã thoát", down.text)
        self.state = monitor.fresh(self.now)
        [down] = self.watch(60, seen(container="", status="", health=""))
        self.assertIn("không thấy container", down.text)

    def test_no_health_check_is_well_when_it_runs(self):
        self.assertEqual(self.watch(60, seen(health="")), [])

    def test_not_well_until_thirty_seconds_in_a_row(self):
        self.watch(60, seen(status="exited", exit=1))
        for _ in range(5):
            self.assertEqual(self.watch(25, seen()), [])
            self.assertEqual(self.watch(25, seen(status="exited", exit=1)), [])
        self.assertEqual(len(self.watch(60, seen())), 1)

    def test_fast_restart_says_so_once_with_its_exit_code(self):
        self.watch(10, seen())
        self.assertEqual(self.watch(10, seen(health="starting", restarts=1, exit=7)), [])
        [message] = self.watch(600, seen(restarts=1))
        self.assertEqual(
            message.text, "🟠 <b>Web vừa tự khởi động lại</b>\nMã thoát 7."
        )
        self.assertFalse(message.silent)

    def test_restart_loop_is_one_message_each_ten_minutes(self):
        self.watch(5, seen())
        messages = []
        for restarts in range(1, 121):
            messages += self.watch(5, seen(health="starting", restarts=restarts, exit=1))
            messages += self.watch(5, seen(restarts=restarts))
        self.assertEqual(len(messages), 2)
        self.assertIn("60 lần", messages[1].text)

    def test_old_exit_code_is_not_the_cause_of_a_later_fault(self):
        self.watch(5, seen())
        self.watch(600, seen(restarts=1, exit=7))
        [down] = self.watch(60, seen(restarts=1, health="unhealthy"))
        self.assertNotIn("mã thoát", down.text)

    def test_restarts_of_a_told_fault_are_not_told_again(self):
        self.watch(5, seen())
        self.assertEqual(len(self.watch(60, seen(status="restarting", restarts=9, exit=1))), 1)
        [well] = self.watch(600, seen(restarts=9))
        self.assertIn("đã ổn lại", well.text)

    def test_a_new_container_or_a_start_by_hand_counts_from_zero(self):
        self.watch(5, seen(restarts=5))
        self.assertEqual(self.watch(60, seen(restarts=0)), [])
        self.assertEqual(self.watch(60, seen("b", restarts=3)), [])

    def test_a_container_that_is_gone_for_one_look(self):
        self.watch(5, seen(restarts=5))
        self.watch(5, seen(container="", status="", health=""))
        self.assertEqual(self.watch(60, seen(restarts=5)), [])


class Releases(Rules):
    dead = seen(status="exited", exit=1)

    def test_waits_for_the_lock_then_tells_at_once(self):
        self.assertEqual(self.watch(120, self.dead, releasing=True), [])
        self.assertEqual(len(self.watch(5, self.dead)), 1)

    def test_waits_five_minutes_at_most(self):
        self.assertEqual(self.watch(300, self.dead, releasing=True), [])
        self.assertEqual(len(self.watch(60, self.dead, releasing=True)), 1)

    def test_each_release_has_its_own_five_minutes(self):
        self.watch(300, seen(), releasing=True)
        self.watch(5, seen())
        self.assertEqual(self.watch(200, self.dead, releasing=True), [])

    def test_the_five_minutes_begin_with_the_fault(self):
        self.watch(360, seen(), releasing=True)
        self.assertEqual(self.watch(300, self.dead, releasing=True), [])
        self.assertEqual(len(self.watch(60, self.dead, releasing=True)), 1)

    def test_a_short_gap_of_a_release_is_silent(self):
        self.assertEqual(self.watch(60, self.dead, releasing=True), [])
        self.assertEqual(self.watch(60, seen("b")), [])

    def test_restarts_of_a_container_that_a_release_replaced(self):
        self.watch(5, seen())
        self.watch(5, seen("b"), releasing=True)
        self.watch(60, seen("b", "restarting", restarts=5, exit=1), releasing=True)
        self.assertEqual(self.watch(60, seen("c")), [])

    def test_one_message_for_each_release(self):
        good = dict(sha="1234567890", result="ok", reason="", time=str(START))
        [message] = self.results(good)
        self.assertIn("Đã phát hành bản 1234567", message.text)
        self.assertTrue(message.silent)
        self.assertEqual(message.weight, monitor.RESULT)
        self.assertEqual(self.results(good, later=HOUR), [])
        self.assertEqual(len(self.results(good | {"time": str(START + 9)})), 1)

    def test_the_same_failure_is_told_once(self):
        bad = dict(sha="1234567890", result="failed", reason="pull")
        [message] = self.results(bad | {"time": str(START)})
        self.assertIn("không tải được bản mới", message.text)
        self.assertFalse(message.silent)
        for turn in range(1, 30):
            when = str(START + turn * 300)
            self.assertEqual(self.results(bad | {"time": when}, later=300), [])
        for turn, count in enumerate([1, 0, 0]):
            other = bad | {"reason": "pull" if turn % 2 else "backup", "time": str(self.now + turn + 1)}
            self.assertEqual(len(self.results(other)), count)

    def test_a_registry_that_fails_again_another_day(self):
        bad = dict(sha="", result="failed", reason="pull")
        self.assertEqual(len(self.results(bad | {"time": str(START)})), 1)
        self.assertEqual(self.results(bad | {"time": str(START + 300)}, later=300), [])
        later = str(START + 24 * HOUR)
        self.assertEqual(len(self.results(bad | {"time": later}, later=24 * HOUR - 300)), 1)

    def test_a_release_that_went_back(self):
        bad = dict(sha="1234567890", result="rolled-back", reason="health", time=str(START))
        [message] = self.results(bad)
        self.assertIn("đã lùi về bản trước", message.text)
        self.assertIn("không khỏe", message.text)
        self.assertFalse(message.silent)

    def test_a_first_start_does_not_tell_an_old_release(self):
        old = dict(sha="1234567890", result="ok", reason="", time=str(START - HOUR))
        self.assertEqual(self.results(old), [])

    def test_a_broken_result_is_no_result(self):
        self.assertEqual(self.results({"time": "x"}, {"time": ""}, {"dump": "failed"}), [])


class Backups(Rules):
    good = dict(dump="ok", upload="ok")

    def at(self, result, hours):
        return result | {"time": str(START + hours * HOUR)}

    def test_a_failure_is_told_once_until_a_good_copy(self):
        bad = dict(dump="ok", upload="failed")
        [message] = self.results(daily=self.at(bad, 0))
        self.assertIn("không lên được R2", message.text)
        self.assertFalse(message.silent)
        self.assertEqual(message.weight, monitor.RESULT)
        self.assertEqual(self.results(daily=self.at(bad, 1), before=self.at(bad, 1)), [])
        self.assertEqual(self.results(daily=self.at(self.good, 2)), [])
        [message] = self.results(daily=self.at(dict(dump="failed", upload="off"), 3))
        self.assertIn("Sao lưu hỏng", message.text)

    def test_a_cleaning_that_fails_is_told_once_and_the_copy_stays_good(self):
        bad = self.good | dict(prune="failed")
        [message] = self.results(daily=self.at(bad, 0))
        self.assertIn("Chưa dọn được số liệu khách cũ", message.text)
        self.assertFalse(message.silent)
        self.assertEqual(self.results(daily=self.at(bad, 24), later=24 * HOUR), [])
        self.assertTrue(self.state["backup"]["last"][1])
        skipped = dict(dump="failed", upload="off", prune="off")
        self.assertEqual(len(self.results(daily=self.at(skipped, 25))), 1)
        self.assertEqual(len(self.results(daily=self.at(bad, 26))), 0)
        self.assertEqual(self.results(daily=self.at(self.good | dict(prune="ok"), 27)), [])
        both = dict(dump="ok", upload="failed", prune="failed")
        self.assertEqual(len(self.results(daily=self.at(both, 28))), 2)

    def test_a_memory_from_before_the_cleaning_still_works(self):
        del self.state["backup"]["unpruned"]
        bad = self.good | dict(prune="failed")
        self.assertEqual(len(self.results(daily=self.at(bad, 0))), 1)

    def test_a_copy_that_fails_in_the_second_of_a_good_one(self):
        self.assertEqual(self.results(daily=self.at(self.good, 0)), [])
        bad = self.at(dict(dump="failed", upload="off"), 0)
        self.assertEqual(len(self.results(daily=bad)), 1)
        self.assertEqual(self.results(daily=bad), [])

    def test_no_good_daily_copy_for_26_hours(self):
        self.assertEqual(self.results(daily=self.at(self.good, 0)), [])
        before = self.at(dict(dump="ok", upload="off"), 25)
        self.assertEqual(self.results(daily=self.at(self.good, 0), before=before, later=26 * HOUR), [])
        [message] = self.results(daily=self.at(self.good, 0), before=before, later=5)
        self.assertIn("26 giờ", message.text)
        self.assertEqual(self.results(daily=self.at(self.good, 0), before=before, later=HOUR), [])
        self.assertEqual(self.results(daily=self.at(self.good, 27)), [])
        self.assertEqual(len(self.results(daily=self.at(self.good, 27), later=27 * HOUR)), 1)

    def test_a_daily_copy_that_only_the_server_has_is_not_good(self):
        self.results(daily=self.at(self.good, 0))
        bad = self.at(dict(dump="ok", upload="failed"), 24)
        self.assertEqual(len(self.results(daily=bad, later=24 * HOUR)), 1)
        self.assertEqual(len(self.results(daily=bad, later=3 * HOUR)), 1)


class Lines(Rules):
    def test_the_first_error_at_once_and_the_rest_in_one(self):
        [message] = self.read(error_line())
        self.assertEqual(
            message.text,
            "🟠 <b>Lỗi mới trên web</b>\nApiError 503 ở /danh-muc\n"
            "Mã tham chiếu: 7f3a0000-0000-4000-8000-000000000000",
        )
        self.assertFalse(message.silent)
        self.assertEqual(message.weight, monitor.ERROR)
        for number in range(199):
            self.assertEqual(self.read(error_line(path=f"/p/{number}")), [])
        self.assertEqual(self.groups(599), [])
        [again] = self.groups(1)
        self.assertIn("199 lần trong 10 phút", again.text)
        self.assertEqual(self.groups(600), [])
        self.assertEqual(len(self.read(error_line())), 1)

    def test_a_kind_is_service_name_and_status(self):
        self.read(error_line())
        self.assertEqual(len(self.read(error_line(status=500))), 1)
        self.assertEqual(len(self.read(error_line(name="TypeError"))), 1)
        self.assertEqual(len(self.read(error_line(), "dashboard")), 1)

    def test_an_error_without_a_status_is_500(self):
        line = json.loads(error_line(name="TypeError"))
        del line["status"]
        self.assertIn("TypeError 500", self.read(json.dumps(line))[0].text)

    def test_the_browser_and_refusals_never_alarm(self):
        self.assertEqual(self.read(error_line(kind="browser")), [])
        self.assertEqual(self.read(error_line(status=409)), [])
        self.assertEqual(self.state["errors"], [])

    def test_a_shop_that_is_not_open_yet_is_no_error(self):
        line = error_line(message="Request failed: 503 not-open", path="/")
        self.assertEqual(self.read(line), [])
        self.assertEqual(self.state["hours"], {})
        self.assertEqual(len(self.read(error_line())), 1)

    def test_lines_that_are_no_error(self):
        deep = "[" * 200_000
        for line in ("", "Listening on :3000", error_line()[:80], "[1]", "null", deep, "x" * 1_000_000):
            with self.subTest(line=line[:20]):
                self.assertEqual(self.read(line), [])

    def test_text_of_a_log_is_cut_then_escaped(self):
        [message] = self.read(error_line(path="/<b>" + "&" * 5000, name="<i>" * 500, requestId="&" * 900))
        self.assertIn("/&lt;b&gt;&amp;", message.text)
        self.assertLess(len(message.text), 4096)
        for status in range(501, 510):
            self.read(error_line(status=status, path="&" * 5000, name="&" * 500, requestId="&" * 900))
        self.assertLess(len(monitor.answer(self.state, self.now, update("/loi"), CHAT).text), 4096)

    def test_half_a_character_can_be_sent_and_saved(self):
        [message] = self.read(error_line(path="/\ud83d"))
        self.assertIn("/?", message.text)
        with tempfile.TemporaryDirectory() as folder:
            monitor.save(Path(folder, "monitor.json"), self.state)

    def test_a_blocked_address_is_told_once_an_hour(self):
        blocked = auth_line("sign-in-blocked", address="203.0.113.7")
        [message] = self.read(blocked)
        self.assertIn("203.0.113.7", message.text)
        self.assertFalse(message.silent)
        self.now += 59 * MINUTE
        self.assertEqual(self.read(blocked) + self.groups(0), [])
        self.now += MINUTE
        self.assertEqual(len(self.read(blocked)), 1)

    def test_many_blocked_addresses_are_one_message(self):
        self.assertEqual(len(self.read(auth_line("sign-in-blocked", address="203.0.113.7"))), 1)
        for number in range(200):
            self.assertEqual(self.read(auth_line("sign-in-blocked", address=f"2001:db8::{number}")), [])
        self.assertEqual(self.groups(599), [])
        [message] = self.groups(1)
        self.assertIn("200 địa chỉ", message.text)
        self.assertIn("2001:db8::0", message.text)
        self.assertLess(len(message.text), 1000)
        self.assertEqual(self.groups(HOUR), [])

    def test_blocked_without_an_address(self):
        self.assertIn("không rõ", self.read(auth_line("sign-in-blocked"))[0].text)

    def test_signed_in_is_silent_and_other_events_say_nothing(self):
        [message] = self.read(auth_line("signed-in", address="203.0.113.7", account="a1"), "dashboard")
        self.assertTrue(message.silent)
        self.assertIn("203.0.113.7", message.text)
        for event in ("sign-in-failed", "password-changed", "role-changed", "new-one"):
            self.assertEqual(self.read(auth_line(event, address="203.0.113.7")), [])


class Machine(Rules):
    def check(self, disk=50, free=900, swap=0):
        self.now += 60
        self.reload()
        return monitor.check_machine(self.state, self.now, disk, free, swap)

    def test_three_in_a_row_then_back(self):
        for bad, word in (({"disk": 86}, "86 %"), ({"free": 149}, "149 MB"), ({"swap": 1025}, "1025 MB")):
            with self.subTest(bad):
                self.assertEqual(self.check(**bad) + self.check(**bad) + self.check(), [])
                self.assertEqual(self.check(**bad) + self.check(**bad), [])
                [message] = self.check(**bad)
                self.assertIn(word, message.text)
                self.assertFalse(message.silent)
                self.assertEqual(self.check(**bad), [])
                [back] = self.check() + self.check() + self.check() + self.check()
                self.assertIn("đã ổn lại", back.text)

    def test_the_limits_themselves_are_fine(self):
        for _ in range(5):
            self.assertEqual(self.check(disk=85, free=150, swap=1024), [])


class Daily(Rules):
    def test_at_eight_once_a_day(self):
        self.read(error_line())
        self.results(daily=dict(dump="ok", upload="ok", time=str(START - 8 * HOUR)))
        monitor.check_machine(self.state, self.now, 43, 1200, 12)
        self.state["running"] = "abcdef1234"
        self.assertEqual(monitor.daily(self.state, self.now), [])
        self.assertEqual(monitor.daily(self.state, START + 22 * HOUR - 1), [])
        self.reload()
        [message] = monitor.daily(self.state, START + 22 * HOUR)
        self.assertTrue(message.silent)
        for part in ("abcdef1", "Lỗi 24 giờ qua: 1", "02:00 01/01", "43 %", "1200 MB"):
            self.assertIn(part, message.text)
        self.reload()
        self.assertEqual(monitor.daily(self.state, START + 23 * HOUR), [])
        [message] = monitor.daily(self.state, START + 50 * HOUR)
        self.assertIn("Lỗi 24 giờ qua: 0", message.text)


class Commands(Rules):
    def ask(self, *args, **kwargs):
        return monitor.answer(self.state, self.now, update(*args, **kwargs), CHAT)

    def test_only_the_owner_gets_an_answer(self):
        for text in ("/trangthai", "/loi", "/tatthongbao", "/trogiup"):
            self.assertIsNone(self.ask(text, chat=43))
        self.assertEqual(self.state["quiet_until"], 0)
        self.assertEqual(self.state["update"], 8)
        for odd in ({"update_id": 9}, {"update_id": 9, "message": {}}, {"update_id": 9, "message": {"chat": {}}}):
            self.assertIsNone(monitor.answer(self.state, self.now, odd, CHAT))

    def test_status_errors_and_help(self):
        self.watch(60, seen(status="exited", exit=1))
        self.assertIn("Đang hỏng: Web", self.ask("/trangthai").text)
        self.assertIn("Chưa có lỗi", self.ask("/loi").text)
        for number in range(7):
            self.read(error_line(path=f"/p/{number}"))
        text = self.ask("/loi@khanh_linh_bot").text
        self.assertEqual(text.count("ApiError 503"), 5)
        self.assertLess(text.index("/p/6"), text.index("/p/2"))
        self.assertNotIn("/p/1\n", text)
        for text in ("/trogiup", "xin chào", ""):
            self.assertIn("/tatthongbao", self.ask(text).text)

    def test_quiet_for_an_hour_except_services(self):
        self.ask("/tatthongbao")
        self.reload()
        for weight, silent in ((monitor.RESULT, True), (monitor.SERVICE, False)):
            self.state["queue"] = []
            monitor.enqueue(self.state, [monitor.Message("x", False, weight)])
            self.assertEqual(monitor.next_message(self.state, START + HOUR - 1), ("x", silent))
            self.assertEqual(monitor.next_message(self.state, START + HOUR), ("x", False))

    def test_an_old_wish_for_quiet_has_ended(self):
        self.ask("/tatthongbao", at=START - 2 * HOUR)
        self.assertLess(self.state["quiet_until"], START)


class Waiting(Rules):
    def test_a_full_queue_drops_errors_and_keeps_faults(self):
        put = lambda text, silent, weight: monitor.enqueue(self.state, [monitor.Message(text, silent, weight)])
        put("release", True, monitor.RESULT)
        put("disk", False, monitor.OTHER)
        for number in range(120):
            put(f"error {number}", False, monitor.ERROR)
        texts = [text for text, *_ in self.state["queue"]]
        self.assertEqual(len(texts), 100)
        self.assertEqual(texts[:3], ["release", "disk", "error 22"])
        for number in range(120):
            put(f"fault {number}", False, monitor.SERVICE)
        texts = [text for text, *_ in self.state["queue"]]
        self.assertEqual(texts, ["release"] + [f"fault {number}" for number in range(120)])


class Memory(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.path = Path(folder.name, "monitor.json")

    def test_a_broken_file_starts_fresh_and_says_so(self):
        for text in ("", "{", "[]", "\x00\x00"):
            with self.subTest(text):
                self.path.write_text(text)
                state, [message] = monitor.load(self.path, START)
                self.assertEqual(state, monitor.fresh(START))
                self.assertIn("mất", message.text)
                monitor.save(self.path, state)
                self.assertEqual(monitor.load(self.path, START + 9), (state, []))

    def test_the_first_start_is_quiet(self):
        self.assertEqual(monitor.load(self.path, START), (monitor.fresh(START), []))


class Logs(unittest.TestCase):
    def test_the_last_death_and_its_own_lack_of_memory(self):
        oom = "oom <no value>\n"
        self.assertEqual(monitor.last_death(f"{oom}die 137\n"), {"exit": 137, "oom": True})
        self.assertEqual(monitor.last_death(f"{oom}die 137\ndie 1\n"), {"exit": 1, "oom": False})
        self.assertEqual(monitor.last_death(None), {})

    def test_reads_long_split_and_foreign_lines(self):
        stamp = b"2027-01-01T03:00:00.00000000%dZ "
        split = stamp % 2 + b'{"a":"xx' + stamp % 2 + b'yy"}\n'
        log = io.BytesIO(
            b"Error response from daemon: no such container\n"
            + stamp % 1 + b"x" * 1_000_000 + b"\n"
            + split
            + stamp % 3 + b"\xff cut"
        )
        read = list(monitor.read_log(log))
        self.assertEqual([when[-3:] for when, _ in read], ["01Z", "02Z", "03Z"])
        self.assertLess(len(read[0][1]), 100_000)
        self.assertEqual(json.loads(read[1][1]), {"a": "xxyy"})


class Shell(unittest.TestCase):
    """The loop with a fake Telegram and a fake look at the server."""

    def setUp(self):
        folder = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        (self.root / "state").mkdir()
        self.server = telegram(self.root)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        self.api = f"http://127.0.0.1:{self.server.server_address[1]}/bot{TOKEN}"
        self.printed = io.StringIO()
        for patch in (
            mock.patch.multiple(monitor, TICK=0.05, RETRY=0.05, GAP=0.01),
            mock.patch.object(monitor, "look", lambda *_: {"web": seen()}),
            mock.patch.object(monitor, "follow", lambda *_: None),
            mock.patch.object(monitor, "lock_held", lambda *_: False),
            mock.patch.object(monitor, "machine", lambda *_: (1, 999, 0)),
            contextlib.redirect_stderr(self.printed),
        ):
            patch.__enter__()
            self.addCleanup(patch.__exit__, None, None, None)

    def calls(self, method="sendMessage"):
        try:
            lines = (self.root / "calls").read_text("utf-8").split("\n")[:-1]
        except FileNotFoundError:
            return []
        calls = [json.loads(line) for line in lines]
        return [(status, body) for status, name, body in calls if name == method]

    def run_until(self, done):
        stopped = threading.Event()
        watch = threading.Thread(target=monitor.watch, args=(self.root, self.api, CHAT, stopped), daemon=True)
        watch.start()
        end = time.monotonic() + 15
        while not done() and time.monotonic() < end:
            time.sleep(0.02)
        stopped.set()
        watch.join(10)
        self.assertFalse(watch.is_alive())
        self.assertTrue(done(), self.calls())

    def leave(self, *messages):
        state = monitor.fresh(time.time())
        monitor.enqueue(state, [monitor.Message(text, False, monitor.RESULT) for text in messages])
        monitor.save(self.root / "state" / "monitor.json", state)

    def test_keeps_a_message_through_429_500_and_a_restart(self):
        self.leave("một", "hai")
        for status in ("429", "500"):
            (self.root / "status").write_text(status)
            self.run_until(lambda: status in str(self.calls()[-1:]))
        refused = len(self.calls())
        (self.root / "status").write_text("200")
        self.run_until(lambda: len(self.calls()) >= refused + 2)
        self.assertEqual([body["text"] for _, body in self.calls()[refused:]], ["một", "hai"])
        self.assertEqual(self.calls()[-1][1]["parse_mode"], "HTML")
        self.run_until(lambda: len(self.calls("getUpdates")) > 2)
        self.assertEqual(len(self.calls()), refused + 2)
        everything = self.printed.getvalue() + (self.root / "state" / "monitor.json").read_text("utf-8")
        self.assertNotIn(TOKEN, everything)

    def test_waits_as_long_as_telegram_asks(self):
        (self.root / "status").write_text("429")
        self.assertEqual(monitor.call(self.api, "sendMessage", text="x"), (429, 1))

    def test_a_message_that_telegram_refuses_does_not_hold_the_others(self):
        self.leave("một", "hai")
        (self.root / "status").write_text("400")
        self.run_until(lambda: {"một", "hai"} <= {body["text"] for _, body in self.calls()})

    def test_answers_the_owner_once_and_a_stranger_never(self):
        asked = [update("/loi", chat=43, number=5), update("/loi", number=6)]
        (self.root / "updates").write_text(json.dumps(asked))
        self.run_until(lambda: self.calls())
        before = len(self.calls("getUpdates"))
        self.run_until(lambda: len(self.calls("getUpdates")) > before + 2)
        [(_, body)] = self.calls()
        self.assertEqual(body["chat_id"], CHAT)
        [(_, commands), *_] = self.calls("setMyCommands")
        self.assertEqual(commands["scope"], {"type": "chat", "chat_id": CHAT})
        self.assertEqual(len(commands["commands"]), 4)
        self.assertEqual(self.calls("getUpdates")[0][1]["allowed_updates"], ["message"])

    def test_no_error_shows_the_token(self):
        self.server.shutdown()
        self.server.server_close()
        for api in (self.api, "http://127.0.0.1:1/bot" + TOKEN, f"http://127.0.0.1:1/bot {TOKEN}", TOKEN):
            self.assertEqual(monitor.call(api, "getMe")[0], 0)
        self.assertNotEqual(self.printed.getvalue(), "")
        self.assertNotIn(TOKEN, self.printed.getvalue())

    def test_a_rule_that_breaks_does_not_stop_the_others(self):
        self.leave("một")
        with mock.patch.object(monitor, "check_services", side_effect=KeyError("x")):
            self.run_until(lambda: self.calls())
        self.assertIn("KeyError", self.printed.getvalue())


class Settings(unittest.TestCase):
    def start(self, text):
        with tempfile.TemporaryDirectory() as folder, mock.patch.dict(os.environ, KL_ROOT=folder):
            Path(folder, ".env").write_text(text)
            with (
                contextlib.redirect_stderr(io.StringIO()) as printed,
                mock.patch.object(monitor, "watch") as watch,
                mock.patch.object(threading, "excepthook"),
                mock.patch("signal.signal"),
            ):
                monitor.main()
            self.assertNotIn(TOKEN, printed.getvalue())
            return watch.called

    def test_rests_without_settings(self):
        for text in (
            "",
            "TELEGRAM_BOT_TOKEN=\nTELEGRAM_CHAT_ID=\n",
            f"TELEGRAM_BOT_TOKEN={TOKEN}\n",
            f'TELEGRAM_BOT_TOKEN="{TOKEN}"\nTELEGRAM_CHAT_ID=42\n',
        ):
            self.assertFalse(self.start(text))
        self.assertTrue(self.start(f"# x\nTELEGRAM_BOT_TOKEN={TOKEN}\r\nTELEGRAM_CHAT_ID=42\r\n"))


if __name__ == "__main__":
    if sys.argv[1:2] == ["serve"]:
        serve(sys.argv[2])
    else:
        unittest.main()
