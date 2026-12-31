import { orUnavailable } from "@workspace/auth/unavailable"
import { db } from "@workspace/db/instance"
import { listCartProducts } from "@workspace/db/shop-reader"

export const readCartProducts = (ids: number[]) =>
  orUnavailable(() => listCartProducts(db, ids, new Date()))
