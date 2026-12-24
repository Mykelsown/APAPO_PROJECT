import { describe, expect, it } from 'vitest';
import { ApiClient, uniqueNigerianPhone } from '../../src/helpers/api-client';
import { BACKEND_URL, DEMO_USER_2, DEV_OTP, onboardFreshUser } from '../../src/helpers/fixtures';
import { assertApiErrorShape, assertRfc3339, assertSecurityHeaders } from '../../src/helpers/assertions';

describe('Tier 1 API — Auth, Onboarding, Identity & Session Lifecycle', () => {
  it('GET /healthz returns ok with required security headers', async () => {
    const client = new ApiClient(BACKEND_URL);
    const res = await client.get<{ status: string }>('/healthz');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    assertSecurityHeaders(res);
  });

  it('onboards a fresh Nigerian user via OTP -> BVN -> PIN + display_name and verifies /api/me', async () => {
    const phone = uniqueNigerianPhone();
    const client = new ApiClient(BACKEND_URL);

    const otpRes = await client.post<{ status: string; expires_in_seconds: number }>('/api/auth/otp', {
      phone,
    });
    expect(otpRes.status).toBe(200);
    expect(otpRes.body.status).toBe('sent');
    expect(otpRes.body.expires_in_seconds).toBeGreaterThan(0);

    const verifyRes = await client.post<{
      user: { id: string; phone: string; bvn_verified: boolean; pin_set: boolean };
      access_token: string;
      refresh_token: string;
      access_expires_at: string;
      refresh_expires_at: string;
    }>('/api/auth/verify-otp', { phone, code: DEV_OTP });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.access_token).toBeTruthy();
    expect(verifyRes.body.refresh_token).toBeTruthy();
    expect(verifyRes.body.user.phone).toBe(phone);
    expect(verifyRes.body.user.bvn_verified).toBe(false);
    expect(verifyRes.body.user.pin_set).toBe(false);
    assertRfc3339(verifyRes.body.access_expires_at);
    assertRfc3339(verifyRes.body.refresh_expires_at);

    client.setTokens(verifyRes.body.access_token, verifyRes.body.refresh_token);

    const bvnRes = await client.post<{ user: { bvn_verified: boolean } }>('/api/auth/bvn', {
      bvn: '22446688001',
    });
    expect(bvnRes.status).toBe(200);
    expect(bvnRes.body.user.bvn_verified).toBe(true);

    const pinRes = await client.post<{
      user: { bvn_verified: boolean; pin_set: boolean; display_name: string };
    }>('/api/auth/pin', {
      pin: '4821',
      display_name: 'Chidi Eze',
    });
    expect(pinRes.status).toBe(200);
    expect(pinRes.body.user.bvn_verified).toBe(true);
    expect(pinRes.body.user.pin_set).toBe(true);
    expect(pinRes.body.user.display_name).toBe('Chidi Eze');

    const meRes = await client.get<{
      user: { id: string; display_name: string };
      onboarding: { bvn_verified: boolean; pin_set: boolean; complete: boolean };
      display_name: string;
      receiving_account: unknown;
    }>('/api/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.onboarding).toEqual({
      bvn_verified: true,
      pin_set: true,
      complete: true,
    });
    expect(meRes.body.display_name).toBe('Chidi Eze');
  });

  it('supports returning user login (local phone format), profile update, P2P lookup, token refresh rotation, and logout', async () => {
    const user = await onboardFreshUser({ displayName: 'Ngozi Nwosu', pin: '5190' });

    // Login using local 080... format derived from +23480...
    const localPhone = '0' + user.phone.slice(4);
    const loginClient = new ApiClient(BACKEND_URL);
    const loginRes = await loginClient.post<{
      user: { id: string; phone: string; display_name: string };
      access_token: string;
      refresh_token: string;
    }>('/api/auth/login', { phone: localPhone, pin: '5190' });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.id).toBe(user.userId);
    expect(loginRes.body.access_token).toBeTruthy();

    loginClient.setTokens(loginRes.body.access_token, loginRes.body.refresh_token);

    // Update profile display name
    const profileRes = await loginClient.put<{ user: { display_name: string } }>('/api/me/profile', {
      display_name: 'Ngozi Okafor',
    });
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.user.display_name).toBe('Ngozi Okafor');

    // Lookup seeded Apapo P2P user (masked display name)
    const lookupRes = await loginClient.get<{
      user: { display_name: string; recipient_type: string };
    }>(`/api/users/lookup?phone=${encodeURIComponent(DEMO_USER_2.localPhone)}`);
    expect(lookupRes.status).toBe(200);
    expect(lookupRes.body.user.recipient_type).toBe('apapo');
    expect(lookupRes.body.user.display_name).toBe('Bola A.');

    // Refresh token rotates both access and refresh tokens and invalidates the old refresh token
    const oldRefresh = loginRes.body.refresh_token;
    const refreshRes = await loginClient.post<{
      access_token: string;
      refresh_token: string;
    }>('/api/auth/refresh', { refresh_token: oldRefresh });
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.access_token).not.toBe(loginRes.body.access_token);
    expect(refreshRes.body.refresh_token).not.toBe(oldRefresh);

    const replayRefresh = await loginClient.post('/api/auth/refresh', { refresh_token: oldRefresh });
    assertApiErrorShape(replayRefresh, 401, 'invalid_token');

    // Logout revokes current session
    loginClient.setTokens(refreshRes.body.access_token, refreshRes.body.refresh_token);
    const logoutRes = await loginClient.post<{ status: string }>('/api/auth/logout', {});
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.status).toBe('ok');

    const meAfterLogout = await loginClient.get('/api/me');
    assertApiErrorShape(meAfterLogout, 401, 'invalid_token');
  });
});
