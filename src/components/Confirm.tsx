import { ActionForm, SubmitButton } from './ActionForm.tsx'
import type { FormAction } from './useSubmit.ts'

/** Inline two-step confirmation for destructive actions; works without JavaScript. */
export function Confirm(props: { action: FormAction; id: number; label: string; question: string; confirmLabel: string }) {
  return (
    <details className="confirm">
      <summary className="button button-plain">{props.label}</summary>
      <ActionForm action={props.action} className="confirm-body">
        <input type="hidden" name="id" value={props.id} />
        <p>{props.question}</p>
        <SubmitButton variant="danger">{props.confirmLabel}</SubmitButton>
      </ActionForm>
    </details>
  )
}
