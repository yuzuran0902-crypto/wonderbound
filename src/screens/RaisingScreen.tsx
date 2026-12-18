import { useEffect, useMemo, useRef, useState } from 'react'
import { EvolutionOverlay } from '../components/EvolutionOverlay'
import { Panel } from '../components/Panel'
import { ScreenHeader } from '../components/ScreenHeader'
import {
  formatQuestionDate,
  getActiveMonster,
  getAvailableQuestionDates,
  getMonsterGrowthStage,
  getPairedAnswerCount,
  getQuestionForDate,
  MONSTERS,
} from '../config/raising'
import { formatRegionUnlockDate, getJapanDateKey } from '../config/story'
import { getPrivateArtworkUrl } from '../data/artworkService'
import { getMonsterArtworkPath } from '../raising/monsterArtwork'
import type { useRaisingState } from '../raising/useRaisingState'

type RaisingController = ReturnType<typeof useRaisingState>

export function RaisingScreen({ partnerName, raising }: { partnerName: string; raising: RaisingController }) {
  const activeMonster = getActiveMonster()
  const availableDates = useMemo(
    () => activeMonster ? getAvailableQuestionDates(activeMonster) : [],
    [activeMonster],
  )
  const [requestedDate, setRequestedDate] = useState('')
  const selectedDate = availableDates.includes(requestedDate) ? requestedDate : availableDates[0] ?? ''
  const selectedAnswer = raising.answers.find((answer) => answer.questionDate === selectedDate)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const draft = drafts[selectedDate] ?? selectedAnswer?.myAnswer ?? ''
  const stage = activeMonster ? getMonsterGrowthStage(activeMonster, raising.answers) : 0
  const artworkPath = activeMonster ? getMonsterArtworkPath(activeMonster.index, stage) : undefined
  const artworkUrl = usePrivateArtworkUrl(artworkPath)
  const [evolution, setEvolution] = useState<{ from: number; to: number; kind: 'monster' | 'growth' } | null>(null)
  const previousStage = useRef(stage)
  const stageInitialized = useRef(false)

  useEffect(() => {
    if (raising.isLoading) return
    if (!stageInitialized.current) {
      stageInitialized.current = true
      previousStage.current = stage
      return
    }
    if (stage > previousStage.current && previousStage.current > 0) {
      setEvolution({
        from: previousStage.current,
        to: stage,
        kind: stage === 4 || stage === 7 ? 'monster' : 'growth',
      })
    }
    previousStage.current = stage
  }, [raising.isLoading, stage])

  if (!activeMonster) {
    return (
      <main className="screen">
        <ScreenHeader
          eyebrow="COMPANION"
          title="ふたりの育成室"
          description="同じ問いに向き合いながら、小さな仲間を見守る。"
        />
        <Panel className="raising-panel raising-panel--locked">
          <MonsterFigure stage={0} />
          <div>
            <p className="raising-panel__label">最初の出会い</p>
            <p className="raising-panel__date">2026.12.22</p>
            <p className="panel__note">冒険が始まる日に、最初の卵が育成室へ届きます。</p>
          </div>
        </Panel>
        <MonsterArchive answers={raising.answers} />
      </main>
    )
  }

  const pairedCount = getPairedAnswerCount(activeMonster, raising.answers)
  const canSubmit = draft.trim().length > 0 && draft.trim().length <= 500 && !raising.isSaving

  async function submitAnswer(event: React.FormEvent) {
    event.preventDefault()
    if (!canSubmit || !selectedDate) return
    try {
      await raising.saveAnswer(selectedDate, draft)
    } catch {
      // The controller renders the shared error message.
    }
  }

  return (
    <main className="screen">
      <ScreenHeader
        eyebrow="COMPANION"
        title="ふたりの育成室"
        description="同じ問いに向き合いながら、小さな仲間を見守る。"
      />

      <Panel className="raising-panel">
        <MonsterFigure artworkUrl={artworkUrl} stage={stage} />
        <div>
          <p className="raising-panel__label">{activeMonster.label}</p>
          <p className="raising-panel__date">成長段階 {stage} / 8</p>
          <div className="growth-meter" aria-label={`成長段階 ${stage} / 8`}>
            <span style={{ width: `${(stage / 8) * 100}%` }} />
          </div>
          <p className="panel__note">ふたりの回答 {pairedCount}日分。3日分と1週間ごとに、1段階成長します。</p>
        </div>
      </Panel>

      <Panel className="daily-question" title="今日までの問い">
        <label className="question-date-field">
          <span>回答する日</span>
          <select onChange={(event) => setRequestedDate(event.target.value)} value={selectedDate}>
            {availableDates.map((dateKey) => (
              <option key={dateKey} value={dateKey}>
                {formatQuestionDate(dateKey)}{dateKey === getJapanDateKey() ? '（今日）' : ''}
              </option>
            ))}
          </select>
        </label>
        <p className="daily-question__prompt">{selectedDate ? getQuestionForDate(selectedDate) : ''}</p>
        <form onSubmit={(event) => void submitAnswer(event)}>
          <label>
            <span className="sr-only">あなたの回答</span>
            <textarea
              maxLength={500}
              onChange={(event) => setDrafts((current) => ({ ...current, [selectedDate]: event.target.value }))}
              placeholder="あなたの言葉で答えてください"
              rows={4}
              value={draft}
            />
          </label>
          <div className="answer-form__footer">
            <small>{draft.length} / 500</small>
            <button className="primary-button" disabled={!canSubmit} type="submit">
              {raising.isSaving ? '保存中…' : selectedAnswer?.myAnswer ? '回答を更新' : '回答を預ける'}
            </button>
          </div>
        </form>

        <div className="paired-answer">
          <p>{partnerName}の回答</p>
          {selectedAnswer?.partnerSubmitted && selectedAnswer.myAnswer ? (
            <blockquote>{selectedAnswer.partnerAnswer}</blockquote>
          ) : selectedAnswer?.partnerSubmitted ? (
            <span>回答済みです。あなたが答えると内容が開きます。</span>
          ) : (
            <span>{selectedAnswer?.myAnswer ? '相手の回答を待っています。' : 'まだ回答していません。'}</span>
          )}
        </div>
      </Panel>

      {raising.error ? <p className="form-error journal-error" role="alert">{raising.error}</p> : null}
      {raising.isLoading ? <p className="screen-footnote">育成の記録を読み込んでいます。</p> : null}
      <MonsterGrowthHistory monsterIndex={activeMonster.index} stage={stage} />
      <MonsterArchive answers={raising.answers} />
      {evolution ? (
        <EvolutionOverlay
          after={<MonsterStageFigure monsterIndex={activeMonster.index} stage={evolution.to} />}
          afterLabel={`成長段階 ${evolution.to}`}
          before={<MonsterStageFigure monsterIndex={activeMonster.index} stage={evolution.from} />}
          beforeLabel={`成長段階 ${evolution.from}`}
          intensity={evolution.to}
          kind={evolution.kind}
          onClose={() => setEvolution(null)}
        />
      ) : null}
    </main>
  )
}

function MonsterStageFigure({ monsterIndex, stage }: { monsterIndex: number; stage: number }) {
  const url = usePrivateArtworkUrl(getMonsterArtworkPath(monsterIndex, stage))
  return <MonsterFigure artworkUrl={url} stage={stage} />
}

function MonsterGrowthHistory({ monsterIndex, stage }: { monsterIndex: number; stage: number }) {
  return (
    <Panel className="monster-history" title="成長の記録">
      <div className="monster-history__grid">
        {Array.from({ length: 8 }, (_, index) => {
          const itemStage = index + 1
          const unlocked = itemStage <= stage
          return (
            <div data-unlocked={unlocked} key={itemStage}>
              {unlocked ? <MonsterStageFigure monsterIndex={monsterIndex} stage={itemStage} /> : <span aria-label="未解放">?</span>}
              <small>段階 {itemStage}</small>
            </div>
          )
        })}
      </div>
    </Panel>
  )
}

function usePrivateArtworkUrl(path: string | undefined) {
  const [resolved, setResolved] = useState<{ path: string; url: string }>()

  useEffect(() => {
    if (!path) return
    let active = true
    void getPrivateArtworkUrl(path)
      .then((url) => {
        if (active) setResolved({ path, url })
      })
      .catch(() => {
        // Keep the existing CSS figure when the private image is unavailable.
      })
    return () => { active = false }
  }, [path])

  return resolved && resolved.path === path ? resolved.url : undefined
}

function MonsterFigure({ stage, artworkUrl }: { stage: number; artworkUrl?: string }) {
  return (
    <div aria-label={stage === 0 ? 'まだ眠っている卵' : `成長段階${stage}の仲間`} className="monster-figure" data-stage={stage} role="img">
      {artworkUrl
        ? <img alt="" className="monster-figure__image" src={artworkUrl} />
        : <span className="monster-figure__body"><i /><i /></span>}
      <span className="monster-figure__shadow" />
    </div>
  )
}

function MonsterArchive({ answers }: { answers: RaisingController['answers'] }) {
  const today = getJapanDateKey()
  return (
    <Panel className="monster-archive" title="仲間の記録">
      <div className="monster-archive__grid">
        {MONSTERS.map((monster) => {
          const stage = getMonsterGrowthStage(monster, answers)
          const status = stage === 8 ? '育成済み' : today >= monster.endDate ? '育成終了' : stage > 0 ? '育成中' : '未解放'
          return (
            <article data-unlocked={today >= monster.releaseDate} key={monster.index}>
              <span>{monster.index}</span>
              <strong>{monster.label}</strong>
              <small>{status}{stage > 0 ? ` · ${stage}/8` : ''}</small>
              <time>{formatRegionUnlockDate(monster.releaseDate)}</time>
            </article>
          )
        })}
      </div>
    </Panel>
  )
}
