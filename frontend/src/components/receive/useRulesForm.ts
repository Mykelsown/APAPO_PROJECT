import { useState } from 'react'
import { api } from '../../api/client'
import { toApiError } from '../../api/errors'
import { session, type CachedExtBeneficiary } from '../../api/session'
import type { Account, DestinationInput, SplitReceiveRules } from '../../api/types'
import { useToast } from '../ui'
import { parseNairaToKobo } from '../../lib/money'

interface Source {
  rules: SplitReceiveRules | null
  accounts: Account[]
}

const TEN_DIGITS = /^\d{10}$/
const DEFAULT_EXTERNAL_TARGETS: CachedExtBeneficiary[] = [
  { bank_code: 'zenith', account_number: '1000000003', account_name: 'External Target 1' },
  { bank_code: 'gtbank', account_number: '1000000004', account_name: 'External Target 2' },
  { bank_code: 'access', account_number: '1000000005', account_name: 'External Target 3' },
  { bank_code: 'uba', account_number: '1000000006', account_name: 'External Target 4' },
]

function hydrateBeneficiary(
  b: NonNullable<DestinationInput['beneficiary']>,
  cached: CachedExtBeneficiary[],
): { beneficiary: NonNullable<DestinationInput['beneficiary']>; needsReentry: boolean } {
  const num = (b.account_number ?? '').trim()
  if (TEN_DIGITS.test(num)) {
    return { beneficiary: { ...b, account_number: num }, needsReentry: false }
  }
  const last4 = num.slice(-4)
  if (/^\d{4}$/.test(last4)) {
    const exact = cached.find(
      (c) =>
        c.bank_code.toLowerCase() === b.bank_code.toLowerCase() &&
        c.account_number.endsWith(last4) &&
        c.account_name === b.account_name,
    )
    const fallback =
      exact ??
      cached.find(
        (c) => c.bank_code.toLowerCase() === b.bank_code.toLowerCase() && c.account_number.endsWith(last4),
      )
    if (fallback) {
      return {
        beneficiary: { ...b, account_number: fallback.account_number },
        needsReentry: false,
      }
    }
  }
  return {
    beneficiary: { ...b, account_number: '' },
    needsReentry: true,
  }
}

function nextUniqueExternalTarget(destinations: DestinationInput[]): CachedExtBeneficiary {
  const used = new Set(
    destinations
      .filter((d) => d.beneficiary)
      .map((d) => `${d.beneficiary!.bank_code.toLowerCase()}/${d.beneficiary!.account_number}`),
  )
  for (const cand of DEFAULT_EXTERNAL_TARGETS) {
    if (!used.has(`${cand.bank_code.toLowerCase()}/${cand.account_number}`)) {
      return { ...cand }
    }
  }
  for (let i = 7; i < 99; i++) {
    const acct = `10000000${String(i).padStart(2, '0')}`
    if (!used.has(`zenith/${acct}`)) {
      return { bank_code: 'zenith', account_number: acct, account_name: `External Target ${i}` }
    }
  }
  return { bank_code: 'zenith', account_number: '1000000099', account_name: 'External Target' }
}

/**
 * Everything the rules editor and the simulator share: the draft rules, the confirmation fields,
 * and the actions that save or disable them. It lives above the tabs so unsaved edits survive a tab switch.
 */
export function useRulesForm(source: Source | null | undefined, reload: () => Promise<unknown>) {
  const toast = useToast()
  const accounts = source?.accounts ?? []

  const [receivingId, setReceivingId] = useState<string>('')
  const [destinations, setDestinations] = useState<DestinationInput[]>([])
  const [consent, setConsent] = useState(false)
  const [pin, setPin] = useState('')
  const [saving, setSaving] = useState(false)
  const [ruleNotice, setRuleNotice] = useState<string | null>(null)
  // Simulator test amount in naira text
  const [simNaira, setSimNaira] = useState('100,000')

  // Fill the form whenever fresh data arrives (adjusting state while rendering, not in an effect).
  const [syncedSource, setSyncedSource] = useState(source)
  if (source !== syncedSource) {
    setSyncedSource(source)
    const nextAccounts = source?.accounts ?? []
    const validIds = new Set(nextAccounts.map((a) => a.account_id))
    const cachedExt = session.getExtAccounts()

    if (source?.rules) {
      const rawRecv = source.rules.receiving_account_id
      const recvRevoked = Boolean(rawRecv && !validIds.has(rawRecv))
      const nextRecv = recvRevoked ? (nextAccounts[0]?.account_id ?? '') : rawRecv || nextAccounts[0]?.account_id || ''

      let removedRevoked = 0
      let removedSelf = 0
      let needsNubanReentry = false
      const sanitized: DestinationInput[] = []

      for (const d of source.rules.destinations) {
        if (d.account_id) {
          if (!validIds.has(d.account_id)) {
            removedRevoked += 1
            continue
          }
          if (d.account_id === nextRecv) {
            removedSelf += 1
            continue
          }
          sanitized.push(d)
        } else if (d.beneficiary) {
          const hydrated = hydrateBeneficiary(d.beneficiary, cachedExt)
          if (hydrated.needsReentry) needsNubanReentry = true
          sanitized.push({ ...d, beneficiary: hydrated.beneficiary })
        } else {
          sanitized.push(d)
        }
      }

      const notices: string[] = []
      if (recvRevoked) {
        notices.push('Your previous receiving account was revoked; switched to your first available account.')
      }
      if (removedRevoked > 0) {
        notices.push(`Removed ${removedRevoked} revoked destination account${removedRevoked > 1 ? 's' : ''}.`)
      }
      if (removedSelf > 0) {
        notices.push('Removed destination matching the receiving account.')
      }
      if (needsNubanReentry) {
        notices.push('Re-enter 10-digit NUBAN for masked external destination(s) before saving.')
      }

      setReceivingId(nextRecv)
      setDestinations(sanitized)
      setConsent(source.rules.active)
      setRuleNotice(notices.length > 0 ? notices.join(' ') : null)
    } else if (nextAccounts.length > 0) {
      const nextRecv = validIds.has(receivingId) ? receivingId : nextAccounts[0].account_id
      setReceivingId(nextRecv)
      setDestinations((prev) =>
        prev.filter((d) => !d.account_id || (validIds.has(d.account_id) && d.account_id !== nextRecv)),
      )
      setRuleNotice(null)
    }
  }

  const totalPercent = destinations.reduce((sum, d) => sum + (d.percent ?? 0), 0)
  const testKobo = parseNairaToKobo(simNaira) ?? 10_000_000

  function selectReceivingId(nextId: string) {
    setReceivingId(nextId)
    if (destinations.some((d) => d.account_id === nextId)) {
      setDestinations((prev) => prev.filter((d) => d.account_id !== nextId))
      setRuleNotice('Removed destination matching the selected receiving account.')
    }
  }

  function addDestination() {
    if (destinations.length >= 4) {
      toast.show('Maximum 4 destinations allowed.', 'error')
      return
    }
    const available = accounts.find(
      (a) => a.account_id !== receivingId && !destinations.some((d) => d.account_id === a.account_id),
    )
    if (available) {
      setDestinations([...destinations, { account_id: available.account_id, percent: 20 }])
    } else {
      setDestinations([
        ...destinations,
        {
          beneficiary: nextUniqueExternalTarget(destinations),
          fixed_kobo: 500_000,
        },
      ])
    }
  }

  function removeDestination(index: number) {
    setDestinations(destinations.filter((_, i) => i !== index))
  }

  function updateDestination(index: number, updated: Partial<DestinationInput>) {
    setDestinations(destinations.map((d, i) => (i === index ? { ...d, ...updated } : d)))
  }

  async function saveRules() {
    if (!receivingId || !accounts.some((a) => a.account_id === receivingId)) {
      toast.show('Please choose a valid receiving account.', 'error')
      return
    }
    if (destinations.length === 0) {
      setRuleNotice('Add at least 1 destination target before saving.')
      toast.show('Add at least 1 destination target.', 'error')
      return
    }

    const seen = new Set<string>()
    const normalizedDestinations: DestinationInput[] = []
    for (const d of destinations) {
      if (d.account_id) {
        if (!accounts.some((a) => a.account_id === d.account_id)) {
          toast.show('One of your destination accounts is no longer linked.', 'error')
          return
        }
        if (d.account_id === receivingId) {
          toast.show('Destination account cannot be the receiving account.', 'error')
          return
        }
        if (seen.has(d.account_id)) {
          setRuleNotice('Each destination can only be listed once.')
          toast.show('Each destination can only be listed once.', 'error')
          return
        }
        seen.add(d.account_id)
        normalizedDestinations.push(d)
      } else if (d.beneficiary) {
        const bankCode = d.beneficiary.bank_code.trim()
        const accountNumber = d.beneficiary.account_number.trim()
        const accountName = d.beneficiary.account_name.trim()
        if (!bankCode) {
          toast.show('Choose a bank for each external destination.', 'error')
          return
        }
        if (!TEN_DIGITS.test(accountNumber)) {
          setRuleNotice('Re-enter 10-digit NUBAN for external destinations before saving.')
          toast.show('Re-enter 10-digit NUBAN for external destinations.', 'error')
          return
        }
        if (!accountName) {
          toast.show('Enter a beneficiary name for external destinations.', 'error')
          return
        }
        const key = `${bankCode.toLowerCase()}/${accountNumber}`
        if (seen.has(key)) {
          setRuleNotice('Duplicate external destinations are not allowed.')
          toast.show('Each destination can only be listed once.', 'error')
          return
        }
        seen.add(key)
        normalizedDestinations.push({
          ...d,
          beneficiary: {
            bank_code: bankCode,
            account_number: accountNumber,
            account_name: accountName,
          },
        })
      }

      const hasPct = (d.percent ?? 0) > 0
      const hasFixed = (d.fixed_kobo ?? 0) > 0
      if (hasPct === hasFixed) {
        toast.show('Each destination needs a positive percentage or fixed amount.', 'error')
        return
      }
    }

    if (totalPercent > 100) {
      toast.show('Total percentage cannot exceed 100%.', 'error')
      return
    }
    if (!consent) {
      toast.show('Standing consent is required to automatically split credits.', 'error')
      return
    }
    if (pin.length < 4) {
      toast.show('Please enter your 4 to 6 digit security PIN.', 'error')
      return
    }

    setSaving(true)
    try {
      await api.splitReceive.setRules({
        receiving_account_id: receivingId,
        destinations: normalizedDestinations,
        standing_consent: consent,
        pin,
      })
      const extToCache = normalizedDestinations
        .map((d) => d.beneficiary)
        .filter((b): b is CachedExtBeneficiary => Boolean(b))
      session.saveExtAccounts(extToCache)
      setRuleNotice(null)
      toast.show('Split-Receive rules activated successfully.', 'success')
      setPin('')
      await reload()
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function disableRules() {
    setSaving(true)
    try {
      await api.splitReceive.disableRules()
      toast.show('Split-Receive rules disabled.', 'info')
      await reload()
    } catch (e) {
      toast.show(toApiError(e).message, 'error')
    } finally {
      setSaving(false)
    }
  }

  function applyPreset(preset: 'sme' | 'family' | 'wealth') {
    const otherAccounts = accounts.filter((a) => a.account_id !== receivingId)
    if (otherAccounts.length === 0) {
      toast.show('Link additional accounts to use strategy presets.', 'info')
      return
    }

    if (preset === 'sme') {
      const targets: DestinationInput[] = [{ account_id: otherAccounts[0].account_id, percent: 30 }]
      if (otherAccounts.length > 1) {
        targets.push({ account_id: otherAccounts[1].account_id, percent: 10 })
      }
      setDestinations(targets)
      toast.show('Applied SME / Business preset (60% Ops, 30% Tax, 10% Reserve).', 'success')
    } else if (preset === 'family') {
      const targets: DestinationInput[] = [{ account_id: otherAccounts[0].account_id, percent: 25 }]
      setDestinations(targets)
      toast.show('Applied Family Provider preset (75% Main, 25% Savings).', 'success')
    } else if (preset === 'wealth') {
      const targets: DestinationInput[] = [{ account_id: otherAccounts[0].account_id, percent: 30 }]
      if (otherAccounts.length > 1) {
        targets.push({ account_id: otherAccounts[1].account_id, percent: 20 })
      }
      setDestinations(targets)
      toast.show('Applied 50/30/20 Rule preset (50% Main, 30% Savings, 20% Investment).', 'success')
    }
  }

  return {
    accounts,
    rules: source?.rules ?? null,
    receivingId,
    setReceivingId: selectReceivingId,
    destinations,
    consent,
    setConsent,
    pin,
    setPin,
    saving,
    ruleNotice,
    setRuleNotice,
    simNaira,
    setSimNaira,
    totalPercent,
    testKobo,
    addDestination,
    removeDestination,
    updateDestination,
    applyPreset,
    saveRules,
    disableRules,
  }
}

export type RulesForm = ReturnType<typeof useRulesForm>
