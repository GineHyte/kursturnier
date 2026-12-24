import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import { ActionForm, FieldError, SubmitButton } from '../../../../components/ActionForm.tsx'
import { Confirm } from '../../../../components/Confirm.tsx'
import { requireAdmin } from '../../../../lib/auth.ts'
import { listCourses, type Course } from '../../../../lib/courses.ts'
import { getDb } from '../../../../lib/db/index.ts'
import { COLOR_KEYS, PALETTE, colorHex } from '../../../../lib/palette.ts'
import { addCourse, editCourse, removeCourse } from '../../actions.ts'
import styles from '../../admin.module.css'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Kurse verwalten' }

function CourseFields({ course, fallback }: { course?: Course; fallback: string }) {
  return (
    <>
      <label className="field">
        <span>Name</span>
        <input name="name" required maxLength={60} defaultValue={course?.name} autoComplete="off" />
        <FieldError name="name" />
      </label>
      <label className="field">
        <span>Kürzel (höchstens 4 Zeichen, z. B. T1)</span>
        <input name="label" required maxLength={4} defaultValue={course?.label} autoComplete="off" />
        <FieldError name="label" />
      </label>
      <fieldset>
        <legend>Farbe</legend>
        <div className={styles.choices}>
          {COLOR_KEYS.map((key) => (
            <label key={key} className={styles.swatch} style={{ '--paint-color': PALETTE[key].hex } as CSSProperties}>
              <input type="radio" name="color" value={key} required defaultChecked={key === (course?.color ?? fallback)} />
              <span>{PALETTE[key].name}</span>
            </label>
          ))}
        </div>
        <FieldError name="color" />
      </fieldset>
    </>
  )
}

export default async function CoursesPage() {
  await requireAdmin()
  const courses = listCourses(getDb())
  // Suggest a colour that no course has yet.
  const free = COLOR_KEYS.find((key) => !courses.some((c) => c.color === key)) ?? COLOR_KEYS[0]

  return (
    <>
      <h1 className={styles.title}>Kurse</h1>
      {courses.length === 0 ? (
        <p className="empty">Noch keine Kurse.</p>
      ) : (
        <ul className={styles.rows}>
          {courses.map((course) => (
            <li key={course.id} className={styles.item}>
              <span className={styles.chip} style={{ background: colorHex(course.color) }}>
                {course.label}
              </span>
              <span className={styles.grow}>{course.name}</span>
              <details className={styles.edit}>
                <summary className="button button-plain">Bearbeiten</summary>
                <ActionForm action={editCourse} className={styles.form}>
                  <input type="hidden" name="id" value={course.id} />
                  <CourseFields course={course} fallback={free} />
                  <SubmitButton>Speichern</SubmitButton>
                </ActionForm>
              </details>
              <Confirm
                action={removeCourse}
                id={course.id}
                label="Löschen"
                question={`Kurs ${course.label} wirklich löschen?`}
                confirmLabel="Ja, löschen"
              />
            </li>
          ))}
        </ul>
      )}

      <h2 className={styles.heading}>Neuer Kurs</h2>
      <ActionForm key={courses.length} action={addCourse} className={`${styles.panel} ${styles.form}`}>
        <CourseFields fallback={free} />
        <SubmitButton>Kurs anlegen</SubmitButton>
      </ActionForm>
    </>
  )
}
