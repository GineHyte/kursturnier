import type { Metadata } from 'next'
import { getDb } from '../../lib/db/index.ts'
import { publicVoteView } from '../../lib/rounds.ts'
import { currentVoterHash } from '../../lib/voter.ts'
import { VoteForm } from './VoteForm.tsx'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Abstimmung',
  description: 'Stimmt ab, welche Spiele beim nächsten Mal drankommen.',
}

export default async function VotePage() {
  const view = publicVoteView(getDb(), await currentVoterHash())
  return (
    <div className="page narrow">
      <h1>Abstimmung</h1>
      {view ? (
        <VoteForm key={view.round.id} view={view} />
      ) : (
        <p className="empty">Gerade gibt es keine Abstimmung. Schaut später noch einmal vorbei.</p>
      )}
    </div>
  )
}
