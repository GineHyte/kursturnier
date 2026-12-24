export type ActionState = {
  ok?: boolean
  message?: string
  fieldErrors?: Record<string, string>
  /** Changes on every successful submit, so forms can react. */
  stamp?: number
}

export const INITIAL_STATE: ActionState = {}
