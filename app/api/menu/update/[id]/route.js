import { NextResponse } from "next/server"
import prisma from '@/lib/prisma'
import { updateWorkoutSchema, formatZodError } from '@/lib/validations'

export async function PUT(request, context) {
  let reqBody
  try {
    reqBody = await request.json()
  } catch {
    return NextResponse.json({ message: "リクエストの形式が正しくありません" }, { status: 400 })
  }

  const params = await context.params
  const targetId = Number(params.id)
  if (!Number.isInteger(targetId) || targetId <= 0) {
    return NextResponse.json({ message: "IDが正しくありません" }, { status: 400 })
  }

  // 入力チェック（ルールは lib/validations.js）
  const parsed = updateWorkoutSchema.safeParse(reqBody)
  if (!parsed.success) {
    return NextResponse.json(formatZodError(parsed.error), { status: 400 })
  }
  const { exercise, weight, image, reps, memo, email } = parsed.data

  try {
    const workoutLog = await prisma.workoutLog.findFirst({
      where: {
        id: Number(targetId),
      },
    });

    if (!workoutLog) {
      return NextResponse.json({ message: "対象のデータが見つかりません" }, { status: 404 });
    }

    if (workoutLog.email === email) {
      
      const result = await prisma.workoutLog.update({
        where: {
          id: Number(targetId),
        },
        data: {
          exercise,
          weight, // Zodで数値に変換・チェック済み
          reps,
          image,
          memo,
        },
      });
      return NextResponse.json({ message: "メニュー編集成功", data: result })
    } else {
      return NextResponse.json({ message: "他の人が作成したアイテムです" }, { status: 403 })
    }
  } catch (err) {
    console.error("編集失敗の詳細:", err);
    return NextResponse.json({ message: "メニュー編集失敗" }, { status: 500 })
  }
}