import "@workspace/auth/instance"
import "@workspace/core/env"
import { readPhotoStore } from "@workspace/db/env"
import { z } from "zod/mini"

export const photoStore = readPhotoStore()

export const { SHARED_DATA_SECONDS: sharedDataSeconds } = z.parse(
  z.object({
    SHARED_DATA_SECONDS: z._default(
      z.coerce.number().check(z.int(), z.nonnegative()),
      15
    ),
  }),
  { SHARED_DATA_SECONDS: process.env.SHARED_DATA_SECONDS || undefined }
)
