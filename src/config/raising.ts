import { getJapanDateKey } from './story'
import type { MonsterAnswerState, MonsterConfig } from '../types/raising'

const ADVENTURE_START = '2026-12-22'
const FINAL_DATE = '2027-12-22'

export const MONSTERS: MonsterConfig[] = Array.from({ length: 6 }, (_, offset) => ({
  index: offset + 1,
  label: `第${offset + 1}の仲間`,
  releaseDate: addMonths(ADVENTURE_START, offset * 2),
  endDate: offset === 5 ? FINAL_DATE : addMonths(ADVENTURE_START, (offset + 1) * 2),
}))

export const DAILY_QUESTIONS = [
  '今日いちばん心に残ったことは？',
  '最近、思わず笑ってしまったことは？',
  '今ふたりで食べたいものは？',
  '今日の気分を天気にたとえると？',
  '子どもの頃に好きだった遊びは？',
  '今行ってみたい場所はどこ？',
  '相手の素敵だと思うところを一つ教えて。',
  '最近見つけた小さな幸せは？',
  '一日だけ何にでもなれるなら、何になりたい？',
  '今夜見たい夢はどんな夢？',
  'ふたりの思い出で、もう一度味わいたい瞬間は？',
  '最近がんばった自分に、何と言ってあげたい？',
  '今日見つけた好きな色は？',
  '魔法を一つ使えるなら、どんな魔法がいい？',
  '次の休日にしてみたいことは？',
  '今、相手に聞いてみたいことは？',
  '最近おいしかったものは？',
  'ふたりだけの秘密基地を作るなら、どんな場所？',
  '今日の自分を動物にたとえると？',
  '昔の自分に一言届けられるなら？',
  '今大切にしたい時間は？',
  '一緒に挑戦してみたいことは？',
  '最近、きれいだと思ったものは？',
  'どんな音を聞くと落ち着く？',
  '今日の自分に点数をつけず、言葉で表すと？',
  'ふたりで新しい記念日を作るなら何の日？',
  '今いちばん楽しみにしていることは？',
  '相手と入れ替わったら、最初に何をしてみたい？',
  '最近知って驚いたことは？',
  '一緒に見たい景色は？',
  '今日、誰かに優しくできたことは？',
  '宝箱に一つだけ入れて残すなら何を選ぶ？',
  '今の気持ちに題名をつけると？',
  '理想の朝ごはんは？',
  '雨の日に一緒にしたいことは？',
  '最近、時間を忘れて夢中になったことは？',
  'ふたりの冒険に乗り物を一つ選ぶなら？',
  '今日、少しだけ手放したい心配事は？',
  '相手におすすめしたいものは？',
  '一年後のふたりへ、短い手紙を書くなら？',
  '今までにもらってうれしかった言葉は？',
  '今日の空に名前をつけるとしたら？',
  '一緒に作ってみたいものは？',
  'もし一日が30時間あったら、増えた時間で何をする？',
  '最近、成長したと思うことは？',
  'ふたりでお店を開くなら、何のお店？',
  '今すぐ叶う小さな願いを一つ挙げると？',
  'どんな香りをかぐと懐かしくなる？',
  '今日の出来事を物語の一場面にすると？',
  '相手と一緒だからできたと思うことは？',
  '次に写真に残したいものは？',
  '自分だけの休日の過ごし方は？',
  '最近、勇気を出したことは？',
  'ふたりを表す紋章を作るなら、何を描く？',
  '今日いちばん落ち着いた瞬間は？',
  'いつか身につけたい技は？',
  '相手に今伝えたい「ありがとう」は？',
  '季節を一つ持ち歩けるなら、どの季節？',
  'ふたりで物語を書くなら、最初の一文は？',
  '最近、自分らしいと思った選択は？',
  '今日を色と形で表すと？',
  '知らない町で一日過ごすなら、何から始める？',
  'これから増やしたい、ふたりの習慣は？',
  '明日の自分へ、小さな応援を送るなら？',
] as const

export function getActiveMonster(date = new Date()) {
  const today = getJapanDateKey(date)
  return MONSTERS.find((monster) => today >= monster.releaseDate && today < monster.endDate) ?? null
}

export function getQuestionForDate(dateKey: string) {
  const dayNumber = daysBetween(ADVENTURE_START, dateKey)
  const index = ((dayNumber % DAILY_QUESTIONS.length) + DAILY_QUESTIONS.length) % DAILY_QUESTIONS.length
  return DAILY_QUESTIONS[index]
}

export function getAvailableQuestionDates(monster: MonsterConfig, date = new Date()) {
  const today = getJapanDateKey(date)
  if (today < monster.releaseDate) return []
  const lastDate = today < monster.endDate ? today : addDays(monster.endDate, -1)
  const dates: string[] = []
  for (let dateKey = monster.releaseDate; dateKey <= lastDate; dateKey = addDays(dateKey, 1)) dates.push(dateKey)
  return dates.reverse()
}

export function getMonsterGrowthStage(monster: MonsterConfig, answers: MonsterAnswerState[], date = new Date()) {
  const today = getJapanDateKey(date)
  if (today < monster.releaseDate) return 0
  const effectiveDate = today < monster.endDate ? today : addDays(monster.endDate, -1)
  const elapsedWeeks = Math.floor(daysBetween(monster.releaseDate, effectiveDate) / 7)
  const pairedDays = answers.filter(
    (answer) => answer.monsterIndex === monster.index && Boolean(answer.myAnswer) && answer.partnerSubmitted,
  ).length
  return 1 + Math.min(7, elapsedWeeks, Math.floor(pairedDays / 3))
}

export function getPairedAnswerCount(monster: MonsterConfig, answers: MonsterAnswerState[]) {
  return answers.filter(
    (answer) => answer.monsterIndex === monster.index && Boolean(answer.myAnswer) && answer.partnerSubmitted,
  ).length
}

export function formatQuestionDate(dateKey: string) {
  const [, month, day] = dateKey.split('-').map(Number)
  return `${month}月${day}日`
}

function addMonths(dateKey: string, months: number) {
  const [year, month, day] = dateKey.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1 + months, day))
  return toDateKey(date)
}

function addDays(dateKey: string, days: number) {
  const date = parseDateKey(dateKey)
  date.setUTCDate(date.getUTCDate() + days)
  return toDateKey(date)
}

function daysBetween(from: string, to: string) {
  return Math.floor((parseDateKey(to).getTime() - parseDateKey(from).getTime()) / 86_400_000)
}

function parseDateKey(dateKey: string) {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

function toDateKey(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`
}
