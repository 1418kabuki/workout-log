import { z } from "zod"

// ------------------------------------------------------------
// 入力値のルール（スキーマ）をここに集約する。
// API(route.js) とフロント(page.js) の両方から import して使うことで、
// 同じルールを二重に書かずに済む。
// ------------------------------------------------------------

// フォームから来る "60" のような文字列も数値として扱えるようにする。
// 空文字・null・undefined は数値にせずそのまま渡し、「入力してください」エラーにする。
const toNumber = (value) =>
    typeof value === "string" && value.trim() !== "" ? Number(value) : value

// ---------- ユーザー ----------

const emailField = z
    .string({ error: "メールアドレスを入力してください" })
    .trim()
    .min(1, "メールアドレスを入力してください")
    .max(255, "メールアドレスが長すぎます")
    .pipe(z.email("メールアドレスの形式が正しくありません"))

export const registerSchema = z.object({
    name: z
        .string({ error: "名前を入力してください" })
        .trim()
        .min(1, "名前を入力してください")
        .max(50, "名前は50文字以内で入力してください"),
    email: emailField,
    password: z
        .string({ error: "パスワードを入力してください" })
        .min(8, "パスワードは8文字以上で入力してください")
        .max(72, "パスワードは72文字以内で入力してください"),
})

// ログインは既存ユーザー（8文字未満のパスワードで登録済みの人）もいるため、
// 文字数ルールは課さず「空でないこと」だけをチェックする。
export const loginSchema = z.object({
    email: emailField,
    password: z
        .string({ error: "パスワードを入力してください" })
        .min(1, "パスワードを入力してください"),
})

// ---------- 筋トレ記録 ----------

const exerciseField = z
    .string({ error: "種目名を入力してください" })
    .trim()
    .min(1, "種目名を入力してください")
    .max(50, "種目名は50文字以内で入力してください")

const weightField = z.preprocess(
    toNumber,
    z
        .number({ error: "重量は数値で入力してください" })
        .min(0, "重量は0以上で入力してください")
        .max(1000, "重量は1000kg以下で入力してください")
)

const repsField = z.preprocess(
    toNumber,
    z
        .number({ error: "回数は数値で入力してください" })
        .int("回数は整数で入力してください")
        .min(1, "回数は1以上で入力してください")
        .max(1000, "回数は1000回以下で入力してください")
)

const optionalText = (max, label) =>
    z.string().max(max, `${label}は${max}文字以内で入力してください`).nullish()

// 1セット分（種目・重量・回数）。フォームの事前チェックにも使う
export const workoutSetSchema = z.object({
    exercise: exerciseField,
    weight: weightField,
    reps: repsField,
})

const workoutCommon = workoutSetSchema.extend({
    memo: optionalText(500, "メモ"),
    image: optionalText(500, "画像URL"),
    email: emailField,
})

export const createWorkoutSchema = workoutCommon.extend({
    groupId: z.string().max(100).nullish(),
    createdAt: z
        .string()
        .refine((value) => !Number.isNaN(Date.parse(value)), "日付の形式が正しくありません")
        .optional(),
})

export const updateWorkoutSchema = workoutCommon

// ---------- エラー整形 ----------

// Zodのエラーを { message: 先頭のエラー文, errors: { 項目名: [エラー文...] } } に変換する
export const formatZodError = (error) => ({
    message: error.issues[0]?.message ?? "入力内容が正しくありません",
    errors: z.flattenError(error).fieldErrors,
})
