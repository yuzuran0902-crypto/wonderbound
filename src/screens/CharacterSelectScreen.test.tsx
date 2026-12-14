import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AudioProvider } from '../audio/AudioProvider'
import { CharacterSelectScreen } from './CharacterSelectScreen'

describe('CharacterSelectScreen', () => {
  it('offers only the character that the partner has not selected', () => {
    const html = renderToStaticMarkup(
      <AudioProvider>
        <CharacterSelectScreen
          room={{
            id: 'room-1',
            inviteCode: 'ABC234',
            createdAt: '2026-12-14T00:00:00Z',
            members: [
              { userId: 'me', displayName: '自分', role: 'owner', characterKey: null, joinedAt: '2026-12-14T00:00:00Z' },
              { userId: 'partner', displayName: '相手', role: 'member', characterKey: 'green_swordsman', joinedAt: '2026-12-14T00:01:00Z' },
            ],
          }}
          userId="me"
          onChoose={async () => undefined}
          onSignOut={async () => undefined}
        />
      </AudioProvider>,
    )

    expect(html).toContain('緑の剣士')
    expect(html).toContain('相手が担当しています')
    expect(html).toMatch(/data-character="green_swordsman"[^>]*disabled/)
    expect(html).toContain('青の魔法使い')
  })
})
