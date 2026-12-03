import type { QuestType } from '../types/quest'

const japanDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Tokyo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function getQuestPeriodKey(type: QuestType, date = new Date()) {
  if (type === 'free' || type === 'urgent') return 'once'

  const parts = Object.fromEntries(
    japanDateFormatter
      .formatToParts(date)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, Number(part.value)]),
  ) as { year: number; month: number; day: number }

  if (type === 'daily') return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`
  if (type === 'monthly') return `${parts.year}-${pad(parts.month)}`

  const japanDay = new Date(Date.UTC(parts.year, parts.month - 1, parts.day))
  const weekday = japanDay.getUTCDay() || 7
  japanDay.setUTCDate(japanDay.getUTCDate() + 4 - weekday)
  const weekYear = japanDay.getUTCFullYear()
  const yearStart = new Date(Date.UTC(weekYear, 0, 1))
  const week = Math.ceil((((japanDay.getTime() - yearStart.getTime()) / 86_400_000) + 1) / 7)
  return `${weekYear}-W${pad(week)}`
}

function pad(value: number) {
  return String(value).padStart(2, '0')
}
