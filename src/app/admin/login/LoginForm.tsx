'use client'

import { ActionForm, SubmitButton } from '../../../components/ActionForm.tsx'
import styles from '../admin.module.css'
import { login } from './actions.ts'

export function LoginForm() {
  return (
    <ActionForm action={login} className={`${styles.panel} ${styles.form}`}>
      <label className="field">
        <span>Passwort</span>
        <input type="password" name="password" autoComplete="current-password" required />
      </label>
      <SubmitButton>Anmelden</SubmitButton>
    </ActionForm>
  )
}
