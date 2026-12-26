import { expect, test } from '@playwright/test';
import {
  assertNoHorizontalOverflow,
  attachConsoleAndPageErrorGuard,
} from '../../src/helpers/assertions';
import { onboardFreshUser } from '../../src/helpers/fixtures';

test.describe('Tier 3 UI — Workspace Cross-Feature Flows', () => {
  test('executes Split-Pay flow across Review, PIN Confirm, and Receipt states and verifies Dashboard sync', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const getErrors = await attachConsoleAndPageErrorGuard(page);

    await page.goto('/signin', { waitUntil: 'networkidle' });
    const pinModeBtn = page.getByRole('button', { name: /^pin$|sign in with pin/i });
    if (await pinModeBtn.count()) {
      await pinModeBtn.first().click();
    }
    const user = await onboardFreshUser({ linkBanks: ['apex', 'delta', 'savanna', 'harbor'], pin: '4821' });
    const localPhone = user.phone.replace(/^\+234/, '0');
    await page.getByLabel(/mobile number|phone/i).first().fill(localPhone);
    await page.getByLabel(/pin/i).first().fill(user.pin);
    await page.getByRole('button', { name: /sign in/i }).last().click();

    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible({ timeout: 15_000 });
    const desktopNav = page.getByRole('navigation', { name: 'Desktop Primary' });
    await expect(desktopNav.getByRole('link', { name: 'Split-Pay' })).toBeVisible();
    await desktopNav.getByRole('link', { name: 'Split-Pay' }).click();

    // Step 1: Enter amount & select recipient bank + account number
    const amountInput = page.getByLabel(/transfer amount|amount/i).first();
    await expect(amountInput).toBeVisible();
    await amountInput.fill('5000');

    const bankSelect = page.getByLabel(/recipient bank/i).first();
    await expect(bankSelect).toBeVisible();
    await bankSelect.selectOption('apex');

    const acctInput = page.getByLabel(/recipient account number|account number/i).first();
    await expect(acctInput).toBeVisible();
    await acctInput.fill('1000000001');

    const reviewBtn = page.getByRole('button', { name: /calculate split-pay plan/i }).first();
    await expect(reviewBtn).toBeEnabled();
    await reviewBtn.click();

    // Step 2: Review split + Funding map
    await expect(page.getByRole('heading', { name: /review split/i })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText(/paid from/i).first()).toBeVisible();
    await assertNoHorizontalOverflow(page);

    const dupCheckbox = page.getByLabel(/intentional second payment/i);
    if (await dupCheckbox.isVisible()) {
      await dupCheckbox.check();
    }

    const confirmPinBtn = page.getByRole('button', { name: /confirm with pin/i }).first();
    await expect(confirmPinBtn).toBeEnabled();
    await confirmPinBtn.click();

    // Step 3: PIN Confirm via Keyboard
    await expect(page.getByRole('heading', { name: /confirm with your pin/i })).toBeVisible();
    await page.getByRole('button', { name: /use keyboard/i }).click();
    const pinInput = page.getByLabel(/security pin/i).first();
    await expect(pinInput).toBeVisible();
    await pinInput.fill(user.pin);

    const payNowBtn = page.getByRole('button', { name: /pay now/i }).first();
    await expect(payNowBtn).toBeEnabled();
    await payNowBtn.click();

    // Step 4: Receipt / Payment sent state
    await expect(page.getByRole('heading', { name: /payment sent/i })).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByRole('heading', { name: /receipt/i })).toBeVisible();
    await expect(page.getByText(/total debited/i).first()).toBeVisible();
    await expect(page.getByText(/successful/i).first()).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Navigate back to Dashboard and verify activity & balance sync
    await page.getByRole('button', { name: /^done$/i }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible({ timeout: 15_000 });
    const recentActivity = page.getByRole('region', { name: 'Recent activity' });
    await expect(recentActivity).toBeVisible();
    await expect(recentActivity.getByText(/1000000001|ada okafor/i).first()).toBeVisible();
    await expect(recentActivity.getByText(/-₦5,000\.00/).first()).toBeVisible();
    await expect(recentActivity.getByText(/just now/i).first()).toBeVisible();
    await assertNoHorizontalOverflow(page);

    expect(getErrors()).toEqual([]);
  });
});
