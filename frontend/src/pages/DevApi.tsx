import { useState } from 'react'
import { api } from '../api/client'
import { toApiError } from '../api/errors'
import { session } from '../api/session'
import { Button, Card, RiskBadge } from '../components/ui'
import { demoPayees } from '../lib/demoPayees'
import { formatKobo } from '../lib/money'

type Call = [label: string, run: () => Promise<unknown>]

const [LOW, UNKNOWN, HIGH] = demoPayees('real').map((d) => d.recipient)

const calls: Call[] = [
  ['auth.sendOtp', () => api.auth.sendOtp('+2348012345678')],
  [
    'auth.verifyOtp',
    async () => {
      const r = await api.auth.verifyOtp('+2348012345678', '123456')
      session.set(r.token)
      return r
    },
  ],
  ['auth.submitBvn', () => api.auth.submitBvn('22552255225')],
  ['auth.setPin', () => api.auth.setPin({ pin: '4821', confirm_pin: '4821' })],
  ['auth.refresh', () => api.auth.refresh()],
  ['banks.supported', () => api.banks.supported()],
  ['banks.linked', () => api.banks.linked()],
  ['banks.link', () => api.banks.link({ bank_name: 'Apex Bank', consent: true })],
  ['accounts.list', () => api.accounts.list()],
  ['accounts.listWithStatus', () => api.accounts.listWithStatus()],
  ['dashboard.get', () => api.dashboard.get()],
  ['splitPay.preview (3 legs)', () => api.splitPay.preview({ amount_kobo: 15_000_000, recipient: LOW })],
  ['splitPay.preview (high risk)', () => api.splitPay.preview({ amount_kobo: 100_000, recipient: HIGH })],
  ['payments.list', () => api.payments.list()],
  ['safeSend.riskCheck', () => api.safeSend.riskCheck({ recipient: UNKNOWN, amount_kobo: 5000 })],
  ['safeSend.shieldCheck', () => api.safeSend.shieldCheck()],
  ['splitReceive.getRules', () => api.splitReceive.getRules()],
  ['splitReceive.runs', () => api.splitReceive.runs()],
  ['splitReceive.reconciliation', () => api.splitReceive.reconciliation()],
  ['insights.shifts', () => api.insights.shifts()],
  ['security.audit', () => api.security.audit()],
  ['security.getLimits', () => api.security.getLimits()],
  ['security.sessions', () => api.security.sessions()],
]

export function DevApi() {
  const [out, setOut] = useState('')
  const [busy, setBusy] = useState(false)

  async function run([label, fn]: Call) {
    setBusy(true)
    try {
      setOut(`${label}\n${JSON.stringify(await fn(), null, 2)}`)
    } catch (e) {
      const err = toApiError(e)
      setOut(`${label}\nERROR ${err.code}: ${err.message}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="space-y-4 lg:col-span-7">
          <Card className="space-y-2 p-5">
            <h1 className="type-page-title text-[var(--color-ink)]">API Explorer</h1>
            <p className="type-support text-[var(--color-ink-muted)]">
              Wired directly to the Go backend via <span className="font-mono">@apapo/shared</span>. Run <span className="font-mono">auth.verifyOtp</span> first to sign in.
            </p>
            <p className="type-support flex items-center gap-2 text-[var(--color-ink)] font-mono">
              Sample: {formatKobo(12_345_678)} <RiskBadge tier="unknown" />
            </p>
          </Card>

          <Card className="space-y-3 p-5">
            <h2 className="type-support text-[var(--color-ink-muted)] font-semibold">Endpoint Triggers</h2>
            <div className="flex flex-wrap gap-2">
              {calls.map((c) => (
                <Button key={c[0]} variant="secondary" disabled={busy} onClick={() => run(c)} className="type-support min-h-9 font-mono">
                  {c[0]}
                </Button>
              ))}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-5 lg:sticky lg:top-6">
          <div className="type-support rounded-[19px] border border-[#25554e] bg-[#042f2e] p-4 text-[#e0f3eb] font-mono">
            <div className="flex items-center justify-between border-b border-[#25554e] pb-2 mb-2">
              <span className="type-support text-[#bdf1db] font-medium">Console Response</span>
              <button type="button" onClick={() => setOut('')} className="type-support text-[#9fc4b8] hover:text-white cursor-pointer">
                Clear
              </button>
            </div>
            <pre className="max-h-[600px] overflow-auto whitespace-pre-wrap leading-relaxed">
              {out || '// Click any endpoint on the left to execute and view JSON response.'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}
