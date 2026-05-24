export interface VerificationLevel {
  key: string
  label: string
  passed: boolean
}

export function buildVerificationLevels(user: any, trustSummary?: any): VerificationLevel[] {
  return [
    {
      key: 'contact',
      label: 'Contact details on file',
      passed: Boolean(user.phone),
    },
    {
      key: 'identity',
      label: 'NIN and face check submitted',
      passed: Boolean(user.nin),
    },
    {
      key: 'property_docs',
      label: 'Property or agency documents uploaded',
      passed: Boolean(user.verification_docs?.length),
    },
    {
      key: 'admin_verified',
      label: 'Approved by Spacia admin',
      passed: user.verification_status === 'verified',
    },
    {
      key: 'repeat_trusted',
      label: 'Repeat trusted lister',
      passed: Boolean(
        user.verification_status === 'verified' &&
        (trustSummary?.confirmed_viewings ?? 0) >= 3 &&
        (trustSummary?.unresolved_reports ?? 0) === 0
      ),
    },
  ]
}
