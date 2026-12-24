import { describe, expect, it } from 'vitest';
import {
  ApiClient,
  uniqueIdempotencyKey,
  waitForPaymentSettle,
} from '../../src/helpers/api-client';
import {
  BACKEND_URL,
  DEMO_USER_2,
  RECIPIENTS,
  loginUser,
  onboardFreshUser,
  setDemoFailure,
} from '../../src/helpers/fixtures';
import { assertApiErrorShape } from '../../src/helpers/assertions';

describe('Tier 4 API — Real-World Application Journeys (J1–J7)', () => {
  it('Journey 1: New User Onboarding -> Multi-Bank Link -> Dashboard -> P2P Split-Pay -> Activity & Insights', async () => {
    const user = await onboardFreshUser({
      displayName: 'Kemi Adeyinka',
      pin: '4821',
      linkBanks: ['apex', 'delta'],
      setPrimaryReceiving: true,
    });

    const dash = await user.client.get<{
      total_balance_kobo: number;
      feed: { items: Array<{ id: string; category: string }> };
    }>('/api/dashboard');
    expect(dash.status).toBe(200);
    expect(dash.body.total_balance_kobo).toBe(13_000_000);
    expect(dash.body.feed.items.length).toBeGreaterThan(0);

    const preview = await user.client.post<{
      legs: Array<{ amount_kobo: number }>;
      risk: { tier: string };
    }>('/api/splitpay/preview', {
      amount_kobo: 9_000_000,
      recipient: { apapo_phone: DEMO_USER_2.phone },
    });
    expect(preview.status).toBe(200);
    expect(preview.body.legs).toHaveLength(2);
    expect(preview.body.risk.tier).toBe('low');

    const exec = await user.client.post<{ id: string }>(
      '/api/splitpay/execute',
      { amount_kobo: 9_000_000, recipient: { apapo_phone: DEMO_USER_2.phone }, pin: '4821' },
      { headers: { 'Idempotency-Key': uniqueIdempotencyKey('j1-p2p') } },
    );
    expect(exec.status).toBe(202);
    const settled = await waitForPaymentSettle(user.client, exec.body.id);
    expect(settled.state).toBe('completed');

    const shifts = await user.client.get('/api/insights/shifts');
    expect(shifts.status).toBe(200);
  });

  it('Journey 2: SME Owner Forced Failure -> Atomic Rollback -> Recovery Payment & Idempotent Replay', async () => {
    const sme = await onboardFreshUser({
      displayName: 'Damilola Ventures',
      pin: '4821',
      linkBanks: ['apex', 'delta', 'savanna'],
    });
    const savannaAccId = `acc_savanna_${sme.userId}`;
    const dashBefore = await sme.client.get<{ total_balance_kobo: number }>('/api/dashboard');
    expect(dashBefore.status).toBe(200);
    const balanceBefore = dashBefore.body.total_balance_kobo;

    await setDemoFailure({ account_id: savannaAccId }, 'bank_down');
    try {
      const failedExec = await sme.client.post<{ id: string }>(
        '/api/splitpay/execute',
        { amount_kobo: 15_000_000, recipient: RECIPIENTS.clean, pin: '4821' },
        { headers: { 'Idempotency-Key': uniqueIdempotencyKey('j2-fail') } },
      );
      expect(failedExec.status).toBe(202);
      const rb = await waitForPaymentSettle(sme.client, failedExec.body.id);
      expect(rb.state).toBe('rolled_back');

      // Rolled back payment conserves total balance and does not consume daily spending limit
      const dashAfterRb = await sme.client.get<{ total_balance_kobo: number }>('/api/dashboard');
      expect(dashAfterRb.body.total_balance_kobo).toBe(balanceBefore);
      const lim = await sme.client.get<{ spent_today_kobo: number }>('/api/security/limits');
      expect(lim.body.spent_today_kobo).toBe(0);
    } finally {
      await setDemoFailure({ account_id: savannaAccId }, 'none');
    }

    // Retry with fresh key succeeds
    const okKey = uniqueIdempotencyKey('j2-ok');
    const okExec = await sme.client.post<{ id: string }>(
      '/api/splitpay/execute',
      { amount_kobo: 15_000_000, recipient: RECIPIENTS.clean, pin: '4821' },
      { headers: { 'Idempotency-Key': okKey } },
    );
    expect(okExec.status).toBe(202);
    const settled = await waitForPaymentSettle(sme.client, okExec.body.id);
    expect(settled.state).toBe('completed');

    const dashAfterOk = await sme.client.get<{ total_balance_kobo: number }>('/api/dashboard');
    expect(dashAfterOk.body.total_balance_kobo).toBe(balanceBefore - settled.amount_kobo);

    // Replay returns identical payment ID without double debit
    const replay = await sme.client.post<{ id: string }>(
      '/api/splitpay/execute',
      { amount_kobo: 15_000_000, recipient: RECIPIENTS.clean, pin: '4821' },
      { headers: { 'Idempotency-Key': okKey } },
    );
    expect(replay.status).toBe(200);
    expect(replay.body.id).toBe(okExec.body.id);
  });

  it('Journey 3: Automated Split-Receive Inflow Routing & Balanced Reconciliation', async () => {
    const merchant = await onboardFreshUser({
      linkBanks: ['apex', 'delta', 'savanna', 'harbor'],
      pin: '4821',
      setPrimaryReceiving: true,
    });
    const accts = await merchant.client.get<{ accounts: Array<{ id: string; bank_code: string }> }>(
      '/api/accounts',
    );
    const idOf = (c: string) => accts.body.accounts.find((a) => a.bank_code === c)!.id;

    // 50% kept in Apex, 30% Delta, 20% Harbor
    expect(
      (
        await merchant.client.put('/api/splitreceive/rules', {
          receiving_account_id: idOf('apex'),
          destinations: [
            { account_id: idOf('delta'), percent: 30 },
            { account_id: idOf('harbor'), percent: 20 },
          ],
          standing_consent: true,
          pin: '4821',
        })
      ).status,
    ).toBe(200);

    // Unverified credit ignored
    const unverified = await merchant.client.post<{
      scan?: { new_runs: string[]; ignored_unverified: number };
    }>('/api/demo/simulate-credit', {
      amount_kobo: 5_000_000,
      sender_name: 'Unverified Payer',
      verified: false,
    });
    expect(unverified.body.scan?.new_runs).toHaveLength(0);

    // Verified credit triggers automatic split run
    const verified = await merchant.client.post<{
      scan?: { new_runs: string[] };
    }>('/api/demo/simulate-credit', {
      amount_kobo: 20_000_000,
      sender_name: 'Verified Distributor',
      verified: true,
    });
    expect(verified.body.scan?.new_runs).toHaveLength(1);

    const rec = await merchant.client.get<{
      credits: Array<{ balanced: boolean; sent_kobo: number; kept_kobo: number }>;
      totals: { credit_kobo: number; sent_kobo: number; held_kobo: number; kept_kobo: number };
    }>('/api/reconciliation');
    expect(rec.body.credits).toHaveLength(1);
    expect(rec.body.credits[0].balanced).toBe(true);
    expect(
      rec.body.totals.sent_kobo + rec.body.totals.held_kobo + rec.body.totals.kept_kobo,
    ).toBe(rec.body.totals.credit_kobo);
  });

  it('Journey 4: Safe Send Scam Shield Alert, Dismiss & Fraud Report Audit', async () => {
    const user = await onboardFreshUser({ linkBanks: ['apex'], pin: '4821' });
    const apexAccId = `acc_apex_${user.userId}`;

    // Simulate unverified deposit into user's account to trigger Scam Shield
    const sim = await user.client.post<{ credit: { id: string } }>('/api/demo/simulate-credit', {
      amount_kobo: 8_000_000,
      sender_name: 'Chuka Ventures',
      verified: false,
      account_id: apexAccId,
    });
    expect(sim.status).toBe(201);

    const shield = await user.client.get<{
      alert: { credit_id: string; pending_kobo: number } | null;
    }>('/api/shield/check?amount_kobo=7500000');
    expect(shield.status).toBe(200);
    expect(shield.body.alert?.credit_id).toBe(sim.body.credit.id);

    // High-risk flagged recipient check
    const risk = await user.client.post<{ tier: string }>('/api/risk/check', {
      amount_kobo: 500_000,
      recipient: RECIPIENTS.flagged,
    });
    expect(risk.body.tier).toBe('high');

    // Dismiss shield & file scam report
    expect(
      (await user.client.post('/api/shield/dismiss', { credit_id: sim.body.credit.id })).status,
    ).toBe(200);
    const shieldAfter = await user.client.get<{ alert: unknown }>(
      '/api/shield/check?amount_kobo=7500000',
    );
    expect(shieldAfter.body.alert).toBeNull();

    const report = await user.client.post<{ status: string }>('/api/reports', {
      recipient: { bank_code: 'savanna', account_number: '9000000099' },
      evidence_ref: 'EVIDENCE-J4-001',
    });
    expect(report.status).toBe(201);
  });

  it('Journey 5: Security Hardening, Daily Limit Governance & Multi-Session Revocation', async () => {
    const user = await onboardFreshUser({ linkBanks: ['apex'], pin: '4821', displayName: 'Yusuf Musa' });

    // Edit display name
    expect((await user.client.put('/api/me/profile', { display_name: 'Yusuf Ibrahim' })).status).toBe(
      200,
    );

    // Lower daily limit, verify block, raise limit, verify success
    expect(
      (await user.client.put('/api/security/limits', { daily_limit_kobo: 1_000_000, pin: '4821' }))
        .status,
    ).toBe(200);
    assertApiErrorShape(
      await user.client.post('/api/splitpay/preview', {
        amount_kobo: 2_000_000,
        recipient: RECIPIENTS.clean,
      }),
      422,
      'daily_limit_exceeded',
    );
    expect(
      (await user.client.put('/api/security/limits', { daily_limit_kobo: 20_000_000, pin: '4821' }))
        .status,
    ).toBe(200);

    // Open a second session and revoke all sessions
    const secondSession = await loginUser(user.phone, '4821');
    const sessions = await user.client.get<{ sessions: Array<{ id: string }> }>('/api/sessions');
    expect(sessions.body.sessions.length).toBeGreaterThanOrEqual(2);

    expect((await user.client.post('/api/sessions/logout-all', {})).status).toBe(200);
    expect((await user.client.get('/api/me')).status).toBe(401);
    expect((await secondSession.get('/api/me')).status).toBe(401);
  });

  it('Journey 6: Consent Revocation, Partial Sync Degradation & Re-Linking', async () => {
    const user = await onboardFreshUser({
      linkBanks: ['apex', 'delta', 'harbor'],
      pin: '4821',
    });
    const links = await user.client.get<{ links: Array<{ id: string; bank_code: string }> }>(
      '/api/banks/linked',
    );
    const harborId = links.body.links.find((l) => l.bank_code === 'harbor')!.id;

    expect((await user.client.del(`/api/banks/${harborId}`)).status).toBe(200);
    await setDemoFailure({ bank_code: 'delta' }, 'bank_down');
    try {
      const partial = await user.client.get<{
        total_balance_kobo: number;
        feed: { unavailable_banks: string[] };
      }>('/api/dashboard');
      expect(partial.status).toBe(200);
      expect(partial.body.total_balance_kobo).toBe(7_000_000); // Only Apex healthy
    } finally {
      await setDemoFailure({ bank_code: 'delta' }, 'none');
    }

    expect(
      (
        await user.client.post('/api/banks/link', {
          bank_code: 'harbor',
          consent: { accepted: true, scopes: ['accounts', 'balances', 'transactions'] },
        })
      ).status,
    ).toBe(201);
    const full = await user.client.get<{ total_balance_kobo: number }>('/api/dashboard');
    expect(full.body.total_balance_kobo).toBe(15_000_000); // 70k + 60k + 20k
  });

  it('Journey 7: Cross-Surface Web & Mobile Session Continuity', async () => {
    // User sets up account on Web
    const webUser = await onboardFreshUser({
      displayName: 'Seyi Ogunleye',
      pin: '4821',
      linkBanks: ['apex', 'delta'],
      setPrimaryReceiving: true,
    });

    // User executes Split-Pay on Web
    const exec = await webUser.client.post<{ id: string }>(
      '/api/splitpay/execute',
      { amount_kobo: 3_000_000, recipient: RECIPIENTS.clean, pin: '4821' },
      { headers: { 'Idempotency-Key': uniqueIdempotencyKey('j7-web') } },
    );
    expect(exec.status).toBe(202);
    await waitForPaymentSettle(webUser.client, exec.body.id);

    // User signs in on Mobile (no Origin header, Bearer token)
    const mobileClient = new ApiClient(BACKEND_URL);
    const mobLogin = await mobileClient.post<{
      user: { display_name: string };
      access_token: string;
      refresh_token: string;
    }>('/api/auth/login', { phone: webUser.phone, pin: '4821' });
    expect(mobLogin.status).toBe(200);
    expect(mobLogin.body.user.display_name).toBe('Seyi Ogunleye');
    mobileClient.setTokens(mobLogin.body.access_token, mobLogin.body.refresh_token);

    // Mobile sees synced balance (130k - 30k = 100k) and recent recipient
    const mobDash = await mobileClient.get<{ total_balance_kobo: number }>('/api/dashboard');
    expect(mobDash.body.total_balance_kobo).toBe(10_000_000);

    const mobRecent = await mobileClient.get<{ recipients: unknown[] }>('/api/recipients/recent');
    expect(mobRecent.body.recipients.length).toBeGreaterThan(0);

    // Mobile refreshes its token independently; Web logout-all invalidates Mobile too
    const mobRefresh = await mobileClient.post<{ access_token: string; refresh_token: string }>(
      '/api/auth/refresh',
      { refresh_token: mobLogin.body.refresh_token },
    );
    expect(mobRefresh.status).toBe(200);
    mobileClient.setTokens(mobRefresh.body.access_token, mobRefresh.body.refresh_token);

    expect((await webUser.client.post('/api/sessions/logout-all', {})).status).toBe(200);
    expect((await mobileClient.get('/api/dashboard')).status).toBe(401);
  });
});
