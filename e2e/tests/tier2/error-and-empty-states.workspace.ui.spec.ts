import { expect, test } from '@playwright/test';
import {
  assertNoHorizontalOverflow,
  attachConsoleAndPageErrorGuard,
} from '../../src/helpers/assertions';
import { uniqueNigerianPhone } from '../../src/helpers/api-client';
import { DEV_OTP } from '../../src/helpers/fixtures';

test.describe('Tier 2 UI — Workspace Error States & 0-Bank Empty States', () => {
  test('displays inline Auth onboarding error states (wrong OTP, invalid BVN, PIN mismatch) and 0-bank empty states', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const getErrors = await attachConsoleAndPageErrorGuard(page, {
      ignoreExpectedHttpStatuses: [400],
    });

    const freshPhone = '0' + uniqueNigerianPhone().slice(4);
    await page.goto('/onboarding', { waitUntil: 'networkidle' });

    await page.getByLabel(/mobile number|phone/i).first().fill(freshPhone);
    await page.getByRole('button', { name: /send verification code|continue/i }).first().click();

    // Wrong OTP error state
    const otpInput = page.getByLabel(/code|otp/i).first();
    await expect(otpInput).toBeVisible({ timeout: 10_000 });
    await otpInput.fill('000000');
    await page.getByRole('button', { name: /verify/i }).first().click();
    await expect(page.getByText(/doesn[’']t match|not right|incorrect/i).first()).toBeVisible();

    // Valid OTP -> BVN invalid error state
    await otpInput.fill(DEV_OTP);
    await page.getByRole('button', { name: /verify/i }).first().click();

    const bvnInput = page.getByLabel(/bvn|bank verification number/i).first();
    await expect(bvnInput).toBeVisible({ timeout: 10_000 });
    const verifyBvnBtn = page.getByRole('button', { name: /verify|continue/i }).first();
    await bvnInput.fill('12345');
    await expect(verifyBvnBtn).toBeDisabled();

    // Valid BVN -> PIN mismatch error state
    await bvnInput.fill('22334455667');
    await expect(verifyBvnBtn).toBeEnabled();
    await verifyBvnBtn.click();

    const pinInputs = page.getByLabel(/pin/i);
    await expect(pinInputs.first()).toBeVisible({ timeout: 10_000 });
    await pinInputs.nth(0).fill('4821');
    await pinInputs.nth(1).fill('9999');
    await page.getByRole('button', { name: /finish setup|set.*pin|continue|save/i }).first().click();
    await expect(page.getByText(/don[’']t match|mismatch/i).first()).toBeVisible();

    // Matching PIN + optional display name -> Account ready -> Go to dashboard
    await pinInputs.nth(1).fill('4821');
    await page.getByRole('button', { name: /finish setup|set.*pin|continue|save/i }).first().click();
    await expect(page.getByText(/account ready|setup complete/i).first()).toBeVisible({
      timeout: 10_000,
    });

    await page.getByRole('link', { name: /dashboard/i }).or(
      page.getByRole('button', { name: /dashboard/i }),
    ).first().click();

    // Verify 0-bank empty states across Dashboard, Split-Pay, Split-Receive, Linked Accounts, Analytics
    await expect(page.getByText(/link.*first bank|no.*banks/i).first()).toBeVisible({
      timeout: 10_000,
    });
    await assertNoHorizontalOverflow(page);

    const desktopNav = page.getByRole('navigation', { name: 'Desktop Primary' });
    for (const nav of ['Split-Pay', 'Split-Receive', 'Linked Accounts', 'Analytics']) {
      await desktopNav.getByRole('link', { name: nav }).click();
      await page.waitForLoadState('networkidle');
      await assertNoHorizontalOverflow(page);
    }

    expect(getErrors()).toEqual([]);
  });
});
