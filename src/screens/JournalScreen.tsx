import { useMemo, useState } from 'react'
import { Panel } from '../components/Panel'
import { ScreenHeader } from '../components/ScreenHeader'
import { getQuestPeriodKey } from '../config/questPeriods'
import { QUEST_TYPE_CONFIG, QUEST_TYPES, XP_PER_LEVEL } from '../config/quests'
import type { useQuestState } from '../quests/useQuestState'
import type { Quest, QuestType } from '../types/quest'

type QuestJournal = ReturnType<typeof useQuestState>
type JournalScreenProps = { journal: QuestJournal }
type FilterType = QuestType | 'all'

export function JournalScreen({ journal }: JournalScreenProps) {
  const [filter, setFilter] = useState<FilterType>('all')
  const [title, setTitle] = useState('')
  const [type, setType] = useState<QuestType>('daily')
  const [editingQuest, setEditingQuest] = useState<Quest | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const completedQuestIds = useMemo(() => new Set(
    journal.quests
      .filter((quest) => journal.completions.some(
        (completion) => completion.questId === quest.id && completion.periodKey === getQuestPeriodKey(quest.type),
      ))
      .map((quest) => quest.id),
  ), [journal.completions, journal.quests])
  const visibleQuests = journal.quests.filter((quest) => filter === 'all' || quest.type === filter)
  const progressPercent = journal.isMaxLevel ? 100 : (journal.xpIntoLevel / XP_PER_LEVEL) * 100

  async function addQuest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSubmitting(true)
    try {
      await journal.actions.create(title, type)
      setTitle('')
    } catch {
      // The shared error message is rendered below.
    } finally {
      setIsSubmitting(false)
    }
  }

  async function saveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editingQuest) return
    setIsSubmitting(true)
    try {
      await journal.actions.update(editingQuest.id, editingQuest.title, editingQuest.type)
      setEditingQuest(null)
    } catch {
      // The shared error message is rendered below.
    } finally {
      setIsSubmitting(false)
    }
  }

  async function removeQuest(quest: Quest) {
    if (!window.confirm(`「${quest.title}」を削除しますか？ 獲得済みの経験値も取り消されます。`)) return
    try {
      await journal.actions.remove(quest.id)
    } catch {
      // The shared error message is rendered below.
    }
  }

  return (
    <main className="screen">
      <ScreenHeader
        eyebrow="JOURNAL"
        title="冒険の手帳"
        description="現実の小さな挑戦を、ふたりの冒険の記録に。"
      />

      <Panel className="level-card">
        <div className="level-card__heading">
          <div>
            <p>共有冒険者レベル</p>
            <strong>Lv. {journal.level}</strong>
          </div>
          <span>{journal.totalXp} XP</span>
        </div>
        <div className="level-meter" aria-label={`レベル${journal.level}の進行度`}>
          <span style={{ width: `${progressPercent}%` }} />
        </div>
        <p className="panel__note">
          {journal.isMaxLevel ? '最高レベルへ到達しました。' : `次のレベルまで ${journal.xpToNextLevel} XP`}
        </p>
      </Panel>

      <Panel className="quest-form-panel" title="新しいクエストを書く">
        <form className="quest-form" onSubmit={addQuest}>
          <label htmlFor="quest-title">クエスト名</label>
          <input
            id="quest-title"
            maxLength={80}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="例：一緒に散歩する"
            required
            value={title}
          />
          <label htmlFor="quest-type">種類</label>
          <select id="quest-type" onChange={(event) => setType(event.target.value as QuestType)} value={type}>
            {QUEST_TYPES.map((questType) => (
              <option key={questType} value={questType}>
                {QUEST_TYPE_CONFIG[questType].label}・{QUEST_TYPE_CONFIG[questType].xp} XP
              </option>
            ))}
          </select>
          <p className="quest-form__note">{QUEST_TYPE_CONFIG[type].note}</p>
          <button className="primary-button primary-button--wide" disabled={isSubmitting} type="submit">
            手帳に書き込む
          </button>
        </form>
      </Panel>

      <div className="quest-filters" aria-label="クエストの絞り込み">
        <button data-active={filter === 'all'} onClick={() => setFilter('all')} type="button">すべて</button>
        {QUEST_TYPES.map((questType) => (
          <button
            data-active={filter === questType}
            key={questType}
            onClick={() => setFilter(questType)}
            type="button"
          >
            {QUEST_TYPE_CONFIG[questType].label}
          </button>
        ))}
      </div>

      {journal.error ? <p className="form-error journal-error" role="alert">{journal.error}</p> : null}
      {journal.isLoading ? <p className="screen-footnote">手帳を開いています…</p> : null}
      {!journal.isLoading && visibleQuests.length === 0 ? (
        <Panel className="empty-quest-card">
          <p>このページはまだ白紙です。最初のクエストを書いてみましょう。</p>
        </Panel>
      ) : null}

      <div className="quest-list">
        {visibleQuests.map((quest) => {
          const config = QUEST_TYPE_CONFIG[quest.type]
          const isCompleted = completedQuestIds.has(quest.id)
          if (editingQuest?.id === quest.id) {
            const hasCompletionHistory = journal.completions.some((completion) => completion.questId === quest.id)
            return (
              <Panel className="quest-card quest-card--editing" key={quest.id}>
                <form className="quest-form" onSubmit={saveEdit}>
                  <label htmlFor={`edit-title-${quest.id}`}>クエスト名</label>
                  <input
                    id={`edit-title-${quest.id}`}
                    maxLength={80}
                    onChange={(event) => setEditingQuest({ ...editingQuest, title: event.target.value })}
                    required
                    value={editingQuest.title}
                  />
                  <label htmlFor={`edit-type-${quest.id}`}>種類</label>
                  <select
                    disabled={hasCompletionHistory}
                    id={`edit-type-${quest.id}`}
                    onChange={(event) => setEditingQuest({ ...editingQuest, type: event.target.value as QuestType })}
                    value={editingQuest.type}
                  >
                    {QUEST_TYPES.map((questType) => (
                      <option key={questType} value={questType}>{QUEST_TYPE_CONFIG[questType].label}</option>
                    ))}
                  </select>
                  {hasCompletionHistory ? <p className="quest-form__note">達成記録があるため、種類は固定されています。</p> : null}
                  <div className="quest-card__actions">
                    <button className="secondary-button" disabled={isSubmitting} type="submit">保存</button>
                    <button className="text-button" onClick={() => setEditingQuest(null)} type="button">戻る</button>
                  </div>
                </form>
              </Panel>
            )
          }

          return (
            <Panel className={`quest-card${isCompleted ? ' quest-card--completed' : ''}`} key={quest.id}>
              <button
                aria-label={isCompleted ? `${quest.title}の達成を取り消す` : `${quest.title}を達成する`}
                className="quest-check"
                onClick={() => void (isCompleted ? journal.actions.undo(quest.id) : journal.actions.complete(quest.id)).catch(() => undefined)}
                type="button"
              >
                {isCompleted ? '✓' : ''}
              </button>
              <div className="quest-card__body">
                <div className="quest-card__meta">
                  <span>{config.label}</span>
                  <strong>+{config.xp} XP</strong>
                </div>
                <h2>{quest.title}</h2>
                <p>{isCompleted ? '達成済み・もう一度押すと取り消せます' : config.note}</p>
              </div>
              <div className="quest-card__menu">
                <button onClick={() => setEditingQuest(quest)} type="button">編集</button>
                <button onClick={() => void removeQuest(quest)} type="button">削除</button>
              </div>
            </Panel>
          )
        })}
      </div>
    </main>
  )
}
