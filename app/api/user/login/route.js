import { NextResponse } from "next/server"
import { SignJWT } from "jose"
import prisma from '@/lib/prisma'
import { loginSchema, formatZodError } from '@/lib/validations'


export async function POST(request) {
  let reqBody
  try {
    reqBody = await request.json();
  } catch {
    return NextResponse.json({ message: "リクエストの形式が正しくありません" }, { status: 400 })
  }

  // 入力チェック（ルールは lib/validations.js）
  const parsed = loginSchema.safeParse(reqBody)
  if (!parsed.success) {
    return NextResponse.json(formatZodError(parsed.error), { status: 400 })
  }
  const { email, password } = parsed.data;

  try {
    const user = await prisma.user.findFirst({
      where: {
        email: email,
      },
    });

    if (user) {
      if (password === user.password) {

        const secretKey = new TextEncoder().encode("workout-app")
        const payload = { email: email, }
        const token = await new SignJWT(payload) .setProtectedHeader({alg: "HS256"}) .setExpirationTime("1d") .sign(secretKey)

        return NextResponse.json({ message: "ログイン成功", token: token })
      } else {
        return NextResponse.json({ message: "ログイン失敗：パスワードが間違っています。" })
      }
    } else {
      return NextResponse.json({ message: "ユーザーが見つかりませんでした。" })
    }
  } catch {
    return NextResponse.json({ message: "ログイン失敗" })
  }
}