import { useEffect, useRef, useState } from 'react'
import { EvolutionOverlay } from '../components/EvolutionOverlay'
import { Panel } from '../components/Panel'
import { ScreenHeader } from '../components/ScreenHeader'
import { getJapanDateKey } from '../config/story'
import { getWeaponMaterial, getWeaponStage, getWeaponStageNames, MAX_WEAPON_STAGE } from '../config/workshop'
import { getPrivateArtworkUrl } from '../data/artworkService'
import type { useWorkshopState } from '../workshop/useWorkshopState'
import { getWeaponArtwork, type WeaponArtworkType } from '../workshop/weaponArtwork'
import type { CraftRecord, CraftRecordInput } from '../types/workshop'

type WorkshopController = ReturnType<typeof useWorkshopState>

export function WorkshopScreen({ workshop }: { workshop: WorkshopController }) {
  const [formRecord, setFormRecord] = useState<CraftRecord | 'new' | null>(null)
  const stage = getWeaponStage(workshop.records)
  const names = getWeaponStageNames(stage)
  const [evolution, setEvolution] = useState<{ from: number; to: number } | null>(null)
  const previousStage = useRef(stage)
  const stageInitialized = useRef(false)

  useEffect(() => {
    if (workshop.isLoading) return
    if (!stageInitialized.current) {
      stageInitialized.current = true
      previousStage.current = stage
      return
    }
    if (stage > previousStage.current) setEvolution({ from: previousStage.current, to: stage })
    previousStage.current = stage
  }, [stage, workshop.isLoading])

  return (
    <main className="screen">
      <ScreenHeader
        eyebrow="WORKSHOP"
        title="ものづくり工房"
        description="ふたりで作ったものが、剣と杖に新しい物語を刻む。"
      />
      <div className="weapon-grid">
        <WeaponCard color="green" name={names.sword} owner="緑の剣士" stage={stage} type="sword" />
        <WeaponCard color="blue" name={names.staff} owner="青の魔法使い" stage={stage} type="staff" />
      </div>
      <div className="weapon-stage-summary">
        <span>進化段階 {stage} / {MAX_WEAPON_STAGE}</span>
        <div aria-label={`武器の進化段階 ${stage} / ${MAX_WEAPON_STAGE}`}><i style={{ width: `${(stage / MAX_WEAPON_STAGE) * 100}%` }} /></div>
        <small>{stage === MAX_WEAPON_STAGE ? '武器は最終段階に到達しました。記録はこれからも残せます。' : `あと${MAX_WEAPON_STAGE - stage}回のものづくりで最終段階です。`}</small>
      </div>

      <Panel className="craft-journal" title="ものづくりの記録">
        <button className="primary-button craft-journal__add" onClick={() => setFormRecord('new')} type="button">
          ＋ 新しい作品を記録
        </button>
        {workshop.records.length === 0 ? (
          <div className="craft-journal__empty">
            <span aria-hidden="true">◇</span>
            <p>料理や工作、絵、写真など、ふたりで作ったものを記録できます。</p>
          </div>
        ) : (
          <div className="craft-record-list">
            {workshop.records.map((record) => (
              <button key={record.id} onClick={() => setFormRecord(record)} type="button">
                {record.photoUrl ? <img alt="" src={record.photoUrl} /> : <span aria-hidden="true">✦</span>}
                <span>
                  <strong>{record.title}</strong>
                  <small>{formatCraftDate(record.craftDate)}</small>
                  {record.notes ? <em>{record.notes}</em> : null}
                </span>
              </button>
            ))}
          </div>
        )}
      </Panel>
      {workshop.error ? <p className="form-error journal-error" role="alert">{workshop.error}</p> : null}
      {workshop.isLoading ? <p className="screen-footnote">工房の記録を読み込んでいます。</p> : null}

      {formRecord ? (
        <CraftRecordDialog
          key={formRecord === 'new' ? 'new' : formRecord.id}
          onClose={() => setFormRecord(null)}
          record={formRecord === 'new' ? null : formRecord}
          workshop={workshop}
        />
      ) : null}
      {evolution ? (
        <EvolutionOverlay
          after={<WeaponEvolutionPair stage={evolution.to} />}
          afterLabel={`進化段階 ${evolution.to}`}
          before={<WeaponEvolutionPair stage={evolution.from} />}
          beforeLabel={`進化段階 ${evolution.from}`}
          intensity={evolution.to}
          kind="weapon"
          onClose={() => setEvolution(null)}
        />
      ) : null}
    </main>
  )
}

function WeaponEvolutionPair({ stage }: { stage: number }) {
  return (
    <div className="evolution-weapon-pair">
      <EvolutionWeapon type="sword" stage={stage} />
      <EvolutionWeapon type="staff" stage={stage} />
    </div>
  )
}

function EvolutionWeapon({ stage, type }: { stage: number; type: WeaponArtworkType }) {
  const artwork = getWeaponArtwork(type, stage)
  const privateUrl = usePrivateWeaponArtworkUrl(artwork?.privatePath)
  const url = artwork?.publicPath ? `${import.meta.env.BASE_URL}${artwork.publicPath}` : privateUrl
  return (
    <span className={`evolution-weapon evolution-weapon--${type}`}>
      {url ? <img alt="" src={url} /> : <i className={`weapon-icon weapon-icon--${type}`} data-stage={stage} />}
    </span>
  )
}

function WeaponCard({ color, name, owner, stage, type }: {
  color: 'green' | 'blue'
  name: string
  owner: string
  stage: number
  type: WeaponArtworkType
}) {
  const [failedArtworkUrl, setFailedArtworkUrl] = useState<string>()
  const artwork = getWeaponArtwork(type, stage)
  const privateUrl = usePrivateWeaponArtworkUrl(artwork?.privatePath)
  const artworkUrl = artwork?.publicPath
    ? `${import.meta.env.BASE_URL}${artwork.publicPath}`
    : privateUrl
  const artworkFailed = Boolean(artworkUrl && failedArtworkUrl === artworkUrl)

  return (
    <Panel className={`weapon-card weapon-card--${color}`}>
      <span className={`weapon-aura weapon-aura--${color}`} data-stage={stage} aria-hidden="true" />
      {artworkFailed || !artworkUrl ? (
        <span className={`weapon-icon weapon-icon--${type}`} data-stage={stage} aria-hidden="true" />
      ) : (
        <span className={`weapon-artwork weapon-artwork--${type}`} data-stage={stage} aria-hidden="true">
          <img alt="" onError={() => setFailedArtworkUrl(artworkUrl)} src={artworkUrl} />
        </span>
      )}
      <p className="weapon-card__owner">{owner}</p>
      <h2>{name}</h2>
      <p className="panel__note">進化段階 {stage}・素材：{getWeaponMaterial(stage)}</p>
    </Panel>
  )
}

function usePrivateWeaponArtworkUrl(path: string | undefined) {
  const [resolved, setResolved] = useState<{ path: string; url: string }>()

  useEffect(() => {
    if (!path) return
    let active = true
    void getPrivateArtworkUrl(path)
      .then((url) => {
        if (active) setResolved({ path, url })
      })
      .catch(() => {
        // Keep the existing CSS weapon when protected artwork is unavailable.
      })
    return () => { active = false }
  }, [path])

  return resolved && resolved.path === path ? resolved.url : undefined
}

function CraftRecordDialog({ onClose, record, workshop }: {
  onClose: () => void
  record: CraftRecord | null
  workshop: WorkshopController
}) {
  const [title, setTitle] = useState(record?.title ?? '')
  const [craftDate, setCraftDate] = useState(record?.craftDate ?? getJapanDateKey())
  const [notes, setNotes] = useState(record?.notes ?? '')
  const [photo, setPhoto] = useState<File | null>(null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const isValid = title.trim().length > 0 && title.trim().length <= 60 && notes.trim().length <= 500 && Boolean(craftDate)

  async function save(event: React.FormEvent) {
    event.preventDefault()
    if (!isValid || workshop.isSaving) return
    const input: CraftRecordInput = { title, craftDate, notes }
    try {
      if (record) await workshop.update(record, input, photo, removePhoto)
      else await workshop.create(input, photo)
      onClose()
    } catch {
      // The shared error message is rendered on the workshop screen.
    }
  }

  async function remove() {
    if (!record || workshop.isSaving) return
    try {
      await workshop.remove(record)
      onClose()
    } catch {
      // The shared error message is rendered on the workshop screen.
    }
  }

  return (
    <div aria-labelledby="craft-dialog-title" aria-modal="true" className="craft-dialog" role="dialog">
      <button aria-label="閉じる" className="craft-dialog__backdrop" onClick={onClose} type="button" />
      <form className="craft-dialog__panel" onSubmit={(event) => void save(event)}>
        <div className="craft-dialog__heading">
          <div>
            <p>CRAFT MEMORY</p>
            <h2 id="craft-dialog-title">{record ? '作品の記録を編集' : '新しい作品を記録'}</h2>
          </div>
          <button aria-label="閉じる" onClick={onClose} type="button">×</button>
        </div>

        <label>
          <span>作品名</span>
          <input maxLength={60} onChange={(event) => setTitle(event.target.value)} placeholder="例：ふたりで焼いたクッキー" required value={title} />
        </label>
        <label>
          <span>作った日</span>
          <input max={getJapanDateKey()} onChange={(event) => setCraftDate(event.target.value)} required type="date" value={craftDate} />
        </label>
        <label>
          <span>思い出メモ</span>
          <textarea maxLength={500} onChange={(event) => setNotes(event.target.value)} placeholder="作ったときのことを自由に残せます" rows={4} value={notes} />
          <small>{notes.length} / 500</small>
        </label>
        <label>
          <span>写真（任意・5MB以内）</span>
          <input accept="image/jpeg,image/png,image/webp" onChange={(event) => setPhoto(event.target.files?.[0] ?? null)} type="file" />
        </label>
        {record?.photoUrl && !photo ? (
          <div className="craft-dialog__current-photo">
            <img alt={`${record.title}の写真`} src={record.photoUrl} />
            <label><input checked={removePhoto} onChange={(event) => setRemovePhoto(event.target.checked)} type="checkbox" /> 写真を削除する</label>
          </div>
        ) : null}

        <div className="craft-dialog__actions">
          {record ? (
            confirmDelete ? (
              <button className="danger-button" disabled={workshop.isSaving} onClick={() => void remove()} type="button">本当に削除する</button>
            ) : (
              <button className="text-button text-button--danger" onClick={() => setConfirmDelete(true)} type="button">記録を削除</button>
            )
          ) : <span />}
          <button className="primary-button" disabled={!isValid || workshop.isSaving} type="submit">
            {workshop.isSaving ? '保存中…' : '記録を保存'}
          </button>
        </div>
      </form>
    </div>
  )
}

function formatCraftDate(dateKey: string) {
  const [year, month, day] = dateKey.split('-').map(Number)
  return `${year}年${month}月${day}日`
}
