import { describe, expect, it } from 'vitest';
import { onboardFreshUser } from '../../src/helpers/fixtures';
import { assertIntegerKobo, assertRfc3339 } from '../../src/helpers/assertions';

describe('Tier 1 API — Split-Receive Rules, Scan, Reconciliation & Security Privacy', () => {
  it('configures Split-Receive rules, simulates incoming credit, scans, reconciles integer totals, and disables rules', async () => {
    const user = await onboardFreshUser({
      linkBanks: ['apex', 'delta', 'harbor'],
      pin: '4821',
      setPrimaryReceiving: true,
    });
    const { client } = user;

    const acctsRes = await client.get<{
      accounts: Array<{ id: string; bank_code: string }>;
    }>('/api/accounts');
    expect(acctsRes.status).toBe(200);
    const idOf = (code: string) => acctsRes.body.accounts.find((a) => a.bank_code === code)!.id;

    // Initial rules are null
    const initialRules = await client.get<{ rules: unknown }>('/api/splitreceive/rules');
    expect(initialRules.status).toBe(200);
    expect(initialRules.body.rules).toBeNull();

    // Set 30% Delta + 20% Harbor (50% retained in Apex)
    const setRes = await client.put<{
      rules: {
        receiving_account_id: string;
        active: boolean;
        destinations: Array<{ account_id?: string; percent?: number }>;
      };
    }>('/api/splitreceive/rules', {
      receiving_account_id: idOf('apex'),
      destinations: [
        { account_id: idOf('delta'), percent: 30 },
        { account_id: idOf('harbor'), percent: 20 },
      ],
      standing_consent: true,
      pin: '4821',
    });
    expect(setRes.status).toBe(200);
    expect(setRes.body.rules.active).toBe(true);
    expect(setRes.body.rules.destinations).toHaveLength(2);

    // Simulate verified incoming ₦100,000 credit (auto-scans)
    const simRes = await client.post<{
      credit: { id: string; amount_kobo: number; verified: boolean };
      scan?: { new_runs: string[]; ignored_unverified: number };
    }>('/api/demo/simulate-credit', {
      amount_kobo: 10_000_000,
      sender_name: 'Lagos Wholesale Ltd',
      verified: true,
    });
    expect(simRes.status).toBe(201);
    expect(simRes.body.credit.amount_kobo).toBe(10_000_000);
    expect(simRes.body.scan?.new_runs.length).toBe(1);

    const runId = simRes.body.scan!.new_runs[0];

    // Manual scan is idempotent (no duplicate run)
    const scanAgain = await client.post<{ new_runs: string[] }>('/api/splitreceive/scan', {});
    expect(scanAgain.status).toBe(200);
    expect(scanAgain.body.new_runs).toHaveLength(0);

    // Inspect runs & single run detail
    const runsRes = await client.get<{
      runs: Array<{ id: string; state: string; amount_kobo: number; legs: unknown[] }>;
    }>('/api/splitreceive/runs?limit=10');
    expect(runsRes.status).toBe(200);
    expect(runsRes.body.runs[0].id).toBe(runId);
    expect(runsRes.body.runs[0].state).toBe('settled');

    const singleRun = await client.get<{ id: string; state: string }>(
      `/api/splitreceive/runs/${runId}`,
    );
    expect(singleRun.status).toBe(200);
    expect(singleRun.body.id).toBe(runId);

    // Reconciliation ledger balances to the kobo
    const recRes = await client.get<{
      credits: Array<{
        run_id: string;
        amount_kobo: number;
        sent_kobo: number;
        held_kobo: number;
        kept_kobo: number;
        balanced: boolean;
      }>;
      totals: {
        credits: number;
        credit_kobo: number;
        sent_kobo: number;
        held_kobo: number;
        kept_kobo: number;
        fees_kobo: number;
      };
    }>('/api/reconciliation');
    expect(recRes.status).toBe(200);
    expect(recRes.body.credits).toHaveLength(1);
    expect(recRes.body.credits[0].balanced).toBe(true);
    expect(recRes.body.credits[0].sent_kobo).toBe(5_000_000);
    expect(recRes.body.credits[0].kept_kobo).toBe(5_000_000);
    assertIntegerKobo(recRes.body.totals.credit_kobo);
    expect(
      recRes.body.totals.sent_kobo + recRes.body.totals.held_kobo + recRes.body.totals.kept_kobo,
    ).toBe(recRes.body.totals.credit_kobo);

    // Disable rules
    const delRes = await client.del<{ status: string }>('/api/splitreceive/rules');
    expect(delRes.status).toBe(200);
    expect(delRes.body.status).toBe('disabled');
  });

  it('manages daily limits, active sessions, scrubbed audit trail, and logout-all', async () => {
    const user = await onboardFreshUser({ linkBanks: ['apex'], pin: '4821' });
    const { client } = user;

    // Limits
    const limGet = await client.get<{
      daily_limit_kobo: number;
      spent_today_kobo: number;
      remaining_kobo: number;
      min_kobo: number;
      max_kobo: number;
    }>('/api/security/limits');
    expect(limGet.status).toBe(200);
    expect(limGet.body.remaining_kobo).toBe(limGet.body.daily_limit_kobo);

    const limPut = await client.put<{ daily_limit_kobo: number }>('/api/security/limits', {
      daily_limit_kobo: 25_000_000,
      pin: '4821',
    });
    expect(limPut.status).toBe(200);
    expect(limPut.body.daily_limit_kobo).toBe(25_000_000);

    // Sessions
    const sessRes = await client.get<{
      sessions: Array<{ id: string; current: boolean; expires_at: string }>;
    }>('/api/sessions');
    expect(sessRes.status).toBe(200);
    expect(sessRes.body.sessions.some((s) => s.current)).toBe(true);
    assertRfc3339(sessRes.body.sessions[0].expires_at);

    // Audit trail records limit change and scrubs secrets
    const auditRes = await client.get<{
      entries: Array<{ id: number; event: string; detail: Record<string, unknown>; at: string }>;
    }>('/api/audit?limit=20');
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.entries.length).toBeGreaterThan(0);
    expect(auditRes.body.entries.some((e) => e.event === 'security.limit_changed')).toBe(true);
    for (const entry of auditRes.body.entries) {
      expect(entry.detail?.pin).toBeUndefined();
      expect(entry.detail?.otp).toBeUndefined();
      expect(entry.detail?.token).toBeUndefined();
    }

    // Logout everywhere invalidates current access token
    const logoutAll = await client.post<{ status: string }>('/api/sessions/logout-all', {});
    expect(logoutAll.status).toBe(200);
    expect(logoutAll.body.status).toBe('ok');

    const afterLogoutAll = await client.get('/api/security/limits');
    expect(afterLogoutAll.status).toBe(401);
  });
});
