import { db } from "../src/instance.server.ts"
import { emailSchema } from "../src/user.ts"
import { createOwner } from "../src/users.server.ts"

const email = emailSchema.safeParse(process.argv[2])
if (!email.success) {
  console.error("usage: create-owner <email>")
  process.exit(1)
}
const password = await createOwner(db, email.data)
await db.$client.end()
process.stdout.write(
  `Chủ shop: ${email.data}\nMật khẩu: ${password}\nChỉ hiện một lần. Đăng nhập rồi đổi ở trang Mật khẩu.\n`
)
