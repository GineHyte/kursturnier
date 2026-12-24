import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AutoRefresh } from '../../../components/AutoRefresh.tsx'
import { RoundStanding } from '../../../components/RoundStanding.tsx'
import { getDb } from '../../../lib/db/index.ts'
import { publicRound } from '../../../lib/rounds.ts'
import { idSchema } from '../../../lib/schemas.ts'
import { currentVoterHash } from '../../../lib/voter.ts'
import styles from '../vote.module.css'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ id: string }> }

/** Null for invalid ids, unknown ids and drafts. */
async function load(params: Props['params'], voterHash: string | null) {
  const id = idSchema.safeParse((await params).id)
  return id.success ? publicRound(getDb(), id.data, voterHash) : null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const view = await load(params, null)
  return view ? { title: view.round.title } : {}
}

export default async function RoundResultPage({ params }: Props) {
  const view = await load(params, await currentVoterHash())
  if (!view) notFound()
  const open = view.round.status === 'open'

  return (
    <div className="page narrow">
      {open && <AutoRefresh seconds={10} markPainted={false} />}
      <p>
        <Link href="/abstimmung">Zurück zur Abstimmung</Link>
      </p>
      <h1 className={styles.roundTitle}>{view.round.title}</h1>
      <RoundStanding view={view} />
      {open && (
        <Link href="/abstimmung" className="button button-primary">
          {view.myChoices.length > 0 ? 'Stimme ändern' : 'Jetzt abstimmen'}
        </Link>
      )}
    </div>
  )
}
