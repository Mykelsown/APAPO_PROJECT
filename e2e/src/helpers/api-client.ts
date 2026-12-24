export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export interface RawHttpResponse<T = unknown> {
  status: number;
  ok: boolean;
  headers: Headers;
  body: T;
  rawText: string;
}

export class ApiClient {
  readonly baseUrl: string;
  accessToken: string | null = null;
  refreshToken: string | null = null;

  constructor(baseUrl = process.env.E2E_BACKEND_URL ?? 'http://127.0.0.1:8080') {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  setTokens(access: string, refresh: string): void {
    this.accessToken = access;
    this.refreshToken = refresh;
  }

  clearTokens(): void {
    this.accessToken = null;
    this.refreshToken = null;
  }

  async request<T = Record<string, unknown>>(
    method: string,
    path: string,
    options?: {
      body?: unknown;
      headers?: Record<string, string>;
      token?: string | null;
      retryOnRateLimit?: boolean;
    },
  ): Promise<RawHttpResponse<T>> {
    const url = `${this.baseUrl}${path}`;
    const headers: Record<string, string> = {
      ...(options?.headers ?? {}),
    };
    const token = options?.token === undefined ? this.accessToken : options.token;
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (options?.body !== undefined && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const doFetch = async (): Promise<RawHttpResponse<T>> => {
      const res = await fetch(url, {
        method,
        headers,
        body: options?.body === undefined ? undefined : JSON.stringify(options.body),
      });
      const rawText = await res.text();
      let parsed: unknown = null;
      try {
        parsed = rawText ? JSON.parse(rawText) : null;
      } catch {
        parsed = rawText;
      }
      return {
        status: res.status,
        ok: res.ok,
        headers: res.headers,
        body: parsed as T,
        rawText,
      };
    };

    let res = await doFetch();
    const shouldRetry429 = options?.retryOnRateLimit ?? true;
    for (let attempt = 0; attempt < 3 && res.status === 429; attempt++) {
      // Retry transient IP rate-limit responses (Retry-After header) even when
      // retryOnRateLimit is false, so business-logic 429s (too_many_attempts /
      // per-phone OTP resend limit without Retry-After) are still observed directly.
      const isIpRateLimit = res.headers.has('Retry-After');
      if (!isIpRateLimit && !shouldRetry429) {
        break;
      }
      const retryAfter = Number(res.headers.get('Retry-After') ?? '2');
      const waitMs = Math.min(Math.max(retryAfter, 1), 10) * 1000 + 200;
      await sleep(waitMs);
      res = await doFetch();
    }
    return res;
  }

  get<T = Record<string, unknown>>(
    path: string,
    options?: { headers?: Record<string, string>; token?: string | null; retryOnRateLimit?: boolean },
  ): Promise<RawHttpResponse<T>> {
    return this.request<T>('GET', path, options);
  }

  post<T = Record<string, unknown>>(
    path: string,
    body?: unknown,
    options?: { headers?: Record<string, string>; token?: string | null; retryOnRateLimit?: boolean },
  ): Promise<RawHttpResponse<T>> {
    return this.request<T>('POST', path, { ...options, body });
  }

  put<T = Record<string, unknown>>(
    path: string,
    body?: unknown,
    options?: { headers?: Record<string, string>; token?: string | null; retryOnRateLimit?: boolean },
  ): Promise<RawHttpResponse<T>> {
    return this.request<T>('PUT', path, { ...options, body });
  }

  del<T = Record<string, unknown>>(
    path: string,
    options?: { headers?: Record<string, string>; token?: string | null; retryOnRateLimit?: boolean },
  ): Promise<RawHttpResponse<T>> {
    return this.request<T>('DELETE', path, options);
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let phoneCounter = Math.floor(Math.random() * 900_000) + 100_000;

export function uniqueNigerianPhone(): string {
  phoneCounter += 1;
  const suffix = String(phoneCounter).padStart(8, '0').slice(-8);
  return `+23480${suffix}`;
}

export function uniqueIdempotencyKey(prefix = 'e2e'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface PaymentStatusResponse {
  id: string;
  state: 'planned' | 'collecting' | 'sending' | 'completed' | 'rolled_back' | 'needs_attention';
  amount_kobo: number;
  total_fee_kobo: number;
  message: string;
  recipient: Record<string, unknown>;
  legs: Array<{
    account_id: string;
    bank_code: string;
    amount_kobo: number;
    fee_kobo: number;
    state: string;
    error?: string;
  }>;
  reversal_attempt_count: number;
  next_reversal_retry_at: string | null;
  last_reversal_attempt_at: string | null;
  human_review: boolean;
}

export async function waitForPaymentSettle(
  client: ApiClient,
  paymentId: string,
  timeoutMs = 15_000,
): Promise<PaymentStatusResponse> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const res = await client.get<PaymentStatusResponse>(`/api/splitpay/${paymentId}`);
    if (res.ok && ['completed', 'rolled_back', 'needs_attention'].includes(res.body.state)) {
      return res.body;
    }
    await sleep(200);
  }
  throw new Error(`Payment ${paymentId} did not settle within ${timeoutMs}ms`);
}
