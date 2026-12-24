import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { isAdmin } from '../../../lib/auth.ts'
import styles from '../admin.module.css'
import { LoginForm } from './LoginForm.tsx'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Anmelden', robots: { index: false } }

export default async function LoginPage() {
  if (await isAdmin()) redirect('/admin')
  return (
    <div className={`page ${styles.login}`}>
      <h1>Verwaltung</h1>
      <LoginForm />
    </div>
  )
}
