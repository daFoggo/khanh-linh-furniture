import {
  deleteCookie,
  getCookie,
  getRequest,
  getRequestHeader,
  setCookie,
  setResponseHeader,
} from "@tanstack/react-start/server"
import type { Db } from "@workspace/db/client"
import {
  endSession,
  findSession,
  sessionDays,
  startSession,
} from "@workspace/db/sessions"
import type { User } from "@workspace/db/user"
import { changePassword, checkSignIn } from "@workspace/db/users"

import { createAttempts } from "./attempts.server"
import type { Attempts } from "./attempts.server"
import { orUnavailable } from "./unavailable.server"

export type Session = User | "unavailable" | null

type Options = { db: Db; appUrl: string; clientIpHeader?: string | undefined }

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
  const cookieName = secure ? "__Host-session" : "session"
  const cookieOptions = {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
  } as const
  const attempts = createAttempts()
  const loaded = new WeakMap<Request, Promise<Session>>()
  const ended = new WeakSet<Request>()

  async function read(token: string): Promise<Session> {
    setResponseHeader("Cache-Control", "private, no-store")
    try {
      const user = await findSession(db, token)
      if (!user) ended.add(getRequest())
      return user ?? null
    } catch (error) {
      console.error("[auth] could not read the session", error)
      return "unavailable"
    }
  }

  return {
    async load() {
      const token = getCookie(cookieName)
      if (!token) return null
      const request = getRequest()
      const session = loaded.get(request) ?? read(token)
      loaded.set(request, session)
      return session
    },
    hasEnded: () => ended.has(getRequest()),

    signIn(email: string, password: string) {
      const address = clientIpHeader && getRequestHeader(clientIpHeader)
      return orUnavailable(() =>
        count(attempts, `${email} ${address ?? ""}`, async () => {
          const user = await checkSignIn(db, email, password)
          const token = user && (await startSession(db, user))
          if (!token) return undefined
          setCookie(cookieName, token, {
            ...cookieOptions,
            maxAge: sessionDays * 24 * 60 * 60,
          })
          return "done" as const
        })
      )
    },

    async signOut() {
      const token = getCookie(cookieName)
      if (token) await orUnavailable(() => endSession(db, token))
      deleteCookie(cookieName, cookieOptions)
    },

    changePassword(id: number, current: string, next: string) {
      const keepToken = getCookie(cookieName) ?? ""
      return orUnavailable(() =>
        count(attempts, String(id), async () => {
          const result = await changePassword(db, id, {
            current,
            next,
            keepToken,
          })
          return result === "wrong" ? undefined : result
        })
      )
    },
  }
}
