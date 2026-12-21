import { supabase } from './supabase'
import { getCachedArtworkUrl } from './artworkUrlCache'

export async function getPrivateArtworkUrl(path: string): Promise<string> {
  const client = supabase
  if (!client) throw new Error('Supabase is not configured')
  return getCachedArtworkUrl(path, async () => {
    const { data, error } = await client.storage.from('game-artwork').createSignedUrl(path, 60 * 60)
    if (error) throw error
    return data.signedUrl
  })
}
