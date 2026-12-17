// Read-only. Run after the build. Compare references with provider records
// before handling pre-migration transactions that have no durable attempt ID.
require('dotenv').config()
const mongoose = require('mongoose')
const Reservation = require('../dist/models/Reservation').default

async function audit() {
  await mongoose.connect(process.env.MONGO_URI, { autoIndex: false, autoCreate: false })
  const records = Reservation.find({
    $or: [
      { status: 'processing' },
      { settlement_version: { $exists: false }, status: { $in: ['released', 'refunded'] } },
      { reconcile_at: { $lt: new Date(Date.now() - 10 * 60000) } },
      { refund_status: 'failed' },
      { payout_status: 'failed' },
    ],
  }).select('reference status payout_reference payout_status refund_reference refund_status updatedAt').lean()
  let count = 0
  for await (const row of records.cursor()) {
    console.log(JSON.stringify(row))
    count++
  }
  console.log('Records to cross-check:', count)
}

audit().catch(err => {
  console.error('Audit failed:', err.name)
  process.exitCode = 1
}).finally(() => mongoose.disconnect())
