'use client'

import { startTransition, useActionState, type FormEvent } from 'react'
import { INITIAL_STATE, type ActionState } from '../lib/action-state.ts'

export type FormAction = (state: ActionState, data: FormData) => Promise<ActionState>

/**
 * useActionState without React's automatic form reset, so input survives a validation error.
 * Without JavaScript the plain `action` still works.
 */
export function useSubmit(action: FormAction) {
  const [state, formAction, pending] = useActionState(action, INITIAL_STATE)
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter)
    startTransition(() => formAction(data))
  }
  return { state, pending, formProps: { action: formAction, onSubmit } }
}
