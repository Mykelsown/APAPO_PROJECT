import { useState } from 'react'
import type { PaymentStatus, PreviewResponse } from '../../api/types'
import { formatKobo } from '../../lib/money'
import { Button, useToast } from '../ui'

interface Props {
  open: boolean
  status: PaymentStatus
  preview: PreviewResponse
  recipient: string
  onClose: () => void
}

export function ShareReceiptModal(props: Props) {
  return props.open ? <ShareReceiptBody {...props} /> : null
}

function ShareReceiptBody({ status, preview, recipient, onClose }: Props) {
  const toast = useToast()
  const [copied, setCopied] = useState(false)
  // Stamped once when the receipt opens, so re-renders do not change the time.
  const [now] = useState(() => new Date().toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' }))

  const feeKobo = status.total_fee_kobo ?? preview.total_fee_kobo
  const totalCharged = preview.total_amount_kobo + feeKobo

  const receiptText = `*APAPO TRANSFER RECEIPT*
Reference: ${status.payment_id}
Date: ${now}
Status: Successful

Recipient: ${recipient}
Total Amount: ${formatKobo(preview.total_amount_kobo)}
Network Fees: ${formatKobo(feeKobo)}
Total Charged: ${formatKobo(totalCharged)}

*Multi-Account Breakdown:*
${status.legs.map((l) => `- ${l.bank_name ?? l.account_id}: ${formatKobo(l.amount_kobo)}`).join('\n')}

_Orchestrated securely via Apapo Multi-Bank Infrastructure_`

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(receiptText)
      setCopied(true)
      toast.show('Receipt copied to clipboard for WhatsApp or SMS.', 'success')
      setTimeout(() => setCopied(false), 2500)
    } catch {
      toast.show('Could not copy automatically. You can copy the text below.', 'error')
    }
  }

  function handlePrint() {
    window.print()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#021d1c]/70 p-4 sm:items-center"
    >
      <div className="max-h-[90vh] w-full max-w-sm space-y-4 overflow-y-auto rounded-[20px] border border-[var(--color-border-card)] bg-[var(--color-surface)] p-5">
        <div className="flex items-center justify-between border-b border-[var(--color-border-card)] pb-2">
          <div className="flex items-center gap-1.5">
            <span className="type-support text-[var(--color-teal)]">Apapo</span>
            <span className="type-support text-[var(--color-ink-muted)] font-semibold">Transaction receipt</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="type-support text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer font-semibold"
          >
            Close
          </button>
        </div>

        {/* RECEIPT CARD */}
        <div className="type-support space-y-3 rounded-[14px] border border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-4 text-[var(--color-ink)]">
          <div className="border-b border-dashed border-[var(--color-border-input)] pb-2 text-center">
            <p className="type-support text-[var(--color-ink)]">Official payment proof</p>
            <p className="type-support text-[var(--color-ink-muted)] font-medium">Ref: {status.payment_id}</p>
            <p className="type-support text-[var(--color-ink-muted)] font-medium">{now}</p>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between">
              <span className="text-[var(--color-ink-muted)] font-medium">Recipient:</span>
              <span className="text-[var(--color-ink)] font-semibold">{recipient}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--color-ink-muted)] font-medium">Total Sent:</span>
              <span className="text-[var(--color-teal)] font-semibold">{formatKobo(preview.total_amount_kobo)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--color-ink-muted)] font-medium">Service Fees:</span>
              <span className="text-[var(--color-ink)] font-semibold">{formatKobo(feeKobo)}</span>
            </div>
          </div>

          <div className="border-t border-dashed border-[var(--color-border-input)] pt-2">
            <p className="type-support text-[var(--color-ink-muted)] font-semibold">Source accounts debited</p>
            <div className="mt-1 space-y-1">
              {status.legs.map((l) => (
                <div key={l.account_id} className="type-support flex justify-between">
                  <span>{l.bank_name ?? l.account_id}</span>
                  <span className="font-semibold">{formatKobo(l.amount_kobo)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="type-support border-t border-[var(--color-border-card)] pt-2 text-center text-[var(--color-ink-muted)] font-semibold">
            Status: Confirmed and settled
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-1">
          <Button onClick={handleCopy} block className="type-support">
            {copied ? 'Copied to clipboard' : 'Copy receipt for WhatsApp'}
          </Button>
          <Button variant="secondary" onClick={handlePrint} block className="type-support">
            Print or save as PDF
          </Button>
        </div>
      </div>
    </div>
  )
}
