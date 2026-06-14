import { Response } from 'express'
import User from '../models/User'
import { AuthRequest } from '../middleware/auth'

const PAYSTACK_SECRET = () => process.env.PAYSTACK_SECRET_KEY!

function paystackHeaders() {
  return {
    Authorization: `Bearer ${PAYSTACK_SECRET()}`,
    'Content-Type': 'application/json',
  }
}

// GET /payout/banks — list of Nigerian banks for the payout dropdown.
export async function listBanks(_req: AuthRequest, res: Response) {
  try {
    const response = await fetch('https://api.paystack.co/bank?currency=NGN', {
      headers: paystackHeaders(),
    })
    const data = await response.json() as any
    if (!data.status) return res.status(400).json({ message: data.message || 'Could not load banks' })
    const banks = (data.data ?? []).map((b: any) => ({ name: b.name, code: b.code }))
    res.json({ banks })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

// POST /payout/resolve { bank_code, account_number } — verify and return the account name.
export async function resolveAccount(req: AuthRequest, res: Response) {
  try {
    const { bank_code, account_number } = req.body
    if (!bank_code || !account_number) {
      return res.status(400).json({ message: 'Bank and account number are required' })
    }
    const url = `https://api.paystack.co/bank/resolve?account_number=${encodeURIComponent(account_number)}&bank_code=${encodeURIComponent(bank_code)}`
    const response = await fetch(url, { headers: paystackHeaders() })
    const data = await response.json() as any
    if (!data.status) return res.status(400).json({ message: data.message || 'Could not verify account' })
    res.json({ account_number: data.data.account_number, account_name: data.data.account_name })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

// POST /payout/account { bank_code, bank_name, account_number }
// Verifies the account, creates a Paystack transfer recipient, saves it on the user.
export async function savePayoutAccount(req: AuthRequest, res: Response) {
  try {
    if (req.user!.role === 'student') {
      return res.status(403).json({ message: 'Only listers set up payouts' })
    }
    const { bank_code, bank_name, account_number } = req.body
    if (!bank_code || !account_number) {
      return res.status(400).json({ message: 'Bank and account number are required' })
    }

    // Verify the account resolves to a real name first.
    const resolveRes = await fetch(
      `https://api.paystack.co/bank/resolve?account_number=${encodeURIComponent(account_number)}&bank_code=${encodeURIComponent(bank_code)}`,
      { headers: paystackHeaders() }
    )
    const resolveData = await resolveRes.json() as any
    if (!resolveData.status) {
      return res.status(400).json({ message: resolveData.message || 'Could not verify this account' })
    }
    const accountName = resolveData.data.account_name

    // Create (or recreate) the Paystack transfer recipient.
    const recipientRes = await fetch('https://api.paystack.co/transferrecipient', {
      method: 'POST',
      headers: paystackHeaders(),
      body: JSON.stringify({
        type: 'nuban',
        name: accountName,
        account_number,
        bank_code,
        currency: 'NGN',
      }),
    })
    const recipientData = await recipientRes.json() as any
    if (!recipientData.status) {
      return res.status(400).json({ message: recipientData.message || 'Could not set up payout recipient' })
    }

    await User.findByIdAndUpdate(req.user!.id, {
      bank_code,
      bank_name,
      bank_account_number: account_number,
      bank_account_name: accountName,
      payout_recipient_code: recipientData.data.recipient_code,
    })

    res.json({
      bank_name,
      account_number,
      account_name: accountName,
      configured: true,
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

// GET /payout/account — the lister's current payout setup (no secrets).
export async function getPayoutAccount(req: AuthRequest, res: Response) {
  try {
    const user = await User.findById(req.user!.id).select('bank_name bank_account_number bank_account_name payout_recipient_code')
    if (!user) return res.status(404).json({ message: 'User not found' })
    res.json({
      configured: Boolean(user.payout_recipient_code),
      bank_name: user.bank_name ?? null,
      account_number: user.bank_account_number ?? null,
      account_name: user.bank_account_name ?? null,
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

// Initiates a Paystack transfer to a landlord. Returns { ok, reference } — never throws.
export async function sendLandlordPayout(recipientCode: string, amountNaira: number, reason: string) {
  try {
    const response = await fetch('https://api.paystack.co/transfer', {
      method: 'POST',
      headers: paystackHeaders(),
      body: JSON.stringify({
        source: 'balance',
        amount: Math.round(amountNaira * 100), // kobo
        recipient: recipientCode,
        reason,
      }),
    })
    const data = await response.json() as any
    if (!data.status) return { ok: false as const, reference: undefined }
    // status can be 'success', 'pending', or 'otp' — treat success/pending as initiated.
    return { ok: true as const, reference: data.data?.reference as string | undefined }
  } catch {
    return { ok: false as const, reference: undefined }
  }
}
