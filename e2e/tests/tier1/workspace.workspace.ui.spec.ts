import { expect, test } from '@playwright/test';
import {
  assertApapoWordmarkVisible,
  assertNoHorizontalOverflow,
  assertNoMockBypassVisible,
  attachConsoleAndPageErrorGuard,
} from '../../src/helpers/assertions';
import { onboardFreshUser } from '../../src/helpers/fixtures';

test.describe('Tier 1 UI — Workspace Web (Auth, Shell, Light/Dark Mode & 7 Sections)', () => {
  test('renders Auth split-screen without mock bypass, signs in via real backend, and exercises all 6 workspace sections + dark mode persistence', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const getErrors = await attachConsoleAndPageErrorGuard(page);

    await page.goto('/signin', { waitUntil: 'networkidle' });
    await assertApapoWordmarkVisible(page);
    await assertNoMockBypassVisible(page);
    await assertNoHorizontalOverflow(page);

    // Switch to phone + PIN sign-in (or enter phone & PIN)
    const pinModeBtn = page.getByRole('button', { name: /^pin$|sign in with pin/i });
    if (await pinModeBtn.count()) {
      await pinModeBtn.first().click();
    }

    const user = await onboardFreshUser({ linkBanks: ['apex', 'delta', 'savanna', 'harbor'], pin: '4821' });
    const localPhone = user.phone.replace(/^\+234/, '0');
    const phoneInput = page.getByLabel(/mobile number|phone/i).first();
    await phoneInput.fill(localPhone);
    const pinInput = page.getByLabel(/pin/i).first();
    await pinInput.fill(user.pin);
    await page.getByRole('button', { name: /sign in/i }).last().click();

    // Workspace shell loads with floating pill navbar (6 tabs)
    const desktopNav = page.getByRole('navigation', { name: 'Desktop Primary' });
    await expect(desktopNav.getByRole('link', { name: 'Dashboard' })).toBeVisible({ timeout: 15_000 });
    await expect(desktopNav.getByRole('link', { name: 'Split-Pay' })).toBeVisible();
    await expect(desktopNav.getByRole('link', { name: 'Split-Receive' })).toBeVisible();
    await expect(desktopNav.getByRole('link', { name: 'Linked Accounts' })).toBeVisible();
    await expect(desktopNav.getByRole('link', { name: 'Analytics' })).toBeVisible();
    await expect(desktopNav.getByRole('link', { name: 'Security & Privacy' })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Light & Dark mode toggle persists across reload
    const themeToggle = page.getByRole('button', { name: /dark|light|theme/i }).first();
    await expect(themeToggle).toBeVisible();
    const wasDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    await themeToggle.click();
    const isNowDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    expect(isNowDark).toBe(!wasDark);

    await page.reload({ waitUntil: 'networkidle' });
    await expect(desktopNav.getByRole('link', { name: 'Dashboard' })).toBeVisible({ timeout: 15_000 });
    const persistedDark = await page.evaluate(() =>
      document.documentElement.classList.contains('dark'),
    );
    expect(persistedDark).toBe(isNowDark);
    await assertNoHorizontalOverflow(page);

    // Toggle back to original mode
    await page.getByRole('button', { name: /dark|light|theme/i }).first().click();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.classList.contains('dark')))
      .toBe(wasDark);

    // Split-Pay section check
    await desktopNav.getByRole('link', { name: 'Split-Pay' }).click();
    await expect(page.getByRole('heading', { name: 'Split-Pay' })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Split-Receive: Rules simulator & Ledger CSV export controls
    await desktopNav.getByRole('link', { name: 'Split-Receive' }).click();
    await expect(page.getByRole('heading', { name: 'Split-Receive' })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    const ledgerTabBtn = page.getByRole('button', { name: /^ledger$/i }).first();
    await expect(ledgerTabBtn).toBeVisible();
    await ledgerTabBtn.click();
    await expect(page.getByRole('heading', { name: /settlement summary/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /export csv/i })).toBeVisible();

    await page.getByRole('button', { name: /^rules$/i }).first().click();
    const editRuleBtn = page.getByRole('button', { name: /edit rule/i });
    if (await editRuleBtn.isVisible()) {
      await editRuleBtn.click();
    }
    await expect(page.getByRole('heading', { name: /interactive rule simulator/i })).toBeVisible();
    const simInput = page.getByLabel(/hypothetical deposit/i);
    await expect(simInput).toBeVisible();
    await page.getByRole('button', { name: '₦250,000' }).click();
    await expect(simInput).toHaveValue('250,000');

    // Linked Accounts: Bank cards, Consent Active, + Link bank flow
    await desktopNav.getByRole('link', { name: 'Linked Accounts' }).click();
    await expect(page.getByRole('heading', { name: 'Linked Accounts' })).toBeVisible();
    await expect(page.getByText(/consent active/i).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /revoke/i }).first()).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.getByRole('button', { name: /\+ link bank/i }).click();
    await expect(page.getByRole('heading', { name: /^link a bank$/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /^choose a bank$/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /apex bank/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /select a bank to continue/i })).toBeDisabled();
    await page.getByRole('button', { name: /back to linked accounts/i }).click();
    await expect(page.getByRole('heading', { name: 'Linked Accounts' })).toBeVisible();

    // Analytics: 4 KPIs, tabs, CSV Export Statement, and Habits Assistant
    await desktopNav.getByRole('link', { name: 'Analytics' }).click();
    await expect(page.getByRole('heading', { name: /^analytics$/i })).toBeVisible();
    await expect(page.getByText(/money in/i).first()).toBeVisible();
    await expect(page.getByText(/money out/i).first()).toBeVisible();
    await expect(page.getByText(/daily spending/i).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /export statement/i })).toBeVisible();

    const dailyTab = page.getByRole('button', { name: /daily spending/i }).first();
    if (await dailyTab.isVisible()) {
      await dailyTab.click();
    }

    await expect(page.getByRole('heading', { name: /spending habits assistant/i })).toBeVisible();
    await page.getByRole('button', { name: /what is my highest expense/i }).click();
    await expect(page.getByText('You', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Apapo Assistant', { exact: true }).nth(1)).toBeVisible({
      timeout: 10_000,
    });
    await assertNoHorizontalOverflow(page);

    // Security & Privacy: Profile, Transfer Limits, Active Sessions, Audit Trail
    await desktopNav.getByRole('link', { name: 'Security & Privacy' }).click();
    await expect(page.getByRole('heading', { name: 'Security & Privacy' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /profile & identity/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /transfer limits/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /edit limits/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /active sessions/i })).toBeVisible();
    await expect(page.getByText(/current device/i).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: /audit trail/i })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Check mobile viewport (390×844) on Workspace Dashboard
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileNav = page.getByRole('navigation', { name: 'Mobile Primary' });
    await expect(mobileNav).toBeVisible();
    await mobileNav.getByRole('link', { name: 'Home' }).click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible({ timeout: 15_000 });
    await assertNoHorizontalOverflow(page);

    expect(getErrors()).toEqual([]);
  });
});
