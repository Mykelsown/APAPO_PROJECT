import { ApiClient, uniqueNigerianPhone } from './api-client';

export const BACKEND_URL = process.env.E2E_BACKEND_URL ?? 'http://127.0.0.1:8080';
export const MARKETING_URL = process.env.E2E_MARKETING_URL ?? 'http://127.0.0.1:4173';
export const WORKSPACE_URL = process.env.E2E_WORKSPACE_URL ?? 'http://127.0.0.1:5173';
export const MOBILE_WEB_URL = process.env.E2E_MOBILE_WEB_URL ?? 'http://127.0.0.1:8082';
export const DEV_OTP = process.env.E2E_DEV_OTP ?? '123456';

export const DEMO_USER_1 = {
  phone: '+2348012345678',
  localPhone: '08012345678',
  pin: '4821',
  bvn: '11111111111',
  displayName: 'Samuel Okon',
};

export const DEMO_USER_2 = {
  phone: '+2348098765432',
  localPhone: '08098765432',
  pin: '5912',
  bvn: '22222222222',
  displayName: 'Bola Adeyemi',
};

export const SUPPORTED_BANK_CODES = ['apex', 'delta', 'savanna', 'harbor'] as const;
export const UNSUPPORTED_BANK_CODES = ['lagoon', 'sahel', 'palm'] as const;

export const RECIPIENTS = {
  clean: {
    bank_code: 'apex',
    account_number: '1000000001',
    account_name: 'Ada Okafor',
  },
  clean2: {
    bank_code: 'delta',
    account_number: '1000000002',
    account_name: 'Emeka Nwosu',
  },
  flagged: {
    bank_code: 'apex',
    account_number: '9000000001',
    account_name: 'Quick Returns Investments',
  },
  unknown: {
    bank_code: 'delta',
    account_number: '2000000001',
    account_name: '',
  },
};

export interface OnboardedUser {
  client: ApiClient;
  userId: string;
  phone: string;
  pin: string;
  bvn: string;
  displayName: string;
  accessToken: string;
  refreshToken: string;
}

export async function onboardFreshUser(opts?: {
  phone?: string;
  bvn?: string;
  pin?: string;
  displayName?: string;
  linkBanks?: string[];
  setPrimaryReceiving?: boolean;
}): Promise<OnboardedUser> {
  const client = new ApiClient(BACKEND_URL);
  const phone = opts?.phone ?? uniqueNigerianPhone();
  const bvn = opts?.bvn ?? '22334455667';
  const pin = opts?.pin ?? '4821';
  const displayName = opts?.displayName ?? 'Amaka Obi';

  const otpRes = await client.post('/api/auth/otp', { phone });
  if (!otpRes.ok) {
    throw new Error(`requestOTP failed (${otpRes.status}): ${otpRes.rawText}`);
  }

  const verifyRes = await client.post<{
    user: { id: string };
    access_token: string;
    refresh_token: string;
  }>('/api/auth/verify-otp', { phone, code: DEV_OTP });
  if (!verifyRes.ok) {
    throw new Error(`verifyOTP failed (${verifyRes.status}): ${verifyRes.rawText}`);
  }

  client.setTokens(verifyRes.body.access_token, verifyRes.body.refresh_token);

  const bvnRes = await client.post('/api/auth/bvn', { bvn });
  if (!bvnRes.ok) {
    throw new Error(`submitBVN failed (${bvnRes.status}): ${bvnRes.rawText}`);
  }

  const pinRes = await client.post<{ user: { id: string } }>('/api/auth/pin', {
    pin,
    display_name: displayName,
  });
  if (!pinRes.ok) {
    throw new Error(`submitPIN failed (${pinRes.status}): ${pinRes.rawText}`);
  }

  const linkedAccountIds: string[] = [];
  for (const bankCode of opts?.linkBanks ?? []) {
    const linkRes = await client.post<{
      accounts: Array<{ id: string }>;
    }>('/api/banks/link', {
      bank_code: bankCode,
      consent: { accepted: true, scopes: ['accounts', 'balances', 'transactions'] },
    });
    if (!linkRes.ok) {
      throw new Error(`linkBank(${bankCode}) failed (${linkRes.status}): ${linkRes.rawText}`);
    }
    for (const acc of linkRes.body.accounts) {
      linkedAccountIds.push(acc.id);
    }
  }

  if (opts?.setPrimaryReceiving && linkedAccountIds.length > 0) {
    const recRes = await client.put('/api/me/receiving-account', {
      account_id: linkedAccountIds[0],
    });
    if (!recRes.ok) {
      throw new Error(`setReceivingAccount failed (${recRes.status}): ${recRes.rawText}`);
    }
  }

  return {
    client,
    userId: verifyRes.body.user.id,
    phone,
    pin,
    bvn,
    displayName,
    accessToken: verifyRes.body.access_token,
    refreshToken: verifyRes.body.refresh_token,
  };
}

export async function loginUser(phone: string, pin: string): Promise<ApiClient> {
  const client = new ApiClient(BACKEND_URL);
  const res = await client.post<{
    access_token: string;
    refresh_token: string;
  }>('/api/auth/login', { phone, pin });
  if (!res.ok) {
    throw new Error(`login failed (${res.status}): ${res.rawText}`);
  }
  client.setTokens(res.body.access_token, res.body.refresh_token);
  return client;
}

export async function setDemoFailure(
  target: { account_id: string } | { bank_code: string },
  mode: 'none' | 'timeout' | 'insufficient_funds' | 'bank_down' | 'reversal_down',
): Promise<void> {
  const client = new ApiClient(BACKEND_URL);
  const res = await client.post('/api/demo/failure', { ...target, mode });
  if (!res.ok) {
    throw new Error(`setDemoFailure failed (${res.status}): ${res.rawText}`);
  }
}
