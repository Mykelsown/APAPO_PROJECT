import { expect, test } from '@playwright/test';
import {
  assertNoHorizontalOverflow,
  attachConsoleAndPageErrorGuard,
} from '../../src/helpers/assertions';
import { uniqueNigerianPhone } from '../../src/helpers/api-client';
import { DEV_OTP } from '../../src/helpers/fixtures';

test.describe('Tier 2 UI — Mobile Error & Empty States (390×844)', () => {
  test('surfaces mobile auth error messages and 0-bank empty states cleanly without horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const getErrors = await attachConsoleAndPageErrorGuard(page, {
      ignoreExpectedHttpStatuses: [400],
    });

    await page.goto('/', { waitUntil: 'networkidle' });
    await page.getByLabel(/mobile number|phone/i).first().fill('0' + uniqueNigerianPhone().slice(4));
    await page.getByRole('button', { name: /send|continue/i }).first().click();

    const otpInput = page.getByLabel(/code|otp/i).first();
    await expect(otpInput).toBeVisible({ timeout: 10_000 });
    await otpInput.fill('000000');
    await page.getByRole('button', { name: /verify|try again/i }).first().click();
    await expect(page.getByText(/doesn[’']t match|not right|incorrect/i).first()).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Complete onboarding with DEV_OTP -> BVN -> PIN mismatch -> matching PIN -> 0-bank empty states
    await otpInput.fill(DEV_OTP);
    await page.getByRole('button', { name: /verify|try again/i }).first().click();

    const bvnInput = page.getByLabel(/bvn|bank verification number/i).first();
    await expect(bvnInput).toBeVisible({ timeout: 10_000 });
    await bvnInput.fill('22334455667');
    await page.getByRole('button', { name: /verify|continue/i }).first().click();

    const pinInputs = page.getByLabel(/pin/i);
    await expect(pinInputs.first()).toBeVisible({ timeout: 10_000 });
    await pinInputs.nth(0).fill('4821');
    await pinInputs.nth(1).fill('9999');
    await page.getByRole('button', { name: /finish setup|set.*pin|continue|save/i }).first().click();
    await expect(page.getByText(/do not match|don[’']t match|mismatch/i).first()).toBeVisible();

    await pinInputs.nth(1).fill('4821');
    await page.getByRole('button', { name: /finish setup|set.*pin|continue|save/i }).first().click();
    await expect(page.getByText(/account is ready|account ready|setup complete/i).first()).toBeVisible({
      timeout: 10_000,
    });

    await page
      .getByRole('link', { name: /dashboard/i })
      .or(page.getByRole('button', { name: /dashboard/i }))
      .first()
      .click();

    // 0-bank empty state on mobile Dashboard + tabs
    await expect(page.getByText(/link.*first bank|link a bank|no.*banks/i).first()).toBeVisible({
      timeout: 10_000,
    });
    await assertNoHorizontalOverflow(page);

    for (const label of ['Split-Pay', 'Receive', 'Accounts']) {
      const tab = page.getByText(label, { exact: true }).first();
      await expect(tab).toBeVisible();
      await tab.click();
      await assertNoHorizontalOverflow(page);
    }

    expect(getErrors()).toEqual([]);
  });
});
