const date = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' })
const number = new Intl.NumberFormat('de-DE')

export const formatDate = (iso: string) => date.format(new Date(iso))
export const formatNumber = (n: number) => number.format(n)
export const formatSigned = (n: number) => (n > 0 ? `+${number.format(n)}` : number.format(n))
export const plural = (n: number, one: string, many: string) => `${number.format(n)} ${Math.abs(n) === 1 ? one : many}`

export const ROUND_STATUS_LABEL = { draft: 'Entwurf', open: 'Offen', closed: 'Geschlossen' } as const
export const GAME_STATUS_LABEL = { idea: 'Idee', selected: 'Ausgewählt', played: 'Gespielt' } as const
