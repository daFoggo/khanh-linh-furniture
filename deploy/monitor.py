"""Tells the owner on Telegram about a fault on this server. Python 3.11, no packages. See docs/deploy.md."""

import html
import json
import os
import queue
import re
import shutil
import signal
import subprocess
import sys
import threading
import time
import traceback
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import NamedTuple

# What a full queue drops first, errors and silent news before OTHER. RESULT and SERVICE are never dropped, and only SERVICE breaks the quiet hour.
ERROR, OTHER, RESULT, SERVICE = range(4)

TICK = 5
RETRY = 10
GAP = 1
POLL = 50
LINE = 64 * 1024

DOWN_AFTER, WELL_AFTER, HOLD = 20, 30, 300
TEN_MINUTES, HOUR, BACKUP_AGE = 600, 3600, 26 * 3600

VIETNAM = timezone(timedelta(hours=7))
LABELS = {
    "web": "Web",
    "dashboard": "Trang quản trị",
    "postgres": "Database",
    "cloudflared": "Đường hầm Cloudflare",
    "docker": "Docker",
}
REASONS = {
    "pull": "không tải được bản mới từ kho gói",
    "unpack": "không mở được gói của bản mới",
    "database": "database không trả lời",
    "backup": "sao lưu trước khi phát hành hỏng",
    "migration": "không cập nhật được database",
    "health": "bản mới không khỏe sau khi chạy",
    "rollback": "bản mới không khỏe, và lùi về bản trước cũng hỏng",
    "switch": "bản mới đang chạy nhưng bước dọn cuối cùng hỏng",
    "interrupted": "bị dừng giữa chừng",
}
COMMANDS = {
    "trangthai": "Máy chủ đang thế nào",
    "loi": "5 lỗi gần nhất",
    "tatthongbao": "Im lặng 1 giờ, trừ khi web hỏng",
    "trogiup": "Các lệnh",
}


class Message(NamedTuple):
    text: str
    silent: bool
    weight: int


# Rules: functions of the state, the time and what was seen. The state holds only what JSON can.


def fresh(now):
    return {
        "since": now,
        "services": {},
        "groups": {},
        "blocked": {"told": {}, "last": 0, "count": 0, "first": []},
        "errors": [],
        "hours": {},
        "release": {"time": 0, "told": {}},
        "backup": {
            "seen": {},
            "failed": False,
            "unpruned": False,
            "old": False,
            "good": now,
            "last": None,
        },
        "machine": {},
        "running": "",
        "daily": day(now),
        "quiet_until": 0,
        "update": 0,
        "logs": {},
        "queue": [],
    }


def local(at):
    return datetime.fromtimestamp(at, VIETNAM)


def clock(at):
    return local(at).strftime("%H:%M")


def moment(at):
    return local(at).strftime("%H:%M %d/%m")


def day(at):
    """The day that began at 8:00."""
    return local(at - 8 * HOUR).date().isoformat()


def duration(seconds):
    hours, rest = divmod(int(seconds), HOUR)
    minutes, seconds = divmod(rest, 60)
    parts = ((hours, "giờ"), (minutes, "phút"), (0 if hours else seconds, "giây"))
    return " ".join(f"{amount} {unit}" for amount, unit in parts if amount) or "0 giây"


def cut(text, limit):
    text = str(text).encode(errors="replace").decode()
    return html.escape(text if len(text) <= limit else text[: limit - 1] + "…", quote=False)


def note(mark, title, *lines):
    return "\n".join([f"{mark} <b>{title}</b>", *(line for line in lines if line)])


def sentence(*parts):
    text = ", ".join(part for part in parts if part)
    return f"{text[0].upper()}{text[1:]}." if text else ""


def number(text):
    try:
        return int(text)
    except (TypeError, ValueError):
        return 0


def check_services(state, now, services, releasing):
    if releasing:
        state.setdefault("releasing", now)
    else:
        state.pop("releasing", None)

    messages = []
    for name, seen in services.items():
        label = LABELS[name]
        old = state["services"].setdefault(name, {"id": "", "restarts": 0, "fell": 0})
        # A slow release stops a service late, so the five minutes begin with its fault.
        hold = releasing and now - max(state["releasing"], old.get("bad", 0)) < HOLD
        rise = 0
        if seen["id"]:
            if old["id"] != seen["id"]:
                old.update(id=seen["id"], restarts=seen["restarts"], fell=0)
            # Docker counts from zero again after a start by hand.
            rise = seen["restarts"] - (old["restarts"] if seen["restarts"] >= old["restarts"] else 0)
            old["restarts"] = seen["restarts"]

        cause = ""
        if seen["exit"] is not None:
            cause = f"mã thoát {seen['exit']}" + (", hết bộ nhớ" if seen["oom"] else "")
        if rise:
            old["fell"] += rise
            old["fell_cause"] = cause

        if seen["status"] == "running" and seen["health"] in ("", "healthy"):
            old.pop("cause", None)
            if old.get("told"):
                old["fell"] = 0
                good = old.setdefault("good", now)
                if now - good >= WELL_AFTER and not hold:
                    lasted = f"Hỏng trong {duration(good - old['bad'])}."
                    messages.append(Message(note("🟢", f"{label} đã ổn lại", lasted), False, SERVICE))
                    for key in ("told", "good", "bad"):
                        del old[key]
            else:
                old.pop("bad", None)
                if old["fell"] and not hold and now - old.get("fell_told", 0) >= TEN_MINUTES:
                    times = f"{old['fell']} lần" if old["fell"] > 1 else ""
                    text = note(
                        "🟠", f"{label} vừa tự khởi động lại", sentence(times, old["fell_cause"])
                    )
                    messages.append(Message(text, False, SERVICE))
                    old.update(fell=0, fell_told=now)
            continue

        old.pop("good", None)
        bad = old.setdefault("bad", now)
        if cause:
            old["cause"] = cause
        if now - bad >= DOWN_AFTER and not old.get("told") and not hold:
            gone = name != "docker" and not seen["id"]
            why = "không thấy container" if gone else old.get("cause")
            state_word = "không khỏe" if seen["status"] == "running" else "không chạy"
            text = note("🔴", f"{label} {state_word}", sentence(f"từ {clock(bad)}", why))
            messages.append(Message(text, False, SERVICE))
            old["told"] = True
    return messages


def check_results(state, now, deploy, backup):
    messages = []
    release, when = state["release"], number(deploy.get("time"))
    if when and when != release["time"]:
        # Without a memory, a result of long ago is no news.
        news = release["time"] or now - when < TEN_MINUTES
        release["time"] = when
        sha, result, reason = (deploy.get(key, "") for key in ("sha", "result", "reason"))
        name = f"bản {cut(sha[:7], 7)}" if sha else "bản mới"
        if result == "ok":
            release["told"] = {}
            text = note("🟢", f"Đã phát hành {name}", f"Lúc {moment(when)}.")
            told = False
        else:
            key = f"{sha} {reason}"
            last = release["told"].get(key)
            # Runs without a failure leave no result, so a long gap in one that names no release is a new fault.
            told = last is not None and (sha != "" or when - last < HOUR)
            release["told"][key] = when
            back = ", đã lùi về bản trước" if result == "rolled-back" else ""
            why = f"Lý do: {REASONS.get(reason) or cut(reason, 100)}."
            text = note("🔴", f"Phát hành {name} hỏng{back}", f"Lúc {moment(when)}.", why)
        if news and not told:
            messages.append(Message(text, result == "ok", RESULT))

    memory = state["backup"]
    for kind, seen in sorted(backup.items(), key=lambda item: number(item[1].get("time"))):
        when = number(seen.get("time"))
        if not when or seen == memory["seen"].get(kind):
            continue
        memory["seen"][kind] = seen
        dumped = seen.get("dump") == "ok"
        good = dumped and seen.get("upload") in ("ok", "off")
        memory["last"] = [when, good]
        if good:
            memory["failed"] = False
            if kind == "daily":
                memory.update(good=when, old=False)
        elif not memory["failed"]:
            memory["failed"] = True
            copy = "Bản hằng đêm" if kind == "daily" else "Bản trước khi phát hành"
            title, rest = (
                ("Bản sao lưu không lên được R2", "chỉ còn nằm trên máy chủ")
                if dumped
                else ("Sao lưu hỏng", "chưa tạo được")
            )
            text = note("🔴", title, f"{copy} lúc {moment(when)} {rest}.")
            messages.append(Message(text, False, RESULT))
        if seen.get("prune") == "ok":
            memory["unpruned"] = False
        elif seen.get("prune") == "failed" and not memory.get("unpruned"):
            memory["unpruned"] = True
            text = note(
                "🔴",
                "Chưa dọn được số liệu khách cũ",
                f"Lượt dọn sau bản sao lưu lúc {moment(when)} hỏng. Bản sao lưu vẫn còn.",
            )
            messages.append(Message(text, False, RESULT))
    if now - memory["good"] > BACKUP_AGE and not memory["old"]:
        memory["old"] = True
        text = note(
            "🔴",
            "Đã hơn 26 giờ không có bản sao lưu hằng đêm tốt",
            f"Tính từ {moment(memory['good'])}.",
        )
        messages.append(Message(text, False, RESULT))
    return messages


def read_line(state, now, service, text):
    try:
        line = json.loads(text)
    except (ValueError, RecursionError):
        return []
    if not isinstance(line, dict):
        return []
    kind, where = line.get("kind"), LABELS[service].lower()

    if kind == "auth":
        address = str(line.get("address") or "không rõ")[:45]
        if line.get("event") == "signed-in":
            text = note("🔵", "Có người đăng nhập trang quản trị", f"Địa chỉ {cut(address, 45)}.")
            return [Message(text, True, ERROR)]
        if line.get("event") == "sign-in-blocked":
            blocked = state["blocked"]
            if now - blocked["told"].get(address, 0) >= HOUR:
                blocked["told"].pop(address, None)
                blocked["told"][address] = now
                # shortcut: an address may be told twice in an hour once 1,000 others came after it, raise the limit when that happens
                while len(blocked["told"]) > 1000:
                    del blocked["told"][next(iter(blocked["told"]))]
                blocked["count"] += 1
                blocked["first"] = [*blocked["first"], address][:10]
                return check_blocked(state, now)
        return []

    if kind not in ("function", "loader", "route", "console"):
        return []
    # The page "Shop chưa mở web", which the watcher outside opens every minute.
    if line.get("message") == "Request failed: 503 not-open":
        return []
    status = line.get("status", 500)
    if isinstance(status, int) and status < 500:
        return []
    try:
        at = datetime.fromisoformat(line["time"]).timestamp()
    except (KeyError, TypeError, ValueError):
        at = now
    error = {
        "time": at,
        "service": where,
        "what": f"{str(line.get('name') or 'Error')[:30]} {str(status)[:5]}",
        "path": str(line.get("path") or "")[:201],
        "id": str(line.get("requestId") or "")[:37],
    }
    state["errors"] = [error, *state["errors"]][:5]
    hour = str(int(at // HOUR))
    state["hours"][hour] = state["hours"].get(hour, 0) + 1

    key = f"{service} {error['what']}"
    group = state["groups"].get(key)
    if group:
        group.update(count=group["count"] + 1, error=error)
        return []
    state["groups"][key] = {"since": now, "count": 0}
    return [Message(note("🟠", f"Lỗi mới trên {where}", *describe(error, 200)), False, ERROR)]


def describe(error, path):
    what = cut(error["what"], 36)
    return (
        f"{what} ở {cut(error['path'], path)}" if error["path"] else what,
        f"Mã tham chiếu: {cut(error['id'], 36)}" if error["id"] else "",
    )


def check_blocked(state, now):
    blocked = state["blocked"]
    if not blocked["count"] or now - blocked["last"] < TEN_MINUTES:
        return []
    count, first = blocked["count"], [cut(address, 45) for address in blocked["first"]]
    blocked.update(last=now, count=0, first=[])
    if count == 1:
        title, text = "Một địa chỉ bị chặn vì đăng nhập sai quá nhiều", f"Địa chỉ {first[0]}."
    else:
        title = f"{count} địa chỉ bị chặn vì đăng nhập sai quá nhiều"
        text = ", ".join(first) + (f" và {count - len(first)} địa chỉ khác." if count > len(first) else ".")
    return [Message(note("🟠", title, text), False, OTHER)]


def check_groups(state, now):
    messages = check_blocked(state, now)
    for key, group in list(state["groups"].items()):
        if now - group["since"] < TEN_MINUTES:
            continue
        if not group["count"]:
            del state["groups"][key]
            continue
        error = group["error"]
        title = f"Lỗi trên {error['service']}: thêm {group['count']} lần trong 10 phút"
        text = note("🟠", title, "Lần cuối:", *describe(error, 200))
        messages.append(Message(text, False, ERROR))
        state["groups"][key] = {"since": now, "count": 0}
    return messages


def check_machine(state, now, disk, free, swap):
    messages = []
    for name, value, over, label, unit in (
        ("disk", disk, disk > 85, "Ổ đĩa đã dùng", "%"),
        ("free", free, free < 150, "RAM còn", "MB"),
        ("swap", swap, swap > 1024, "Swap đã dùng", "MB"),
    ):
        old = state["machine"].setdefault(name, {"told": False, "run": 0})
        old["value"] = value
        old["run"] = old["run"] + 1 if over != old["told"] else 0
        if old["run"] < 3:
            continue
        old.update(told=over, run=0)
        mark, title = ("🔴", "Máy chủ sắp hết chỗ") if over else ("🟢", "Máy chủ đã ổn lại")
        messages.append(Message(note(mark, title, f"{label} {value} {unit}."), False, OTHER))
    return messages


def summary(state, now, title):
    down = [LABELS[name] for name, old in state["services"].items() if old.get("told")]
    errors = sum(count for hour, count in state["hours"].items() if int(hour) > now // HOUR - 24)
    last = state["backup"]["last"]
    backup = f"{moment(last[0])}, {'tốt' if last[1] else 'hỏng'}" if last else "chưa thấy"
    disk, free, swap = (
        state["machine"].get(name, {}).get("value", "?") for name in ("disk", "free", "swap")
    )
    return note(
        "🔴" if down else "🟢",
        title,
        f"Đang hỏng: {', '.join(down)}" if down else "Mọi dịch vụ đang chạy",
        f"Bản đang chạy: {cut(state['running'][:7] or '?', 7)}",
        f"Lỗi 24 giờ qua: {errors}",
        f"Sao lưu cuối: {backup}",
        f"Ổ đĩa đã dùng {disk} %, RAM còn {free} MB, swap đã dùng {swap} MB",
    )


def daily(state, now):
    state["hours"] = {hour: count for hour, count in state["hours"].items() if int(hour) > now // HOUR - 24}
    if day(now) == state["daily"]:
        return []
    state["daily"] = day(now)
    return [Message(summary(state, now, "Tin buổi sáng"), True, ERROR)]


def answer(state, now, update, chat_id):
    state["update"] = update["update_id"] + 1
    message = update.get("message") or {}
    if str((message.get("chat") or {}).get("id")) != chat_id:
        return None
    words = str(message.get("text") or "").split()
    command = words[0].lower().split("@")[0] if words else ""
    if command == "/trangthai":
        text = summary(state, now, f"Lúc {clock(now)}")
    elif command == "/loi":
        errors = [
            f"{moment(error['time'])}, {error['service']}\n" + "\n".join(filter(None, describe(error, 70)))
            for error in state["errors"]
        ]
        text = "\n\n".join(errors) or "Chưa có lỗi nào."
    elif command == "/tatthongbao":
        state["quiet_until"] = min(now, number(message.get("date")) or now) + HOUR
        text = f"Im lặng tới {clock(state['quiet_until'])}. Web hỏng thì vẫn báo có tiếng."
    else:
        text = "\n".join(f"/{name}: {what}" for name, what in COMMANDS.items())
    return Message(text, True, ERROR)


def enqueue(state, messages):
    waiting = state["queue"]
    for message in messages:
        waiting.append(list(message))
        if len(waiting) > 100:
            lightest = min(range(len(waiting)), key=lambda index: waiting[index][2])
            if waiting[lightest][2] < RESULT:
                del waiting[lightest]


def next_message(state, now):
    text, silent, weight = state["queue"][0]
    return text, silent or (now < state["quiet_until"] and weight != SERVICE)


# The shell: Docker, files, Telegram. Only the main thread changes the state.


def log(text):
    if text != log.last:
        log.last = text
        print(text, file=sys.stderr, flush=True)


log.last = ""


def failed(kind, trace):
    """Where it broke, without the text of the error, which can hold the URL with the token."""
    log(f"{''.join(traceback.format_tb(trace))}{kind.__name__}")


def guard(rule, *args):
    try:
        found = rule(*args)
    except Exception as error:
        failed(type(error), error.__traceback__)
        return []
    return [found] if isinstance(found, Message) else found or []


def read_pairs(path):
    try:
        lines = path.read_text("utf-8", errors="replace").splitlines()
    except OSError:
        return {}
    return dict(line.split("=", 1) for line in lines if "=" in line and not line.startswith("#"))


def load(path, now):
    try:
        known = json.loads(path.read_text("utf-8"))
        if not isinstance(known, dict):
            raise ValueError
        return fresh(now) | known, []
    except FileNotFoundError:
        return fresh(now), []
    except (OSError, ValueError):
        text = note("🟠", "Bộ giám sát mất trí nhớ", "Nó bắt đầu lại từ đầu, có thể đã sót tin.")
        return fresh(now), [Message(text, False, RESULT)]


def save(path, state):
    draft = path.with_suffix(".tmp")
    draft.write_text(json.dumps(state), "utf-8")
    draft.replace(path)


def docker(*args):
    """What the command printed, or None when Docker does not answer."""
    try:
        done = subprocess.run(
            ["docker", *args], stdin=subprocess.DEVNULL, capture_output=True, timeout=10
        )
    except (OSError, subprocess.TimeoutExpired) as error:
        log(f"docker {args[0]}: {type(error).__name__}")
        return None
    if done.returncode:
        log(f"docker {args[0]}: {done.stderr.decode(errors='replace').strip()[:500]}")
        return None
    return done.stdout.decode(errors="replace")


# .ID, not .Id: with that, Docker reads its raw answer, and .State.Health fails where there is no health check.
INSPECT = (
    '{"id":{{json .ID}},"created":{{json .Created}},"service":{{json (index .Config.Labels "com.docker.compose.service")}}'
    ',"status":{{json .State.Status}},"health":{{if .State.Health}}{{json .State.Health.Status}}{{else}}""{{end}}'
    ',"restarts":{{.RestartCount}},"exit":{{.State.ExitCode}},"oom":{{.State.OOMKilled}}}'
)
GONE = {"id": "", "status": "", "health": "", "restarts": 0, "exit": None, "oom": False}


def look(state, root):
    """Each service as check_services reads it, or only Docker when that does not answer."""
    env = read_pairs(root / ".env")
    project = env.get("KL_PROJECT") or "khanh-linh"
    label = "label=com.docker.compose."
    ids = docker("ps", "-aq", "--filter", f"{label}project={project}", "--filter", f"{label}oneoff=False")
    found = "" if ids == "" else ids and docker("inspect", "--format", INSPECT, *ids.split())
    if found is None:
        return {"docker": GONE}

    names = ["postgres", "web", "dashboard"] + (["cloudflared"] if env.get("TUNNEL_TOKEN") else [])
    services = {"docker": {**GONE, "status": "running"}} | {name: GONE for name in names}
    for seen in sorted(map(json.loads, found.splitlines()), key=lambda one: one["created"]):
        name = seen["service"]
        if name not in services:
            continue
        if seen["status"] not in ("exited", "restarting", "dead"):
            seen["exit"] = None
        old = state["services"].get(name, {})
        if old.get("id") == seen["id"] and seen["restarts"] > old["restarts"]:
            seen.update(last_death(docker("events", *recent(), "--filter", f"container={seen['id']}")))
        services[name] = seen
    return services


def recent():
    now = int(time.time())
    return (
        *("--since", str(now - 60), "--until", str(now), "--filter", "event=die", "--filter", "event=oom"),
        *("--format", "{{.Action}} {{.Actor.Attributes.exitCode}}"),
    )


def last_death(events):
    """A container that runs again no longer says how it died; the events of Docker still do."""
    death, oom = {}, False
    for line in (events or "").splitlines():
        action, code = line.split(" ", 1)
        if action == "die":
            death = {"exit": number(code), "oom": oom}
        oom = action == "oom"
    return death


def lock_held(path):
    # Here, because Windows has no fcntl and runs the tests of the rules too.
    import fcntl

    try:
        with open(path) as file:
            fcntl.flock(file, fcntl.LOCK_SH | fcntl.LOCK_NB)
    except BlockingIOError:
        return True
    except OSError:
        pass
    return False


def machine(root):
    used = shutil.disk_usage(root)
    lines = Path("/proc/meminfo").read_text().splitlines()
    memory = {key: int(rest.split()[0]) // 1024 for key, rest in (line.split(":", 1) for line in lines)}
    return (
        round(100 * used.used / (used.used + used.free)),
        memory["MemAvailable"],
        memory["SwapTotal"] - memory["SwapFree"],
    )


STAMP = re.compile(rb"(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{9}Z) ")


def read_log(stream):
    while line := stream.readline(LINE):
        rest = line
        while rest and not rest.endswith(b"\n"):
            rest = stream.readline(LINE)
        stamp = STAMP.match(line)
        if stamp:
            # Docker stores a long line in parts and puts the time before each of them.
            yield stamp[1].decode(), STAMP.sub(b"", line).decode(errors="replace")


def follow(service, containers, since, inbox):
    """Passes on each line once: a container that stopped ends the command, and the next one goes on from there."""
    while True:
        container = containers.get(service)
        if container:
            command = ["docker", "logs", "--follow", "--timestamps", "--since", since, container]
            start = since
            with subprocess.Popen(
                command, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT
            ) as process:
                for stamp, text in read_log(process.stdout):
                    if stamp > start:
                        since = max(since, stamp)
                        inbox.put(("line", service, stamp, text))
        time.sleep(TICK)


def call(api, method, seconds=10, **body):
    """(200, the result), or the status and how long to wait. An error never leaves here: its text can hold the token."""
    try:
        request = urllib.request.Request(
            f"{api}/{method}", json.dumps(body).encode(), {"Content-Type": "application/json"}
        )
        with urllib.request.urlopen(request, timeout=seconds) as reply:
            return 200, json.load(reply)["result"]
    except urllib.error.HTTPError as error:
        status, wait = error.code, RETRY
        if status == 429:
            try:
                wait = json.load(error)["parameters"]["retry_after"]
            except Exception:
                wait = 30
        log(f"Telegram answered {status} to {method}")
        return status, wait
    except Exception as error:
        log(f"Telegram did not answer {method}: {type(error).__name__}")
        return 0, RETRY


def send(api, chat, outbox, inbox):
    while True:
        text, silent = outbox.get()
        status, wait = call(
            api, "sendMessage", chat_id=chat, text=text, parse_mode="HTML", disable_notification=silent
        )
        inbox.put(("sent", status, wait))
        time.sleep(GAP)


def poll(api, chat, offset, inbox):
    named = False
    while True:
        if not named:
            commands = [{"command": name, "description": what} for name, what in COMMANDS.items()]
            scope = {"type": "chat", "chat_id": chat}
            named = call(api, "setMyCommands", commands=commands, scope=scope)[0] == 200
        status, result = call(
            api, "getUpdates", POLL + 10, offset=offset, timeout=POLL, allowed_updates=["message"]
        )
        if status != 200:
            time.sleep(result)
            continue
        for update in result:
            offset = update["update_id"] + 1
            inbox.put(("update", update))


def tick(state, now, root, containers, minute):
    services = guard(look, state, root)
    if services:
        containers.update({name: seen["id"] for name, seen in services.items() if seen["id"]})
        held = lock_held(root / "state" / "deploy.lock")
        enqueue(state, guard(check_services, state, now, services, held))
    deploy = read_pairs(root / "state" / "deploy-result")
    backup = {kind: read_pairs(root / "state" / f"backup-{kind}") for kind in ("daily", "deploy")}
    enqueue(state, guard(check_results, state, now, deploy, backup))
    enqueue(state, guard(check_groups, state, now))
    if minute:
        state["running"] = (root / "current").resolve().name
        enqueue(state, guard(lambda: check_machine(state, now, *machine(root))))
        enqueue(state, guard(daily, state, now))


def watch(root, api, chat, stopped):
    path = root / "state" / "monitor.json"
    state, messages = load(path, time.time())
    enqueue(state, messages)
    began = datetime.fromtimestamp(state["since"], timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000000000Z")

    inbox, outbox, containers = queue.Queue(200), queue.Queue(), {}
    threads = [
        (send, api, chat, outbox, inbox),
        (poll, api, chat, state["update"], inbox),
        *((follow, name, containers, state["logs"].get(name, began), inbox) for name in ("web", "dashboard")),
    ]
    for run, *args in threads:
        threading.Thread(target=run, args=args, name=run.__name__, daemon=True).start()

    flying, pause_until, next_tick, next_minute, leave_by, saved = None, 0, 0, 0, None, None
    while True:
        now, ticks = time.time(), time.monotonic()
        if stopped.is_set():
            leave_by = leave_by or ticks + 5
        elif ticks >= next_tick:
            tick(state, now, root, containers, ticks >= next_minute)
            if ticks >= next_minute:
                next_minute = ticks + 60
            next_tick = time.monotonic() + TICK
        if state["queue"] and not flying and not leave_by and ticks >= pause_until:
            flying = state["queue"][0]
            outbox.put(next_message(state, now))

        text = json.dumps(state)
        if text != saved:
            guard(save, path, state)
            saved = text
        # A message on its way is waited for, or the next start sends it again.
        if leave_by and (not flying or ticks > leave_by):
            return

        events = []
        try:
            events.append(inbox.get(timeout=min(1, max(0.01, next_tick - time.monotonic()))))
            while len(events) < 200:
                events.append(inbox.get_nowait())
        except queue.Empty:
            pass
        for kind, *rest in events:
            if kind == "line":
                service, stamp, line = rest
                state["logs"][service] = stamp
                enqueue(state, guard(read_line, state, now, service, line))
            elif kind == "update":
                enqueue(state, guard(answer, state, now, rest[0], chat))
            else:
                status, wait = rest
                if status in (200, 400) and flying in state["queue"]:
                    state["queue"].remove(flying)
                    if status == 400:  # Refused for its text or its chat: the others go first.
                        state["queue"].append(flying)
                if status != 200:
                    pause_until = time.monotonic() + wait
                flying = None


def main():
    os.umask(0o077)
    root = Path(os.environ.get("KL_ROOT") or Path.home() / "khanh-linh")
    env = read_pairs(root / ".env")
    token, chat = env.get("TELEGRAM_BOT_TOKEN", ""), env.get("TELEGRAM_CHAT_ID", "")
    if not re.fullmatch(r"\d+:[\w-]+", token, re.ASCII) or not re.fullmatch(r"-?\d+", chat, re.ASCII):
        print("TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID are not both set: nothing to do", file=sys.stderr)
        return

    stopped = threading.Event()
    for name in (signal.SIGTERM, signal.SIGINT):
        signal.signal(name, lambda *_: stopped.set())

    def stop_all(broken):
        failed(broken.exc_type, broken.exc_traceback)
        os._exit(1)

    # A thread that ends alone would leave a monitor that looks well and sees nothing.
    threading.excepthook = stop_all
    base = os.environ.get("TELEGRAM_API", "https://api.telegram.org")
    try:
        watch(root, f"{base}/bot{token}", chat, stopped)
    except Exception as error:
        failed(type(error), error.__traceback__)
        sys.exit(1)


if __name__ == "__main__":
    main()
