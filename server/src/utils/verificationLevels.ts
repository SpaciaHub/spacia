export interface VerificationLevel {
  key: string
  label: string
  passed: boolean
}

export function buildVerificationLevels(user: any, trustSummary?: any): VerificationLevel[] {
  const manual = user.verification_method === 'in_person'
  return [
    {
      key: 'contact',
      label: 'Contact details on file',
      passed: Boolean(user.phone),
    },
    {
      key: 'identity',
      label: manual ? 'Original ID checked in person' : 'NIN and face check submitted',
      passed: manual ? user.verification_id_checked === true : Boolean(user.nin),
    },
    {
      key: 'property_docs',
      label: manual ? 'Property authorisation checked in person' : 'Property or agency documents uploaded',
      passed: manual ? user.verification_authority_checked === true : Boolean(user.verification_docs?.length),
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
