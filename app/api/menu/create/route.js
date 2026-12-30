import { NextResponse } from "next/server";
import prisma from '@/lib/prisma'
import { createWorkoutSchema, formatZodError } from '@/lib/validations'

export async function POST(request){
  let reqBody
  try {
    reqBody = await request.json();
  } catch {
    return NextResponse.json({ message: "リクエストの形式が正しくありません" }, { status: 400 })
  }

  // 入力チェック（ルールは lib/validations.js）
  const parsed = createWorkoutSchema.safeParse(reqBody)
  if (!parsed.success) {
    return NextResponse.json(formatZodError(parsed.error), { status: 400 })
  }
  const { exercise, weight, reps, image, memo, email, groupId, createdAt } = parsed.data

  try {
    const result = await prisma.workoutLog.create({
       data: {
        exercise,
        weight,
        reps,
        image,
        memo,
        email,
        groupId,
        ...(createdAt ? { createdAt: new Date(createdAt) } : {}),
       }
    });
    return NextResponse.json({message:"メニュー作成成功", data: result});
  } catch (err) {
    console.error("メニュー作成失敗:", err)
    return NextResponse.json({ message: "メニュー作成失敗" }, { status: 500 })
  }
}
