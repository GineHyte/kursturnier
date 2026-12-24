import { z } from 'zod'
import { COLOR_KEYS } from './palette.ts'

const text = (field: string, max: number) =>
  z
    .string({ error: `${field} fehlt.` })
    .trim()
    .min(1, `${field} fehlt.`)
    .max(max, `${field}: höchstens ${max} Zeichen.`)

const wholeNumber = (field: string) =>
  z
    .string({ error: `${field} fehlt.` })
    .trim()
    .regex(/^[+-]?\d+$/, `${field}: bitte eine ganze Zahl eingeben.`)
    .transform(Number)

export const idSchema = z.coerce.number().int().positive()

export const courseSchema = z.object({
  name: text('Name', 60),
  label: text('Kürzel', 4),
  color: z.enum(COLOR_KEYS, { error: 'Bitte eine Farbe wählen.' }),
})

export const pointSchema = z.object({
  courseId: z.coerce.number({ error: 'Bitte einen Kurs wählen.' }).int().positive('Bitte einen Kurs wählen.'),
  amount: wholeNumber('Punkte').pipe(
    z
      .number()
      .refine((n) => n !== 0, 'Punkte dürfen nicht 0 sein.')
      .refine((n) => Math.abs(n) <= 100000, 'Punkte: höchstens 100000.'),
  ),
  reason: text('Grund', 140),
  gameId: z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .pipe(z.number().int().positive().nullable()),
})

export const gameSchema = z.object({
  title: text('Titel', 80),
  description: z.string().trim().max(240, 'Beschreibung: höchstens 240 Zeichen.').default(''),
  status: z.enum(['idea', 'selected', 'played']).default('idea'),
})

export const roundSchema = z.object({
  title: text('Titel', 80),
  maxChoices: wholeNumber('Stimmen pro Person').pipe(z.number().min(1, 'Mindestens 1 Stimme.')),
  gameIds: z.array(idSchema).min(1, 'Bitte mindestens ein Spiel wählen.').max(200, 'Höchstens 200 Spiele.'),
})

export type CourseInput = z.infer<typeof courseSchema>
export type PointInput = z.infer<typeof pointSchema>
export type GameInput = z.infer<typeof gameSchema>
export type RoundInput = z.infer<typeof roundSchema>
