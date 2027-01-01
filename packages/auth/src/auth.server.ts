import { randomBytes } from "node:crypto"

import {
  deleteCookie,
  getCookies,
  getRequest,
  getRequestHeader,
  setCookie,
  setResponseHeader,
} from "@tanstack/react-start/server"
import { writeLine } from "@workspace/core/request/log"
import type { Db } from "@workspace/db/client"
import {
  endSessions,
  findSession,
  sessionDays,
  startSession,
} from "@workspace/db/sessions"
import type { User } from "@workspace/db/user"
import { changePassword, checkSignIn } from "@workspace/db/users"

import { addressKey, createAttempts, networkKey } from "./attempts.server"
import type { Attempts } from "./attempts.server"
import type { AuthEvent } from "./events.server"
import { orUnavailable } from "./unavailable.server"

type Session = User | "unavailable" | null

type Options = { db: Db; appUrl: string; clientIpHeader?: string | undefined }

const maxCheckedCookies = 5

async function count<T>(
  attempts: Attempts,
  key: string,
  check: () => Promise<T | undefined>
) {
  const giveBack = attempts.take(key)
  if (!giveBack) return "blocked"
  try {
    const result = await check()
    if (result === undefined) return "rejected"
    attempts.clear(key)
    return result
  } catch (error) {
    giveBack()
    throw error
  }
}

export function createAuth({ db, appUrl, clientIpHeader }: Options) {
  const secure = appUrl.startsWith("https:")
  const cookiePrefix = secure ? "__Host-session" : "session"
  const cookiePattern = new RegExp(`^${cookiePrefix}(?:-[0-9a-f]{12})?$`)
  const cookieOptions = {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
  } as const
  const attempts = createAttempts()
  const addressAttempts = createAttempts(20)
  const networkAttempts = createAttempts(60)
  const loaded = new WeakMap<Request, Promise<Session>>()
  const activeCookie = new WeakMap<Request, { name: string; token: string }>()
  const deadCookies = new WeakMap<Request, string[]>()
  const ended = new WeakSet<Request>()

  const readAddress = () => {
    const value = clientIpHeader ? getRequestHeader(clientIpHeader)?.trim() : ""
    return value || undefined
  }
  const log = (
    event: AuthEvent,
    details?: { actor?: number; account?: number }
  ) => {
    writeLine({
      kind: "auth",
      event,
      address: readAddress(),
      actor: details?.actor,
      account: details?.account,
    })
  }

  const sessionCookies = () =>
    Object.entries(getCookies())
      .filter(([name, value]) => value !== "" && cookiePattern.test(name))
      .slice(0, maxCheckedCookies)

  async function read(
    request: Request,
    cookies: [string, string][]
  ): Promise<Session> {
    setResponseHeader("Cache-Control", "private, no-store")
    const checked = await Promise.allSettled(
      cookies.map(async ([name, token]) => ({
        name,
        token,
        user: await findSession(db, token),
      }))
    )
    let found: { name: string; token: string; user: User } | undefined
    const dead: string[] = []
    let failed = false
    for (const result of checked) {
      if (result.status === "rejected") {
        console.error("[auth] could not read the session", result.reason)
        failed = true
      } else if (result.value.user) {
        found ??= {
          name: result.value.name,
          token: result.value.token,
          user: result.value.user,
        }
      } else {
        dead.push(result.value.name)
      }
    }
    if (found) {
      activeCookie.set(request, { name: found.name, token: found.token })
      return found.user
    }
    if (failed) return "unavailable"
    ended.add(request)
    deadCookies.set(request, dead)
    return null
  }

  return {
    async load() {
      const cookies = sessionCookies()
      if (cookies.length === 0) return null
      const request = getRequest()
      const session = loaded.get(request) ?? read(request, cookies)
      loaded.set(request, session)
      return session
    },
    hasEnded: () => ended.has(getRequest()),
    clearEnded() {
      const request = getRequest()
      const names = deadCookies.get(request)
      if (!names) return
      deadCookies.delete(request)
      for (const name of names) deleteCookie(name, cookieOptions)
    },

    log,
    readAddress,

    signIn(email: string, password: string) {
      const address = readAddress()
      const ipKey = address ? addressKey(address) : undefined
      const network = ipKey && networkKey(ipKey)
      const emailKey = `${email} ${ipKey ?? ""}`
      const counters = [
        { tries: attempts, key: emailKey },
        ...(ipKey ? [{ tries: addressAttempts, key: ipKey }] : []),
        ...(network ? [{ tries: networkAttempts, key: network }] : []),
      ]
      const previous = sessionCookies()
      return orUnavailable(async () => {
        const taken: (() => void)[] = []
        const giveBack = () => {
          for (const undo of taken) undo()
        }
        for (const { tries, key } of counters) {
          const undo = tries.take(key)
          if (!undo) {
            giveBack()
            return "blocked" as const
          }
          taken.push(undo)
        }
        try {
          const user = await checkSignIn(db, email, password)
          const token = user && (await startSession(db, user))
          if (!token) {
            log("sign-in-failed")
            const filled = counters.filter(({ tries, key }) =>
              tries.justBlocked(key)
            )
            if (filled.length > 0) log("sign-in-blocked")
            return "rejected" as const
          }
          if (previous.length > 0) {
            await endSessions(
              db,
              previous.map(([, oldToken]) => oldToken)
            )
            for (const [name] of previous) deleteCookie(name, cookieOptions)
          }
          setCookie(
            `${cookiePrefix}-${randomBytes(6).toString("hex")}`,
            token,
            {
              ...cookieOptions,
              maxAge: sessionDays * 24 * 60 * 60,
            }
          )
          attempts.clear(emailKey)
          giveBack()
          log("signed-in", { account: user.id })
          return "done" as const
        } catch (error) {
          giveBack()
          throw error
        }
      })
    },

    async signOut() {
      const cookies = sessionCookies()
      if (cookies.length > 0) {
        await orUnavailable(() =>
          endSessions(
            db,
            cookies.map(([, token]) => token)
          )
        )
      }
      for (const [name] of cookies) deleteCookie(name, cookieOptions)
    },

    changePassword(id: number, current: string, next: string) {
      const request = getRequest()
      const active = activeCookie.get(request)
      const keepToken = active?.token ?? sessionCookies()[0]?.[1] ?? ""
      return orUnavailable(() =>
        count(attempts, String(id), async () => {
          const result = await changePassword(db, id, {
            current,
            next,
            keepToken,
          })
          if (result === "ended") {
            ended.add(request)
            const name = active?.name ?? sessionCookies()[0]?.[0]
            if (name) deadCookies.set(request, [name])
          }
          if (result === "changed") {
            log("password-changed", { actor: id, account: id })
          }
          return result === "wrong" ? undefined : result
        })
      )
    },
  }
}
