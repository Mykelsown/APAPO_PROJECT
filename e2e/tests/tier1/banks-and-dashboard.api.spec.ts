import { describe, expect, it } from 'vitest';
import {
  DEMO_USER_1,
  SUPPORTED_BANK_CODES,
  UNSUPPORTED_BANK_CODES,
  loginUser,
  onboardFreshUser,
} from '../../src/helpers/fixtures';
import {
  assertIntegerKobo,
  assertMaskedAccountNumber,
  assertRfc3339,
} from '../../src/helpers/assertions';

describe('Tier 1 API — Linked Banks, Accounts, Dashboard, Categories & Insights', () => {
  it('returns supported bank catalog (4 supported + 3 coming soon) and 90-day consent metadata', async () => {
    const client = await loginUser(DEMO_USER_1.phone, DEMO_USER_1.pin);
    const res = await client.get<{
      banks: Array<{ code: string; name: string; supported: boolean }>;
      consent: { scopes: Array<{ id: string; label: string }>; duration_days: number; required: string[] };
    }>('/api/banks/supported');

    expect(res.status).toBe(200);
    expect(res.body.consent.duration_days).toBe(90);
    expect(res.body.consent.required).toContain('accounts');

    const supported = res.body.banks.filter((b) => b.supported).map((b) => b.code);
    const comingSoon = res.body.banks.filter((b) => !b.supported).map((b) => b.code);
    for (const code of SUPPORTED_BANK_CODES) {
      expect(supported).toContain(code);
    }
    for (const code of UNSUPPORTED_BANK_CODES) {
      expect(comingSoon).toContain(code);
    }
  });

  it('links banks with consent, lists accounts with masked numbers, sets receiving account, and revokes a bank link', async () => {
    const user = await onboardFreshUser();
    const { client } = user;

    // Link apex & delta
    const linkApex = await client.post<{
      link: { id: string; bank_code: string; scopes: string[]; consent_at: string; consent_expires_at: string };
      accounts: Array<{ id: string; bank_code: string; account_number: string; balance_kobo: number }>;
    }>('/api/banks/link', {
      bank_code: 'apex',
      consent: { accepted: true, scopes: ['accounts', 'balances', 'transactions'] },
    });
    expect(linkApex.status).toBe(201);
    expect(linkApex.body.link.bank_code).toBe('apex');
    assertRfc3339(linkApex.body.link.consent_at);
    assertRfc3339(linkApex.body.link.consent_expires_at);
    expect(linkApex.body.accounts.length).toBeGreaterThan(0);
    assertMaskedAccountNumber(linkApex.body.accounts[0].account_number);
    assertIntegerKobo(linkApex.body.accounts[0].balance_kobo);

    const linkDelta = await client.post<{
      link: { id: string; bank_code: string };
      accounts: Array<{ id: string }>;
    }>('/api/banks/link', {
      bank_code: 'delta',
      consent: { accepted: true, scopes: ['accounts', 'balances', 'transactions'] },
    });
    expect(linkDelta.status).toBe(201);

    // Set primary receiving account
    const recRes = await client.put<{ receiving_account: { id: string } }>(
      '/api/me/receiving-account',
      { account_id: linkApex.body.accounts[0].id },
    );
    expect(recRes.status).toBe(200);
    expect(recRes.body.receiving_account.id).toBe(linkApex.body.accounts[0].id);

    // List linked & accounts
    const linkedRes = await client.get<{ links: Array<{ id: string; bank_code: string }> }>(
      '/api/banks/linked',
    );
    expect(linkedRes.status).toBe(200);
    expect(linkedRes.body.links.map((l) => l.bank_code).sort()).toEqual(['apex', 'delta']);

    const acctsRes = await client.get<{
      accounts: Array<{ id: string; account_number: string; balance_kobo: number }>;
      unavailable: unknown[];
    }>('/api/accounts');
    expect(acctsRes.status).toBe(200);
    expect(acctsRes.body.accounts).toHaveLength(2);
    expect(acctsRes.body.unavailable).toEqual([]);

    // Revoke delta link
    const revokeRes = await client.del<{ status: string }>(`/api/banks/${linkDelta.body.link.id}`);
    expect(revokeRes.status).toBe(200);
    expect(revokeRes.body.status).toBe('revoked');

    const acctsAfter = await client.get<{ accounts: Array<{ bank_code: string }> }>('/api/accounts');
    expect(acctsAfter.body.accounts.map((a) => a.bank_code)).toEqual(['apex']);
  });

  it('aggregates dashboard balances & feed, supports filtering/pagination, category overrides, and spending shifts', async () => {
    const client = await loginUser(DEMO_USER_1.phone, DEMO_USER_1.pin);

    const dashRes = await client.get<{
      total_balance_kobo: number;
      banks: Array<{
        link_id: string;
        bank_code: string;
        bank_name: string;
        unavailable: boolean;
        balance_kobo?: number;
        accounts: Array<{ id: string; balance_kobo: number }>;
      }>;
      feed: {
        items: Array<{
          id: string;
          bank_code: string;
          direction: string;
          amount_kobo: number;
          counterparty: string;
          category: string;
          verification: string;
          posted_at: string;
        }>;
        next_cursor: string;
        unavailable_banks: string[];
      };
    }>('/api/dashboard?limit=10');

    expect(dashRes.status).toBe(200);
    assertIntegerKobo(dashRes.body.total_balance_kobo);
    expect(dashRes.body.banks.length).toBeGreaterThanOrEqual(4);
    const activeSum = dashRes.body.banks
      .filter((b) => !b.unavailable)
      .reduce((acc, b) => acc + (b.balance_kobo ?? 0), 0);
    expect(dashRes.body.total_balance_kobo).toBe(activeSum);
    expect(dashRes.body.feed.items.length).toBe(10);
    expect(dashRes.body.feed.next_cursor).toBeTruthy();

    // Cursor pagination returns distinct next page
    const page2Res = await client.get<{
      feed: { items: Array<{ id: string }> };
    }>(`/api/dashboard?limit=10&cursor=${encodeURIComponent(dashRes.body.feed.next_cursor)}`);
    expect(page2Res.status).toBe(200);
    expect(page2Res.body.feed.items.length).toBeGreaterThan(0);
    const page1Ids = new Set(dashRes.body.feed.items.map((i) => i.id));
    for (const item of page2Res.body.feed.items) {
      expect(page1Ids.has(item.id)).toBe(false);
    }

    // Filtered dashboard query
    const debitApex = await client.get<{
      feed: { items: Array<{ bank_code: string; direction: string }> };
    }>('/api/dashboard?bank=apex&direction=debit');
    expect(debitApex.status).toBe(200);
    expect(debitApex.body.feed.items.length).toBeGreaterThan(0);
    expect(debitApex.body.feed.items.every((i) => i.bank_code === 'apex' && i.direction === 'debit')).toBe(
      true,
    );

    // Category override reflects in dashboard feed
    const overrideRes = await client.put<{ status: string }>('/api/categories/override', {
      merchant: 'Bolt',
      category: 'bills',
    });
    expect(overrideRes.status).toBe(200);
    expect(overrideRes.body.status).toBe('ok');

    const afterOverride = await client.get<{
      feed: { items: Array<{ counterparty: string; category: string }> };
    }>('/api/dashboard?q=Bolt&limit=5');
    expect(afterOverride.status).toBe(200);
    expect(afterOverride.body.feed.items.length).toBeGreaterThan(0);
    expect(afterOverride.body.feed.items.every((i) => i.category === 'bills')).toBe(true);

    // Restore Bolt category so subsequent insights tests remain consistent
    await client.put('/api/categories/override', {
      merchant: 'Bolt',
      category: 'transport',
    });

    // Insights shifts
    const shiftsRes = await client.get<{
      shifts: Array<{ category: string; direction: string; change_pct: number; summary: string }>;
      partial: boolean;
      current_window: { from: string; to: string };
      previous_window: { from: string; to: string };
    }>('/api/insights/shifts');
    expect(shiftsRes.status).toBe(200);
    expect(Array.isArray(shiftsRes.body.shifts)).toBe(true);
    expect(shiftsRes.body.partial).toBe(false);
    assertRfc3339(shiftsRes.body.current_window.from);
    assertRfc3339(shiftsRes.body.previous_window.to);
  });
});
