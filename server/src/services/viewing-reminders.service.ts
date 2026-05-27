import Viewing from '../models/Viewing'
import { sendViewingReminderEmail } from './email.service'

const MINUTE = 60 * 1000
const CHECK_INTERVAL_MS = 10 * MINUTE
const WINDOW_GRACE_MS = 10 * MINUTE

type ReminderKind = '24h' | '2h'

function reminderWindow(kind: ReminderKind) {
  const offset = kind === '24h' ? 24 * 60 * MINUTE : 2 * 60 * MINUTE
  const now = Date.now()
  return {
    from: new Date(now + offset - WINDOW_GRACE_MS),
    to: new Date(now + offset + WINDOW_GRACE_MS),
    field: kind === '24h' ? 'reminder_24h_sent' : 'reminder_2h_sent',
    label: kind === '24h' ? '24-hour' : '2-hour',
  }
}

async function sendReminder(viewing: any, kind: ReminderKind) {
  const listing = viewing.listing_id
  const student = viewing.student_id
  const landlord = viewing.landlord_id
  const window = reminderWindow(kind)
  const details = {
    listingTitle: listing?.title ?? 'Viewing',
    address: listing?.address ?? '',
    requestedDate: viewing.requested_date,
    windowLabel: window.label,
  }

  const sends: Promise<unknown>[] = []
  if (student?.email) {
    sends.push(sendViewingReminderEmail(student.email, student.full_name ?? 'there', 'student', {
      ...details,
      counterpartName: landlord?.full_name ?? 'the lister',
    }))
  }
  if (landlord?.email) {
    sends.push(sendViewingReminderEmail(landlord.email, landlord.full_name ?? 'there', 'landlord', {
      ...details,
      counterpartName: student?.full_name ?? 'the student',
    }))
  }

  await Promise.all(sends)
  await Viewing.updateOne({ _id: viewing._id }, { [window.field]: true })
}

async function processWindow(kind: ReminderKind) {
  const window = reminderWindow(kind)
  const viewings = await Viewing.find({
    status: 'confirmed',
    [window.field]: { $ne: true },
    requested_date: { $gte: window.from, $lte: window.to },
  })
    .populate('listing_id', 'title address')
    .populate('student_id', 'full_name email')
    .populate('landlord_id', 'full_name email')
    .limit(50)

  for (const viewing of viewings) {
    try {
      await sendReminder(viewing, kind)
    } catch (error) {
      console.error(`Failed to send ${kind} viewing reminder`, error)
    }
  }
}

export async function runViewingReminderSweep() {
  await Promise.all([
    processWindow('24h'),
    processWindow('2h'),
  ])
}

export function startViewingReminderWorker() {
  if (process.env.DISABLE_VIEWING_REMINDERS === 'true') return

  setTimeout(() => {
    runViewingReminderSweep().catch((error) => console.error('Viewing reminder sweep failed', error))
  }, 30 * 1000)

  setInterval(() => {
    runViewingReminderSweep().catch((error) => console.error('Viewing reminder sweep failed', error))
  }, CHECK_INTERVAL_MS)
}
