import { expect } from 'vitest';
import type { Page } from '@playwright/test';
import type { RawHttpResponse } from './api-client';

export function assertSecurityHeaders(res: RawHttpResponse<unknown>): void {
  expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  expect(res.headers.get('x-frame-options')).toBe('DENY');
  expect(res.headers.get('referrer-policy')).toBe('no-referrer');
  expect(res.headers.get('cache-control')).toBe('no-store');
}

export function assertApiErrorShape(
  res: RawHttpResponse<unknown>,
  expectedStatus: number,
  expectedCode: string,
): void {
  expect(res.status).toBe(expectedStatus);
  const body = res.body as { error?: { code?: string; message?: string } };
  expect(body?.error?.code).toBe(expectedCode);
  expect(typeof body?.error?.message).toBe('string');
  expect((body?.error?.message ?? '').length).toBeGreaterThan(0);
}

export function assertIntegerKobo(value: unknown): void {
  expect(typeof value).toBe('number');
  expect(Number.isInteger(value)).toBe(true);
}

export function assertMaskedAccountNumber(masked: string): void {
  expect(masked).toMatch(/^\*{4,}\d{4}$/);
}

export function assertRfc3339(ts: string): void {
  expect(Number.isNaN(Date.parse(ts))).toBe(false);
}

export interface ConsoleGuardOptions {
  ignoreExpectedHttpStatuses?: number[];
}

export async function attachConsoleAndPageErrorGuard(
  page: Page,
  options: ConsoleGuardOptions = {},
): Promise<() => string[]> {
  const ignoredStatuses = new Set(options.ignoreExpectedHttpStatuses ?? []);
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (ignoredStatuses.size > 0) {
        const match = /^Failed to load resource: the server responded with a status of (\d{3})\b/.exec(
          text,
        );
        if (match && ignoredStatuses.has(Number(match[1]))) {
          return;
        }
      }
      errors.push(`console.error: ${text}`);
    }
  });
  return () => errors;
}

export async function assertNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return doc.scrollWidth > window.innerWidth + 1;
  });
  if (overflow) {
    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    throw new Error(
      `Horizontal overflow detected: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`,
    );
  }
}

export async function assertApapoWordmarkVisible(page: Page): Promise<void> {
  const wordmark = page.getByText('apapo', { exact: true }).locator('visible=true').first();
  await wordmark.waitFor({ state: 'visible', timeout: 10_000 });
}

export async function assertNoMockBypassVisible(page: Page): Promise<void> {
  const bodyText = await page.locator('body').innerText();
  if (/quick demo sign-in/i.test(bodyText) || /mock-token/i.test(bodyText)) {
    throw new Error('Production workspace exposed forbidden mock bypass UI');
  }
}
