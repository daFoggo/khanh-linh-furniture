import { ApiError } from "@workspace/core/errors/api-error"
import { isUnavailableError } from "@workspace/db/client"

export async function orUnavailable<T>(run: () => Promise<T>) {
  try {
    return await run()
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (isUnavailableError(error)) throw new ApiError(503, { cause: error })
    throw error
  }
}
