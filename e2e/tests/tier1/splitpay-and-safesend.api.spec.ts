import { describe, expect, it } from 'vitest';
import {
  uniqueIdempotencyKey,
  waitForPaymentSettle,
} from '../../src/helpers/api-client';
import {
  DEMO_USER_2,
  RECIPIENTS,
  onboardFreshUser,
} from '../../src/helpers/fixtures';
import { assertIntegerKobo } from '../../src/helpers/assertions';

describe('Tier 1 API — Split-Pay, P2P, Payments History & Safe Send', () => {
  it('previews multi-bank Split-Pay with exact kobo leg sum, fees, and Safe Send risk tiers', async () => {
    const user = await onboardFreshUser({ linkBanks: ['apex', 'delta', 'savanna'] });
    const { client } = user;

    // ₦150,000 requires 3 banks (70k + 60k + 45k available)
    const previewClean = await client.post<{
      legs: Array<{ account_id: string; bank_code: string; amount_kobo: number; fee_kobo: number }>;
      amount_kobo: number;
      total_fee_kobo: number;
      total_debit_kobo: number;
      risk: { tier: string; reasons: string[] };
      recipient: { recipient_type: string };
    }>('/api/splitpay/preview', {
      amount_kobo: 15_000_000,
      recipient: RECIPIENTS.clean,
    });
    expect(previewClean.status).toBe(200);
    expect(previewClean.body.amount_kobo).toBe(15_000_000);
    expect(previewClean.body.legs.length).toBe(3);
    const legSum = previewClean.body.legs.reduce((s, l) => s + l.amount_kobo, 0);
    const feeSum = previewClean.body.legs.reduce((s, l) => s + l.fee_kobo, 0);
    expect(legSum).toBe(15_000_000);
    expect(feeSum).toBe(previewClean.body.total_fee_kobo);
    expect(previewClean.body.total_debit_kobo).toBe(15_000_000 + feeSum);
    expect(previewClean.body.recipient.recipient_type).toBe('outside');
    expect(previewClean.body.risk.tier).not.toBe('high');

    // Flagged recipient triggers high risk tier
    const previewFlagged = await client.post<{
      risk: { tier: string; reasons: string[] };
      flags: string[];
    }>('/api/splitpay/preview', {
      amount_kobo: 100_000,
      recipient: RECIPIENTS.flagged,
    });
    expect(previewFlagged.status).toBe(200);
    expect(previewFlagged.body.risk.tier).toBe('high');
    expect(previewFlagged.body.risk.reasons.length).toBeGreaterThan(0);

    // Apapo P2P recipient lookup & preview
    const previewP2P = await client.post<{
      risk: { tier: string; reasons: string[] };
      recipient: { recipient_type: string; masked_display_name: string };
    }>('/api/splitpay/preview', {
      amount_kobo: 500_000,
      recipient: { apapo_phone: DEMO_USER_2.phone },
    });
    expect(previewP2P.status).toBe(200);
    expect(previewP2P.body.recipient.recipient_type).toBe('apapo');
    expect(previewP2P.body.recipient.masked_display_name).toBe('Bola A.');
    expect(previewP2P.body.risk.tier).toBe('low');
  });

  it('executes a Split-Pay payment with Idempotency-Key, settles to completed, conserves balance, and updates /api/payments & /api/recipients/recent', async () => {
    const user = await onboardFreshUser({ linkBanks: ['apex', 'delta', 'savanna'], pin: '4821' });
    const { client } = user;
    const key = uniqueIdempotencyKey('t1-pay');

    const dashBefore = await client.get<{ total_balance_kobo: number }>('/api/dashboard');
    expect(dashBefore.status).toBe(200);
    const balanceBefore = dashBefore.body.total_balance_kobo;

    const execRes = await client.post<{ id: string; state: string; amount_kobo: number }>(
      '/api/splitpay/execute',
      {
        amount_kobo: 15_000_000,
        recipient: RECIPIENTS.clean,
        pin: '4821',
      },
      { headers: { 'Idempotency-Key': key } },
    );
    expect(execRes.status).toBe(202);
    expect(execRes.body.id).toBeTruthy();
    assertIntegerKobo(execRes.body.amount_kobo);

    const settled = await waitForPaymentSettle(client, execRes.body.id);
    expect(settled.state).toBe('completed');
    expect(settled.legs).toHaveLength(3);
    expect(settled.legs.every((l) => l.state === 'collected')).toBe(true);

    // Outside-bank Split-Pay conserves ledger balances: balanceAfter === balanceBefore - amount_kobo
    const dashAfter = await client.get<{ total_balance_kobo: number }>('/api/dashboard');
    expect(dashAfter.status).toBe(200);
    expect(dashAfter.body.total_balance_kobo).toBe(balanceBefore - settled.amount_kobo);

    // Sent payments list contains the payment
    const paymentsRes = await client.get<{
      payments: Array<{ id: string; state: string; amount_kobo: number }>;
    }>('/api/payments?limit=10');
    expect(paymentsRes.status).toBe(200);
    expect(paymentsRes.body.payments.some((p) => p.id === execRes.body.id && p.state === 'completed')).toBe(
      true,
    );

    // Recent recipients list includes Ada Okafor
    const recentRes = await client.get<{
      recipients: Array<{ recipient_type: string; bank_code?: string; account_name?: string }>;
    }>('/api/recipients/recent?limit=10');
    expect(recentRes.status).toBe(200);
    expect(recentRes.body.recipients.length).toBeGreaterThan(0);
    expect(recentRes.body.recipients[0].recipient_type).toBe('outside');
  });

  it('supports standalone Safe Send risk check, Scam Shield alert & dismiss, and scam reporting', async () => {
    const demoUser = await onboardFreshUser({ linkBanks: ['apex'], setPrimaryReceiving: true });
    const demoClient = demoUser.client;

    // Standalone risk check
    const riskRes = await demoClient.post<{ tier: string; reasons: string[]; flags: string[] }>(
      '/api/risk/check',
      {
        amount_kobo: 100_000,
        recipient: RECIPIENTS.flagged,
      },
    );
    expect(riskRes.status).toBe(200);
    expect(riskRes.body.tier).toBe('high');

    // Simulate an unverified ₦80,000 credit on the fresh user's Apex account so Scam Shield triggers on any server
    const acctsRes = await demoClient.get<{ accounts: Array<{ id: string }> }>('/api/accounts');
    expect(acctsRes.status).toBe(200);
    const simRes = await demoClient.post('/api/demo/simulate-credit', {
      account_id: acctsRes.body.accounts[0].id,
      amount_kobo: 8_000_000,
      sender_name: 'Chuka Ventures',
      verified: false,
    });
    expect(simRes.status).toBe(201);

    const shieldRes = await demoClient.get<{
      alert: { credit_id: string; amount_kobo: number; message: string } | null;
    }>('/api/shield/check?amount_kobo=7800000');
    expect(shieldRes.status).toBe(200);
    expect(shieldRes.body.alert).not.toBeNull();
    expect(shieldRes.body.alert?.credit_id).toBeTruthy();

    const dismissRes = await demoClient.post('/api/shield/dismiss', {
      credit_id: shieldRes.body.alert!.credit_id,
    });
    expect(dismissRes.status).toBe(200);

    const afterDismiss = await demoClient.get<{ alert: unknown | null }>(
      '/api/shield/check?amount_kobo=7800000',
    );
    expect(afterDismiss.status).toBe(200);
    expect(afterDismiss.body.alert).toBeNull();

    // Fresh user can report a suspicious recipient without mutating seeded demo user's shield
    const reporter = await onboardFreshUser({ linkBanks: ['apex'] });
    const reportRes = await reporter.client.post<{ status: string }>('/api/reports', {
      recipient: { bank_code: 'delta', account_number: '9988776655' },
      evidence_ref: 'TXN-REF-2026-001',
    });
    expect(reportRes.status).toBe(201);
    expect(reportRes.body.status).toBe('recorded');

    // Duplicate report returns 200 already_reported
    const dupReport = await reporter.client.post<{ status: string }>('/api/reports', {
      recipient: { bank_code: 'delta', account_number: '9988776655' },
      evidence_ref: 'TXN-REF-2026-001',
    });
    expect(dupReport.status).toBe(200);
    expect(dupReport.body.status).toBe('already_reported');
  });
});
