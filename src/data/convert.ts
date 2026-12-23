import { Timestamp } from 'firebase/firestore'

export const aDate = (v: unknown): Date | null => {
  if (!v) return null
  if (v instanceof Timestamp) return v.toDate()
  if (v instanceof Date) return v
  return null
}

export const aTimestamp = (d: Date | null | undefined) => (d ? Timestamp.fromDate(d) : null)
