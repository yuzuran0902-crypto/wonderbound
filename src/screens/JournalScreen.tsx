import { useMemo, useState } from 'react'
import { Panel } from '../components/Panel'
import { ScreenHeader } from '../components/ScreenHeader'
import { getQuestPeriodKey } from '../config/questPeriods'
import { compareQuestTypes, QUEST_TYPE_CONFIG, QUEST_TYPES, sortQuestsByType, XP_PER_LEVEL } from '../config/quests'
import { getPendingQuestRequests, getQuestRequestForPeriod, getRequestsForPartnerReview } from '../quests/questApproval'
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
  const pendingRequests = useMemo(
    () => getPendingQuestRequests(journal.approvalRequests),
    [journal.approvalRequests],
  )
  const requestsForMyReview = useMemo(
    () => getRequestsForPartnerReview(journal.approvalRequests, journal.currentUserId),
    [journal.approvalRequests, journal.currentUserId],
  )
  const orderedPendingRequests = useMemo(() => [...pendingRequests].sort((first, second) => {
    const firstQuest = journal.quests.find((quest) => quest.id === first.questId)
    const secondQuest = journal.quests.find((quest) => quest.id === second.questId)
    if (firstQuest && secondQuest) {
      return compareQuestTypes(firstQuest.type, secondQuest.type)
        || first.requestedAt.localeCompare(second.requestedAt)
    }
    if (firstQuest) return -1
    if (secondQuest) return 1
    return first.requestedAt.localeCompare(second.requestedAt)
  }), [journal.quests, pendingRequests])
  const visibleQuests = useMemo(
    () => sortQuestsByType(journal.quests.filter((quest) => filter === 'all' || quest.type === filter)),
    [filter, journal.quests],
  )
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

      <Panel className="quest-approval-panel" title={`承認待ち ${pendingRequests.length}件`}>
        {pendingRequests.length === 0 ? (
          <p className="quest-approval-empty">現在、確認待ちの申請はありません。</p>
        ) : (
          <div className="quest-approval-list">
            {orderedPendingRequests.map((request) => {
              const quest = journal.quests.find((item) => item.id === request.questId)
              const isMine = request.requestedBy === journal.currentUserId
              return (
                <article className="quest-approval-item" key={request.id}>
                  <div>
                    <span>{isMine ? '相手の確認待ち' : 'あなたの確認待ち'}</span>
                    <h2>{quest?.title ?? '削除されたクエスト'}</h2>
                    <p>申請時の報酬：{request.xpPending} XP</p>
                  </div>
                  <div className="quest-approval-actions">
                    {isMine ? (
                      <button className="secondary-button" onClick={() => void journal.actions.cancelRequest(request.id).catch(() => undefined)} type="button">申請を取り消す</button>
                    ) : (
                      <>
                        <button className="primary-button" onClick={() => void journal.actions.approveRequest(request.id).catch(() => undefined)} type="button">承認する</button>
                        <button className="secondary-button" onClick={() => void journal.actions.rejectRequest(request.id).catch(() => undefined)} type="button">差し戻す</button>
                      </>
                    )}
                  </div>
                </article>
              )
            })}
            {requestsForMyReview.length > 1 ? (
              <button className="primary-button primary-button--wide" onClick={() => void journal.actions.approveAll().catch(() => undefined)} type="button">
                内容を確認して{requestsForMyReview.length}件を一括承認
              </button>
            ) : null}
          </div>
        )}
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
          const periodKey = getQuestPeriodKey(quest.type)
          const approval = getQuestRequestForPeriod(journal.approvalRequests, quest.id, periodKey)
          const isPending = approval?.status === 'pending'
          const isMyRequest = isPending && approval.requestedBy === journal.currentUserId
          if (editingQuest?.id === quest.id) {
            const hasCompletionHistory = journal.completions.some((completion) => completion.questId === quest.id)
            const hasPendingApproval = journal.approvalRequests.some(
              (request) => request.questId === quest.id && request.status === 'pending',
            )
            const isTypeLocked = hasCompletionHistory || hasPendingApproval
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
                    disabled={isTypeLocked}
                    id={`edit-type-${quest.id}`}
                    onChange={(event) => setEditingQuest({ ...editingQuest, type: event.target.value as QuestType })}
                    value={editingQuest.type}
                  >
                    {QUEST_TYPES.map((questType) => (
                      <option key={questType} value={questType}>{QUEST_TYPE_CONFIG[questType].label}</option>
                    ))}
                  </select>
                  {isTypeLocked ? <p className="quest-form__note">達成記録または承認待ちがあるため、種類は固定されています。</p> : null}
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
                aria-label={isCompleted
                  ? `${quest.title}は承認済みです`
                  : isMyRequest
                    ? `${quest.title}の達成申請を取り消す`
                    : `${quest.title}の達成を申請する`}
                className="quest-check"
                disabled={isCompleted || (isPending && !isMyRequest)}
                onClick={() => {
                  if (isMyRequest && approval) {
                    void journal.actions.cancelRequest(approval.id).catch(() => undefined)
                  } else if (!isCompleted && !isPending) {
                    void journal.actions.requestCompletion(quest.id).catch(() => undefined)
                  }
                }}
                type="button"
              >
                {isCompleted ? '✓' : isPending ? '…' : '申請'}
              </button>
              <div className="quest-card__body">
                <div className="quest-card__meta">
                  <span>{config.label}</span>
                  <strong>+{config.xp} XP</strong>
                </div>
                <h2>{quest.title}</h2>
                <p>{isCompleted
                  ? '承認済み・共有経験値へ加算済み'
                  : isMyRequest
                    ? '相手の承認待ち・ボタンから申請を取り消せます'
                    : isPending
                      ? '相手が申請済み・承認待ち一覧で確認できます'
                      : approval?.status === 'rejected'
                        ? '差し戻し済み・内容を確認して再申請できます'
                        : config.note}</p>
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
