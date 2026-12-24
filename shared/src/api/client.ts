import type * as T from './types.ts'

export interface TokenStorage {
  get(): string | null
  set(token: string): void
  getRefresh(): string | null
  setRefresh(token: string): void
  clear(): void
}

export interface ApiClientConfig {
  baseUrl: string
  storage: TokenStorage
  fetchFn?: typeof fetch
  onUnauthorized?: () => void
}

/** Every network call in the app goes through this interface. */
export interface Api {
  auth: {
    sendOtp(phone_number: string): Promise<T.OtpResponse>
    verifyOtp(phone_number: string, otp: string): Promise<T.VerifyOtpResponse>
    submitBvn(bvn: string): Promise<T.BvnResponse>
    setPin(req: T.PinRequest): Promise<{ status: string }>
    login(req: T.LoginRequest): Promise<T.LoginResponse>
    logout(): Promise<{ status: string }>
    refresh(): Promise<{ token: string }>
  }
  banks: {
    supported(): Promise<T.SupportedBanksResponse>
    link(req: T.LinkBankRequest): Promise<T.LinkBankResponse>
    linked(): Promise<{ links: T.BankLink[] }>
    revoke(accountId: string): Promise<{ status: string }>
  }
  accounts: {
    list(): Promise<{ accounts: T.Account[] }>
    listWithStatus(): Promise<T.AccountsListResult>
  }
  dashboard: {
    get(): Promise<T.Dashboard>
    overrideCategory(req: T.CategoryOverrideRequest): Promise<{ status: string }>
  }
  splitPay: {
    preview(req: T.PreviewRequest): Promise<T.PreviewResponse>
    execute(req: T.ExecuteRequest, idempotencyKey: string): Promise<T.ExecuteResponse>
    status(paymentId: string): Promise<T.PaymentStatus>
  }
  payments: {
    list(params?: { limit?: number; before?: string }): Promise<T.PaymentsListResponse>
  }
  safeSend: {
    riskCheck(req: T.RiskCheckRequest): Promise<T.RiskCheckResponse>
    shieldCheck(amount_kobo?: number): Promise<T.ShieldCheckResponse>
    shieldDismiss(credit_id: string): Promise<{ status: string }>
    report(req: T.SafeSendReportRequest): Promise<T.SafeSendReportResponse>
  }
  splitReceive: {
    getRules(): Promise<{ rules: T.SplitReceiveRules | null }>
    setRules(req: T.PutRulesRequest): Promise<{ rules: T.SplitReceiveRules }>
    disableRules(): Promise<{ status: string }>
    scan(): Promise<T.ScanResponse>
    runs(limit?: number): Promise<{ runs: T.SplitReceiveRun[] }>
    getRun(id: string): Promise<T.SplitReceiveRun>
    retryRun(id: string): Promise<T.SplitReceiveRun>
    reconciliation(from?: string, to?: string): Promise<T.ReconciliationResponse>
    simulateCredit(req: T.SimulateCreditRequest): Promise<T.SimulateCreditResponse>
  }
  insights: { shifts(): Promise<{ shifts: T.Shift[] }> }
  security: {
    audit(): Promise<T.AuditEntry[]>
    getLimits(): Promise<T.Limits>
    setLimits(limits: T.Limits, pin: string): Promise<{ status: string }>
    sessions(): Promise<T.Session[]>
    logoutAll(): Promise<{ status: string }>
  }
  users: {
    lookup(phone: string): Promise<T.UserLookupResponse>
  }
  me: {
    get(): Promise<T.MeResponse>
    updateProfile(req: T.UpdateProfileRequest): Promise<{ user: T.UserProfile }>
    setReceivingAccount(accountId: string): Promise<{ receiving_account: T.Account }>
  }
  recipients: {
    recent(limit?: number): Promise<T.RecentRecipientsResponse>
  }
  demo: {
    setFailure(req: T.DemoFailureRequest): Promise<{ status: string }>
  }
}
