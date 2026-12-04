import { supabase } from './supabase'

export async function getPrivateArtworkUrl(path: string): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured')
  const { data, error } = await supabase.storage.from('game-artwork').createSignedUrl(path, 60 * 60)
  if (error) throw error
  return data.signedUrl
}
