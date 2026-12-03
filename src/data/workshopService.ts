import type { RealtimeChannel } from '@supabase/supabase-js'
import type { CraftRecord, CraftRecordInput } from '../types/workshop'
import { supabase } from './supabase'

const PHOTO_BUCKET = 'craft-photos'
const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const SUPPORTED_PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

type CraftRecordRow = {
  id: string
  room_id: string
  title: string
  craft_date: string
  notes: string
  photo_path: string | null
  created_by: string
  created_at: string
  updated_at: string
}

function getClient() {
  if (!supabase) throw new Error('Supabase is not configured')
  return supabase
}

export async function getCraftRecords(roomId: string): Promise<CraftRecord[]> {
  const client = getClient()
  const { data, error } = await client
    .from('craft_records')
    .select('*')
    .eq('room_id', roomId)
    .order('craft_date', { ascending: false })
    .order('created_at', { ascending: false })
  if (error) throw error

  return Promise.all(((data ?? []) as CraftRecordRow[]).map(async (row) => {
    let photoUrl: string | null = null
    if (row.photo_path) {
      const result = await client.storage.from(PHOTO_BUCKET).createSignedUrl(row.photo_path, 3600)
      if (!result.error) photoUrl = result.data.signedUrl
    }
    return mapCraftRecord(row, photoUrl)
  }))
}

export async function createCraftRecord(
  roomId: string,
  userId: string,
  input: CraftRecordInput,
  photo: File | null,
) {
  const client = getClient()
  const photoPath = photo ? await uploadPhoto(roomId, photo) : null
  const { error } = await client.from('craft_records').insert({
    room_id: roomId,
    title: input.title.trim(),
    craft_date: input.craftDate,
    notes: input.notes.trim(),
    photo_path: photoPath,
    created_by: userId,
  })
  if (error) {
    if (photoPath) await client.storage.from(PHOTO_BUCKET).remove([photoPath])
    throw error
  }
}

export async function updateCraftRecord(
  record: CraftRecord,
  input: CraftRecordInput,
  photo: File | null,
  removePhoto: boolean,
) {
  const client = getClient()
  const newPhotoPath = photo ? await uploadPhoto(record.roomId, photo) : null
  const nextPhotoPath = newPhotoPath ?? (removePhoto ? null : record.photoPath)
  const { error } = await client
    .from('craft_records')
    .update({
      title: input.title.trim(),
      craft_date: input.craftDate,
      notes: input.notes.trim(),
      photo_path: nextPhotoPath,
      updated_at: new Date().toISOString(),
    })
    .eq('id', record.id)
  if (error) {
    if (newPhotoPath) await client.storage.from(PHOTO_BUCKET).remove([newPhotoPath])
    throw error
  }
  if (record.photoPath && record.photoPath !== nextPhotoPath) {
    await client.storage.from(PHOTO_BUCKET).remove([record.photoPath])
  }
}

export async function deleteCraftRecord(record: CraftRecord) {
  const client = getClient()
  const { error } = await client.from('craft_records').delete().eq('id', record.id)
  if (error) throw error
  if (record.photoPath) await client.storage.from(PHOTO_BUCKET).remove([record.photoPath])
}

export function validateCraftPhoto(file: File) {
  if (!SUPPORTED_PHOTO_TYPES.has(file.type)) throw new Error('Unsupported photo type')
  if (file.size > MAX_PHOTO_BYTES) throw new Error('Photo is too large')
}

export function subscribeToCraftRecords(roomId: string, onChange: () => void): RealtimeChannel {
  return getClient()
    .channel(`craft-records:${roomId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'craft_records', filter: `room_id=eq.${roomId}` }, onChange)
    .subscribe()
}

export async function unsubscribeFromCraftRecords(channel: RealtimeChannel) {
  await getClient().removeChannel(channel)
}

async function uploadPhoto(roomId: string, file: File) {
  validateCraftPhoto(file)
  const photo = await resizePhoto(file)
  const path = `${roomId}/${crypto.randomUUID()}.jpg`
  const { error } = await getClient().storage.from(PHOTO_BUCKET).upload(path, photo, {
    contentType: 'image/jpeg',
    upsert: false,
  })
  if (error) throw error
  return path
}

async function resizePhoto(file: File) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Photo processing is not available')
  context.fillStyle = '#e6d9b8'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Photo processing failed')), 'image/jpeg', 0.82)
  })
}

function mapCraftRecord(row: CraftRecordRow, photoUrl: string | null): CraftRecord {
  return {
    id: row.id,
    roomId: row.room_id,
    title: row.title,
    craftDate: row.craft_date,
    notes: row.notes,
    photoPath: row.photo_path,
    photoUrl,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}
