import { NextResponse } from "next/server";
import prisma from '@/lib/prisma'
import { registerSchema, formatZodError } from '@/lib/validations'

export async function POST(request){
  let reqBody
  try {
    reqBody = await request.json();
  } catch {
    return NextResponse.json({ message: "リクエストの形式が正しくありません" }, { status: 400 })
  }

  // 入力チェック（ルールは lib/validations.js）
  const parsed = registerSchema.safeParse(reqBody)
  if (!parsed.success) {
    return NextResponse.json(formatZodError(parsed.error), { status: 400 })
  }
  const { name, email, password } = parsed.data

  try {
    // 同じメールアドレスでの二重登録を防ぐ
    const existingUser = await prisma.user.findFirst({ where: { email } })
    if (existingUser) {
      return NextResponse.json(
        { message: "このメールアドレスは既に登録されています", errors: { email: ["このメールアドレスは既に登録されています"] } },
        { status: 409 }
      )
    }

    // チェック済みの3項目だけを保存する（idなど余計な項目は受け付けない）
    const result = await prisma.user.create({
       data: { name, email, password }
    });
    // パスワードはレスポンスに含めない
    return NextResponse.json({ message: "ユーザー登録成功", data: { id: result.id, name: result.name, email: result.email } });
  } catch (err) {
    console.error("ユーザー登録失敗:", err)
    return NextResponse.json({ message: "ユーザー登録失敗" }, { status: 500 })
  }
}
