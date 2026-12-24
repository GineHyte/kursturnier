'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { useSubmit } from '../../../components/useSubmit.ts'
import type { Course } from '../../../lib/courses.ts'
import { colorHex } from '../../../lib/palette.ts'
import { addPoints } from '../actions.ts'
import styles from '../admin.module.css'

const QUICK = [1, 5, 10, -1, -5, -10]

export function PointForm(props: { courses: Course[]; games: { id: number; title: string }[]; reasons: string[] }) {
  const { state, pending, formProps } = useSubmit(addPoints)
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [gameId, setGameId] = useState('')

  // The course stays selected after saving, so several entries in a row are quick.
  useEffect(() => {
    if (!state.ok) return
    setAmount('')
    setReason('')
    setGameId('')
  }, [state])

  const add = (step: number) => setAmount((value) => String((Number.parseInt(value, 10) || 0) + step))
  const error = (name: string) =>
    state.fieldErrors?.[name] && (
      <span className="field-error" role="alert">
        {state.fieldErrors[name]}
      </span>
    )

  return (
    <form {...formProps} className={`${styles.panel} ${styles.form}`}>
      <fieldset>
        <legend>Kurs</legend>
        <div className={styles.choices}>
          {props.courses.map((course) => (
            <label key={course.id} className={styles.choice} style={{ '--paint-color': colorHex(course.color) } as CSSProperties}>
              <input type="radio" name="courseId" value={course.id} required />
              <span title={course.name}>{course.label}</span>
            </label>
          ))}
        </div>
        {error('courseId')}
      </fieldset>

      <div className="field">
        <label htmlFor="amount">
          <strong>Punkte</strong>
        </label>
        <input
          id="amount"
          name="amount"
          inputMode="numeric"
          pattern="[+\-]?[0-9]+"
          autoComplete="off"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <div className={styles.quick}>
          {QUICK.map((step) => (
            <button key={step} type="button" className="button button-plain" onClick={() => add(step)}>
              {step > 0 ? `+${step}` : step}
            </button>
          ))}
          {/* Phone number pads often have no minus key. */}
          <button type="button" className={`button button-plain ${styles.sign}`} onClick={() => setAmount((v) => (v.startsWith('-') ? v.slice(1) : `-${v.replace('+', '')}`))}>
            Plus / Minus wechseln
          </button>
        </div>
        {error('amount')}
      </div>

      <label className="field">
        <span>Grund</span>
        <input name="reason" maxLength={140} list="reasons" autoComplete="off" required value={reason} onChange={(e) => setReason(e.target.value)} />
        <datalist id="reasons">
          {props.reasons.map((r) => (
            <option key={r} value={r} />
          ))}
        </datalist>
        {error('reason')}
      </label>

      <label className="field">
        <span>Spiel (freiwillig)</span>
        <select name="gameId" value={gameId} onChange={(e) => setGameId(e.target.value)}>
          <option value="">Kein Spiel</option>
          {props.games.map((g) => (
            <option key={g.id} value={g.id}>
              {g.title}
            </option>
          ))}
        </select>
      </label>

      <button type="submit" className="button button-primary" disabled={pending}>
        {pending ? 'Speichert …' : 'Punkte speichern'}
      </button>
      <p className={state.ok ? 'form-ok' : 'form-error'} role="status">
        {state.message}
      </p>
    </form>
  )
}
