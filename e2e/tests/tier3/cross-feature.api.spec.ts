import { describe, expect, it } from 'vitest';
import {
  uniqueIdempotencyKey,
  waitForPaymentSettle,
} from '../../src/helpers/api-client';
import {
  DEMO_USER_2,
  RECIPIENTS,
  loginUser,
  onboardFreshUser,
  setDemoFailure,
} from '../../src/helpers/fixtures';
import { assertApiErrorShape } from '../../src/helpers/assertions';

describe('Tier 3 API — Cross-Feature Combinations', () => {
  it('Combo 1: Signup -> Link banks -> Dashboard balance -> Split-Pay P2P -> Sender Activity & Recipient balance', async () => {
    const recipientBeforeClient = await loginUser(DEMO_USER_2.phone, DEMO_USER_2.pin);
    const recipientBeforeDash = await recipientBeforeClient.get<{ total_balance_kobo: number }>(
      '/api/dashboard',
    );
    const recipientBeforeTotal = recipientBeforeDash.body.total_balance_kobo;

    // Onboard sender and link Apex (70k) + Delta (60k)
    const sender = await onboardFreshUser({
      linkBanks: ['apex', 'delta'],
      pin: '4821',
      displayName: 'Tunde Bakare',
      setPrimaryReceiving: true,
    });

    const senderDashBefore = await sender.client.get<{ total_balance_kobo: number }>('/api/dashboard');
    expect(senderDashBefore.body.total_balance_kobo).toBe(13_000_000); // ₦130,000

    // Lookup recipient & execute P2P Split-Pay of ₦80,000 (draws across Apex + Delta)
    const lookup = await sender.client.get<{ user: { display_name: string } }>(
      `/api/users/lookup?phone=${encodeURIComponent(DEMO_USER_2.phone)}`,
    );
    expect(lookup.status).toBe(200);
    expect(lookup.body.user.display_name).toBe('Bola A.');

    const exec = await sender.client.post<{ id: string }>(
      '/api/splitpay/execute',
      {
        amount_kobo: 8_000_000,
        recipient: { apapo_phone: DEMO_USER_2.phone },
        pin: '4821',
      },
      { headers: { 'Idempotency-Key': uniqueIdempotencyKey('t3-p2p') } },
    );
    expect(exec.status).toBe(202);
    const settled = await waitForPaymentSettle(sender.client, exec.body.id);
    expect(settled.state).toBe('completed');
    expect(settled.legs).toHaveLength(2);

    // Sender balance reduced by 8,000,000 kobo, payment & recent recipient recorded
    const senderDashAfter = await sender.client.get<{ total_balance_kobo: number }>('/api/dashboard');
    expect(senderDashAfter.body.total_balance_kobo).toBe(5_000_000);

    const payments = await sender.client.get<{ payments: Array<{ id: string; state: string }> }>(
      '/api/payments',
    );
    expect(payments.body.payments.some((p) => p.id === exec.body.id && p.state === 'completed')).toBe(true);

    const recent = await sender.client.get<{
      recipients: Array<{ recipient_type: string; masked_display_name?: string }>;
    }>('/api/recipients/recent');
    expect(recent.body.recipients[0]).toMatchObject({
      recipient_type: 'apapo',
      masked_display_name: 'Bola A.',
    });

    // Recipient balance increased by 8,000,000 kobo
    const recipientAfterDash = await recipientBeforeClient.get<{ total_balance_kobo: number }>(
      '/api/dashboard',
    );
    expect(recipientAfterDash.body.total_balance_kobo).toBe(recipientBeforeTotal + 8_000_000);
  });

  it('Combo 2: Primary Receiving Account switch -> Split-Receive rules -> Simulate credit -> Balanced Reconciliation', async () => {
    const user = await onboardFreshUser({
      linkBanks: ['apex', 'delta', 'savanna'],
      pin: '4821',
      setPrimaryReceiving: true,
    });
    const { client } = user;

    const accts = await client.get<{ accounts: Array<{ id: string; bank_code: string }> }>('/api/accounts');
    const byCode = (c: string) => accts.body.accounts.find((a) => a.bank_code === c)!.id;

    // Switch primary receiving account from Apex to Delta
    const switchRes = await client.put<{ receiving_account: { id: string; bank_code: string } }>(
      '/api/me/receiving-account',
      { account_id: byCode('delta') },
    );
    expect(switchRes.status).toBe(200);
    expect(switchRes.body.receiving_account.bank_code).toBe('delta');

    // Configure Split-Receive on Delta -> 50% Apex, 20% Savanna (30% kept in Delta)
    const rulesRes = await client.put('/api/splitreceive/rules', {
      receiving_account_id: byCode('delta'),
      destinations: [
        { account_id: byCode('apex'), percent: 50 },
        { account_id: byCode('savanna'), percent: 20 },
      ],
      standing_consent: true,
      pin: '4821',
    });
    expect(rulesRes.status).toBe(200);

    // Simulate incoming credit on Delta
    const sim = await client.post<{ scan?: { new_runs: string[] } }>('/api/demo/simulate-credit', {
      amount_kobo: 10_000_000,
      sender_name: 'Eko Market Co',
      verified: true,
    });
    expect(sim.status).toBe(201);
    expect(sim.body.scan?.new_runs).toHaveLength(1);

    const rec = await client.get<{
      credits: Array<{ sent_kobo: number; kept_kobo: number; balanced: boolean }>;
    }>('/api/reconciliation');
    expect(rec.body.credits[0].balanced).toBe(true);
    expect(rec.body.credits[0].sent_kobo).toBe(7_000_000);
    expect(rec.body.credits[0].kept_kobo).toBe(3_000_000);
  });

  it('Combo 3: Daily Limit edit -> Split-Pay blocked -> Limit raised -> Split-Pay succeeds', async () => {
    const user = await onboardFreshUser({ linkBanks: ['apex', 'delta'], pin: '4821' });
    const { client } = user;

    // Lower daily limit to ₦10,000
    expect(
      (await client.put('/api/security/limits', { daily_limit_kobo: 1_000_000, pin: '4821' })).status,
    ).toBe(200);

    // Execute ₦25,000 payment -> blocked with daily_limit_exceeded
    const blocked = await client.post(
      '/api/splitpay/execute',
      { amount_kobo: 2_500_000, recipient: RECIPIENTS.clean, pin: '4821' },
      { headers: { 'Idempotency-Key': uniqueIdempotencyKey('t3-lim-blk') } },
    );
    assertApiErrorShape(blocked, 422, 'daily_limit_exceeded');

    // Raise daily limit to ₦100,000
    expect(
      (await client.put('/api/security/limits', { daily_limit_kobo: 10_000_000, pin: '4821' })).status,
    ).toBe(200);

    // Execute ₦25,000 payment -> accepted & completed
    const allowed = await client.post<{ id: string }>(
      '/api/splitpay/execute',
      { amount_kobo: 2_500_000, recipient: RECIPIENTS.clean, pin: '4821' },
      { headers: { 'Idempotency-Key': uniqueIdempotencyKey('t3-lim-ok') } },
    );
    expect(allowed.status).toBe(202);
    const settled = await waitForPaymentSettle(client, allowed.body.id);
    expect(settled.state).toBe('completed');
  });

  it('Combo 4: Revoke bank -> Partial sync degradation -> Re-link -> Full sync restored', async () => {
    const user = await onboardFreshUser({
      linkBanks: ['apex', 'delta', 'savanna', 'harbor'],
      pin: '4821',
    });
    const { client } = user;

    const linksBefore = await client.get<{ links: Array<{ id: string; bank_code: string }> }>(
      '/api/banks/linked',
    );
    expect(linksBefore.body.links).toHaveLength(4);
    const harborLinkId = linksBefore.body.links.find((l) => l.bank_code === 'harbor')!.id;

    // Revoke Harbor (₦20k) -> balance drops from ₦195k to ₦175k
    expect((await client.del(`/api/banks/${harborLinkId}`)).status).toBe(200);
    const dashRevoked = await client.get<{
      total_balance_kobo: number;
      banks: Array<{ bank_code: string }>;
    }>('/api/dashboard');
    expect(dashRevoked.body.total_balance_kobo).toBe(17_500_000);
    expect(dashRevoked.body.banks.some((b) => b.bank_code === 'harbor')).toBe(false);

    // Force Savanna down -> partial sync reported cleanly
    await setDemoFailure({ bank_code: 'savanna' }, 'bank_down');
    try {
      const dashPartial = await client.get<{
        total_balance_kobo: number;
        banks: Array<{ bank_code: string; unavailable: boolean }>;
      }>('/api/dashboard');
      expect(dashPartial.status).toBe(200);
      expect(dashPartial.body.total_balance_kobo).toBe(13_000_000); // Apex 70k + Delta 60k
      expect(dashPartial.body.banks.find((b) => b.bank_code === 'savanna')?.unavailable).toBe(true);

      const acctsPartial = await client.get<{
        accounts: Array<{ bank_code: string }>;
        unavailable: Array<{ bank_code: string }>;
      }>('/api/accounts');
      expect(acctsPartial.status).toBe(200);
      expect(acctsPartial.body.unavailable.some((u) => u.bank_code === 'savanna')).toBe(true);
    } finally {
      await setDemoFailure({ bank_code: 'savanna' }, 'none');
    }

    // Re-link Harbor -> full 4-bank sync (₦195,000) restored
    const relink = await client.post('/api/banks/link', {
      bank_code: 'harbor',
      consent: { accepted: true, scopes: ['accounts', 'balances', 'transactions'] },
    });
    expect(relink.status).toBe(201);
    const dashRestored = await client.get<{
      total_balance_kobo: number;
      banks: Array<{ bank_code: string; unavailable: boolean }>;
    }>('/api/dashboard');
    expect(dashRestored.body.total_balance_kobo).toBe(19_500_000);
    expect(dashRestored.body.banks.every((b) => !b.unavailable)).toBe(true);
  });
});
