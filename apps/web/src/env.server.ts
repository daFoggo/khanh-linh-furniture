import "@workspace/auth/instance"
import "@workspace/core/env"
import { readPhotoStore } from "@workspace/db/env"

export const photoStore = readPhotoStore()
