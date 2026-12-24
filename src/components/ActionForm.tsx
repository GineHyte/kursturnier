'use client'

import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import { useSubmit, type FormAction } from './useSubmit.ts'
import type { ActionState } from '../lib/action-state.ts'

const FormContext = createContext<{ state: ActionState; pending: boolean }>({ state: {}, pending: false })

type Props = { action: FormAction; children: ReactNode; className?: string; resetOnSuccess?: boolean }

export function ActionForm({ action, children, className, resetOnSuccess }: Props) {
  const { state, pending, formProps } = useSubmit(action)
  const ref = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset()
  }, [state, resetOnSuccess])

  return (
    <FormContext value={{ state, pending }}>
      <form ref={ref} className={className} {...formProps}>
        {children}
        <p className={state.ok ? 'form-ok' : 'form-error'} role="status">
          {state.message}
        </p>
      </form>
    </FormContext>
  )
}

export function FieldError({ name }: { name: string }) {
  const message = useContext(FormContext).state.fieldErrors?.[name]
  return message ? (
    <span className="field-error" role="alert">
      {message}
    </span>
  ) : null
}

export function SubmitButton({ children, variant = 'primary' }: { children: ReactNode; variant?: 'primary' | 'plain' | 'danger' }) {
  const { pending } = useContext(FormContext)
  return (
    <button type="submit" className={`button button-${variant}`} disabled={pending}>
      {pending ? 'Speichert …' : children}
    </button>
  )
}
