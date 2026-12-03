export type StoryEventConfig = {
  id: string
  title: string
  requiredLevel: number
}

export type RegionConfig = {
  id: string
  index: number
  label: string
  unlockDate: string
  events: StoryEventConfig[]
}

const ADVENTURE_START = { year: 2026, month: 12, day: 22 }

export const REGIONS: RegionConfig[] = Array.from({ length: 12 }, (_, regionOffset) => {
  const regionIndex = regionOffset + 1
  const date = new Date(Date.UTC(ADVENTURE_START.year, ADVENTURE_START.month - 1 + regionOffset, ADVENTURE_START.day))
  const dateParts = {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  }

  return {
    id: `region_${pad(regionIndex)}`,
    index: regionIndex,
    label: `第${regionIndex}地域`,
    unlockDate: `${dateParts.year}-${pad(dateParts.month)}-${pad(dateParts.day)}`,
    events: Array.from({ length: 4 }, (_, eventOffset) => ({
      id: `region_${pad(regionIndex)}_event_${pad(eventOffset + 1)}`,
      title: `旅の記録 ${eventOffset + 1}`,
      requiredLevel: regionOffset * 8 + eventOffset * 2 + 1,
    })),
  }
})

const japanDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Tokyo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function getJapanDateKey(date = new Date()) {
  const values = Object.fromEntries(
    japanDateFormatter
      .formatToParts(date)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  )
  return `${values.year}-${values.month}-${values.day}`
}

export function isRegionDateUnlocked(region: RegionConfig, date = new Date()) {
  return getJapanDateKey(date) >= region.unlockDate
}

export function formatRegionUnlockDate(unlockDate: string) {
  const [year, month, day] = unlockDate.split('-').map(Number)
  return `${year}年${month}月${day}日`
}

function pad(value: number) {
  return String(value).padStart(2, '0')
}
