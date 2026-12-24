import { describe, expect, it } from 'vitest';
import {
  ApiClient,
  uniqueIdempotencyKey,
  uniqueNigerianPhone,
  waitForPaymentSettle,
} from '../../src/helpers/api-client';
import {
  BACKEND_URL,
  DEV_OTP,
  RECIPIENTS,
  onboardFreshUser,
  setDemoFailure,
} from '../../src/helpers/fixtures';
import { assertApiErrorShape } from '../../src/helpers/assertions';

describe('Tier 2 API — Boundary, Corner Cases & Error Handling', () => {
  it('enforces onboarding sequence, invalid phone/OTP/BVN/PIN, unknown JSON fields, and 403 incomplete onboarding', async () => {
    const client = new ApiClient(BACKEND_URL);

    // Invalid phone
    const badPhone = await client.post('/api/auth/otp', { phone: '12345' });
    assertApiErrorShape(badPhone, 400, 'invalid_phone');

    // Unknown JSON field rejected
    const unknownField = await client.post('/api/auth/otp', {
      phone: uniqueNigerianPhone(),
      extra_field: true,
    });
    assertApiErrorShape(unknownField, 400, 'invalid_json');

    // Request OTP then submit wrong OTP
    const phone = uniqueNigerianPhone();
    expect((await client.post('/api/auth/otp', { phone })).status).toBe(200);

    const wrongOtp = await client.post('/api/auth/verify-otp', { phone, code: '000000' });
    assertApiErrorShape(wrongOtp, 400, 'invalid_otp');

    // 4 more wrong attempts hit too_many_attempts (5 max)
    for (let i = 0; i < 3; i++) {
      await client.post('/api/auth/verify-otp', { phone, code: '000000' });
    }
    const fifthAttempt = await client.post(
      '/api/auth/verify-otp',
      { phone, code: '000000' },
      { retryOnRateLimit: false },
    );
    assertApiErrorShape(fifthAttempt, 429, 'too_many_attempts');

    // Resend limit: 3 sends per 10-minute window (we already sent 1 above)
    expect((await client.post('/api/auth/otp', { phone })).status).toBe(200);
    expect((await client.post('/api/auth/otp', { phone })).status).toBe(200);
    const fourthSend = await client.post(
      '/api/auth/otp',
      { phone },
      { retryOnRateLimit: false },
    );
    assertApiErrorShape(fourthSend, 429, 'rate_limited');

    // Fresh phone: verify OTP, test 403 onboarding_required & BVN/PIN rules
    const freshPhone = uniqueNigerianPhone();
    expect((await client.post('/api/auth/otp', { phone: freshPhone })).status).toBe(200);
    const ver = await client.post<{ access_token: string; refresh_token: string }>(
      '/api/auth/verify-otp',
      { phone: freshPhone, code: DEV_OTP },
    );
    expect(ver.status).toBe(200);
    client.setTokens(ver.body.access_token, ver.body.refresh_token);

    // Money endpoint before BVN returns 403 onboarding_required with next_step=bvn
    const beforeBvn = await client.get<{ error: { code: string; details?: { next_step?: string } } }>(
      '/api/accounts',
    );
    assertApiErrorShape(beforeBvn, 403, 'onboarding_required');
    expect(beforeBvn.body.error.details?.next_step).toBe('bvn');

    // Setting PIN before BVN -> 409 bvn_required
    const pinBeforeBvn = await client.post('/api/auth/pin', { pin: '4821' });
    assertApiErrorShape(pinBeforeBvn, 409, 'bvn_required');

    // Invalid BVN -> 400 invalid_bvn
    const badBvn = await client.post('/api/auth/bvn', { bvn: '12345' });
    assertApiErrorShape(badBvn, 400, 'invalid_bvn');

    // Valid BVN, then money endpoint returns next_step=pin
    expect((await client.post('/api/auth/bvn', { bvn: '22334455667' })).status).toBe(200);
    const beforePin = await client.get<{ error: { details?: { next_step?: string } } }>(
      '/api/accounts',
    );
    assertApiErrorShape(beforePin, 403, 'onboarding_required');
    expect(beforePin.body.error.details?.next_step).toBe('pin');

    // Invalid PIN formats
    assertApiErrorShape(await client.post('/api/auth/pin', { pin: '12' }), 400, 'invalid_pin');
    assertApiErrorShape(await client.post('/api/auth/pin', { pin: '1234567' }), 400, 'invalid_pin');

    // Valid PIN, then duplicate PIN attempt -> 409 pin_already_set
    expect((await client.post('/api/auth/pin', { pin: '4821' })).status).toBe(200);
    assertApiErrorShape(await client.post('/api/auth/pin', { pin: '4821' }), 409, 'pin_already_set');
  });

  it('locks out login after 5 wrong PIN attempts (423 locked with locked_until)', async () => {
    const user = await onboardFreshUser({ pin: '4821' });
    const loginClient = new ApiClient(BACKEND_URL);

    for (let i = 0; i < 4; i++) {
      const bad = await loginClient.post('/api/auth/login', { phone: user.phone, pin: '0000' });
      assertApiErrorShape(bad, 401, 'invalid_credentials');
    }

    const locked = await loginClient.post<{
      error: { code: string; details?: { locked_until?: string } };
    }>('/api/auth/login', { phone: user.phone, pin: '0000' });
    assertApiErrorShape(locked, 423, 'locked');
    expect(locked.body.error.details?.locked_until).toBeTruthy();

    // Even correct PIN is rejected while locked
    const stillLocked = await loginClient.post('/api/auth/login', {
      phone: user.phone,
      pin: '4821',
    });
    assertApiErrorShape(stillLocked, 423, 'locked');
  });

  it('enforces Split-Pay boundaries: zero amount, self-send, insufficient funds, >daily limit, >max legs, idempotency conflict/replay', async () => {
    const user = await onboardFreshUser({
      linkBanks: ['apex', 'delta', 'savanna'],
      pin: '4821',
      setPrimaryReceiving: true,
    });
    const { client } = user;

    // Zero amount
    assertApiErrorShape(
      await client.post('/api/splitpay/preview', { amount_kobo: 0, recipient: RECIPIENTS.clean }),
      400,
      'invalid_amount',
    );

    // Self-send via apapo_phone
    assertApiErrorShape(
      await client.post('/api/splitpay/preview', {
        amount_kobo: 100_000,
        recipient: { apapo_phone: user.phone },
      }),
      400,
      'self_send',
    );

    // Too many legs (₦150,000 requires 3 legs, max_legs=1 rejects)
    assertApiErrorShape(
      await client.post('/api/splitpay/preview', {
        amount_kobo: 15_000_000,
        recipient: RECIPIENTS.clean,
        max_legs: 1,
      }),
      422,
      'too_many_legs',
    );

    // Insufficient funds (₦300,000 > ₦175,000 linked balance across 3 banks)
    const insRes = await client.post<{
      error: { code: string; details?: { spendable_kobo?: number; shortfall_kobo?: number } };
    }>('/api/splitpay/preview', {
      amount_kobo: 30_000_000,
      recipient: RECIPIENTS.clean,
    });
    assertApiErrorShape(insRes, 422, 'insufficient_funds');
    expect(insRes.body.error.details?.shortfall_kobo).toBeGreaterThan(0);

    // Daily limit exceeded (default ₦500,000; lower to ₦50,000 and test ₦100,000)
    expect(
      (
        await client.put('/api/security/limits', {
          daily_limit_kobo: 5_000_000,
          pin: '4821',
        })
      ).status,
    ).toBe(200);
    assertApiErrorShape(
      await client.post('/api/splitpay/preview', {
        amount_kobo: 10_000_000,
        recipient: RECIPIENTS.clean,
      }),
      422,
      'daily_limit_exceeded',
    );
    expect(
      (
        await client.put('/api/security/limits', {
          daily_limit_kobo: 50_000_000,
          pin: '4821',
        })
      ).status,
    ).toBe(200);

    // Missing / short Idempotency-Key
    assertApiErrorShape(
      await client.post(
        '/api/splitpay/execute',
        { amount_kobo: 500_000, recipient: RECIPIENTS.clean, pin: '4821' },
        { headers: { 'Idempotency-Key': 'short' } },
      ),
      400,
      'missing_idempotency_key',
    );

    // Idempotent replay vs conflict
    const key = uniqueIdempotencyKey('t2-idem');
    const first = await client.post<{ id: string }>(
      '/api/splitpay/execute',
      { amount_kobo: 500_000, recipient: RECIPIENTS.clean, pin: '4821' },
      { headers: { 'Idempotency-Key': key } },
    );
    expect(first.status).toBe(202);
    await waitForPaymentSettle(client, first.body.id);

    const replay = await client.post<{ id: string }>(
      '/api/splitpay/execute',
      { amount_kobo: 500_000, recipient: RECIPIENTS.clean, pin: '4821' },
      { headers: { 'Idempotency-Key': key } },
    );
    expect(replay.status).toBe(200);
    expect(replay.body.id).toBe(first.body.id);

    const conflict = await client.post(
      '/api/splitpay/execute',
      { amount_kobo: 600_000, recipient: RECIPIENTS.clean, pin: '4821' },
      { headers: { 'Idempotency-Key': key } },
    );
    assertApiErrorShape(conflict, 409, 'idempotency_conflict');
  });

  it('handles Split-Pay forced failure -> rolled_back AND reversal_down -> needs_attention', async () => {
    const user = await onboardFreshUser({
      linkBanks: ['apex', 'delta', 'savanna'],
      pin: '4821',
    });
    const { client } = user;
    const savannaAccId = `acc_savanna_${user.userId}`;
    const dashBefore = await client.get<{ total_balance_kobo: number }>('/api/dashboard');
    expect(dashBefore.status).toBe(200);
    const balanceBefore = dashBefore.body.total_balance_kobo;

    // 1. Forced leg failure -> rolled_back (balance fully conserved)
    await setDemoFailure({ account_id: savannaAccId }, 'bank_down');
    try {
      const ex = await client.post<{ id: string }>(
        '/api/splitpay/execute',
        { amount_kobo: 15_000_000, recipient: RECIPIENTS.clean, pin: '4821' },
        { headers: { 'Idempotency-Key': uniqueIdempotencyKey('t2-rb') } },
      );
      expect(ex.status).toBe(202);
      const settled = await waitForPaymentSettle(client, ex.body.id);
      expect(settled.state).toBe('rolled_back');
      expect(settled.legs.some((l) => l.state === 'reversed')).toBe(true);

      const dashAfterRb = await client.get<{ total_balance_kobo: number }>('/api/dashboard');
      expect(dashAfterRb.status).toBe(200);
      expect(dashAfterRb.body.total_balance_kobo).toBe(balanceBefore);
    } finally {
      await setDemoFailure({ account_id: savannaAccId }, 'none');
    }

    // 2. Forced reversal failure on delta while savanna leg fails -> needs_attention
    await setDemoFailure({ bank_code: 'delta' }, 'reversal_down');
    await setDemoFailure({ account_id: savannaAccId }, 'bank_down');
    try {
      const ex = await client.post<{ id: string }>(
        '/api/splitpay/execute',
        { amount_kobo: 15_000_000, recipient: RECIPIENTS.clean, pin: '4821' },
        { headers: { 'Idempotency-Key': uniqueIdempotencyKey('t2-na') } },
      );
      expect(ex.status).toBe(202);
      const settled = await waitForPaymentSettle(client, ex.body.id);
      expect(settled.state).toBe('needs_attention');
      expect(settled.legs.some((l) => l.state === 'collected' && l.error?.includes('reversal failed'))).toBe(
        true,
      );
    } finally {
      await setDemoFailure({ account_id: savannaAccId }, 'none');
      await setDemoFailure({ bank_code: 'delta' }, 'none');
    }
  });

  it('enforces Bank Link errors (400/409/422/502), Split-Receive invalid rules, unverified credit ignore, and Security limit bounds', async () => {
    const user = await onboardFreshUser({ linkBanks: ['apex', 'delta'], pin: '4821' });
    const { client } = user;

    const accts = await client.get<{ accounts: Array<{ id: string; bank_code: string }> }>('/api/accounts');
    const apexId = accts.body.accounts.find((a) => a.bank_code === 'apex')!.id;
    const deltaId = accts.body.accounts.find((a) => a.bank_code === 'delta')!.id;

    // Bank link errors
    assertApiErrorShape(
      await client.post('/api/banks/link', {
        bank_code: 'savanna',
        consent: { accepted: false, scopes: ['accounts'] },
      }),
      400,
      'consent_required',
    );
    assertApiErrorShape(
      await client.post('/api/banks/link', {
        bank_code: 'savanna',
        consent: { accepted: true, scopes: ['balances'] },
      }),
      400,
      'invalid_consent',
    );
    assertApiErrorShape(
      await client.post('/api/banks/link', {
        bank_code: 'apex',
        consent: { accepted: true, scopes: ['accounts'] },
      }),
      409,
      'already_linked',
    );
    assertApiErrorShape(
      await client.post('/api/banks/link', {
        bank_code: 'lagoon',
        consent: { accepted: true, scopes: ['accounts'] },
      }),
      422,
      'bank_not_supported',
    );

    await setDemoFailure({ bank_code: 'savanna' }, 'bank_down');
    try {
      assertApiErrorShape(
        await client.post('/api/banks/link', {
          bank_code: 'savanna',
          consent: { accepted: true, scopes: ['accounts'] },
        }),
        502,
        'bank_unavailable',
      );
    } finally {
      await setDemoFailure({ bank_code: 'savanna' }, 'none');
    }

    // Split-Receive scan before rules -> 409 no_active_rules
    assertApiErrorShape(await client.post('/api/splitreceive/scan', {}), 409, 'no_active_rules');

    // Split-Receive rules validation
    assertApiErrorShape(
      await client.put('/api/splitreceive/rules', {
        receiving_account_id: apexId,
        destinations: [{ account_id: deltaId, percent: 50 }],
        standing_consent: false,
        pin: '4821',
      }),
      400,
      'consent_required',
    );
    assertApiErrorShape(
      await client.put('/api/splitreceive/rules', {
        receiving_account_id: apexId,
        destinations: [{ account_id: deltaId, percent: 50 }],
        standing_consent: true,
        pin: '0000',
      }),
      401,
      'invalid_pin',
    );
    assertApiErrorShape(
      await client.put('/api/splitreceive/rules', {
        receiving_account_id: apexId,
        destinations: [
          { account_id: deltaId, percent: 60 },
          {
            beneficiary: {
              bank_code: 'savanna',
              account_number: '1000000003',
              account_name: 'Fatima Bello',
            },
            percent: 50,
          },
        ],
        standing_consent: true,
        pin: '4821',
      }),
      400,
      'invalid_rules',
    );

    // Valid rule, then simulate unverified credit -> ignored_unverified >= 1 and 0 new runs
    expect(
      (
        await client.put('/api/splitreceive/rules', {
          receiving_account_id: apexId,
          destinations: [{ account_id: deltaId, percent: 40 }],
          standing_consent: true,
          pin: '4821',
        })
      ).status,
    ).toBe(200);

    const simUnverified = await client.post<{
      scan?: { new_runs: string[]; ignored_unverified: number };
    }>('/api/demo/simulate-credit', {
      amount_kobo: 5_000_000,
      sender_name: 'Suspicious Sender',
      verified: false,
    });
    expect(simUnverified.status).toBe(201);
    expect(simUnverified.body.scan?.new_runs).toHaveLength(0);
    expect(simUnverified.body.scan?.ignored_unverified).toBeGreaterThanOrEqual(1);

    // Split-Receive failed leg -> clear bank_down -> POST /api/splitreceive/runs/{id}/retry succeeds -> repeat returns 409 nothing_to_retry
    await setDemoFailure({ bank_code: 'delta' }, 'bank_down');
    let failedRunId = '';
    try {
      const simFailed = await client.post<{
        scan?: { new_runs: string[] };
      }>('/api/demo/simulate-credit', {
        amount_kobo: 5_000_000,
        sender_name: 'Retryable Credit Ltd',
        verified: true,
      });
      expect(simFailed.status).toBe(201);
      expect(simFailed.body.scan?.new_runs).toHaveLength(1);
      failedRunId = simFailed.body.scan!.new_runs[0];

      const runBeforeRetry = await client.get<{ id: string; state: string }>(
        `/api/splitreceive/runs/${failedRunId}`,
      );
      expect(runBeforeRetry.status).toBe(200);
      expect(runBeforeRetry.body.state).toBe('needs_attention');
    } finally {
      await setDemoFailure({ bank_code: 'delta' }, 'none');
    }

    const retryOk = await client.post<{ id: string; state: string }>(
      `/api/splitreceive/runs/${failedRunId}/retry`,
      {},
    );
    expect(retryOk.status).toBe(200);
    expect(retryOk.body.id).toBe(failedRunId);
    expect(retryOk.body.state).toBe('settled');

    const retryNothing = await client.post(`/api/splitreceive/runs/${failedRunId}/retry`, {});
    assertApiErrorShape(retryNothing, 409, 'nothing_to_retry');

    // Security limits & profile validation
    assertApiErrorShape(
      await client.put('/api/security/limits', { daily_limit_kobo: 5_000_000, pin: '0000' }),
      401,
      'invalid_pin',
    );
    assertApiErrorShape(
      await client.put('/api/security/limits', { daily_limit_kobo: 10_000, pin: '4821' }),
      400,
      'invalid_limit',
    );
    assertApiErrorShape(
      await client.put('/api/security/limits', { daily_limit_kobo: 2_000_000_000, pin: '4821' }),
      400,
      'invalid_limit',
    );
    assertApiErrorShape(
      await client.put('/api/me/profile', { display_name: '   ' }),
      400,
      'invalid_display_name',
    );
  });
});
