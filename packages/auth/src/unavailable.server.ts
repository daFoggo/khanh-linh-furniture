import { ApiError } from "@workspace/core/errors/api-error"

export async function orUnavailable<T>(run: () => Promise<T>) {
  try {
    return await run()
  } catch (error) {
    throw new ApiError(503, { cause: error })
  }
}
