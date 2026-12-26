import { expect, test } from '@playwright/test';
import {
  assertApapoWordmarkVisible,
  assertNoHorizontalOverflow,
  attachConsoleAndPageErrorGuard,
} from '../../src/helpers/assertions';
import { onboardFreshUser } from '../../src/helpers/fixtures';

test.describe('Tier 1 UI — Mobile App Expo Web (390×844, Bottom 4-Tab Icon Bar & Profile)', () => {
  test('renders mobile auth, signs in, verifies bottom 4-tab icon bar + Profile pill, and traverses all tabs', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const getErrors = await attachConsoleAndPageErrorGuard(page);

    await page.goto('/', { waitUntil: 'networkidle' });
    await assertApapoWordmarkVisible(page);
    await assertNoHorizontalOverflow(page);

    // Navigate to Sign in if landing on Create account
    const signInNav = page.getByRole('button', { name: /sign in/i }).or(
      page.getByRole('link', { name: /sign in/i }),
    );
    if (await signInNav.count()) {
      await signInNav.first().click();
    }

    const user = await onboardFreshUser({ linkBanks: ['apex', 'delta', 'savanna', 'harbor'], pin: '4821' });
    const localPhone = user.phone.replace(/^\+234/, '0');
    await page.getByLabel(/mobile number|phone/i).first().fill(localPhone);
    await page.getByLabel(/pin/i).first().fill(user.pin);
    await page.getByRole('button', { name: /sign in/i }).last().click();

    // Workspace header (apapo + Profile pill) & bottom 4-tab icon bar
    const dashboardTab = page.getByRole('tab', { name: 'Dashboard' }).or(
      page.getByRole('button', { name: 'Dashboard' }),
    ).or(page.getByRole('link', { name: 'Dashboard' }));
    await expect(dashboardTab.first()).toBeVisible({ timeout: 15_000 });

    const splitPayTab = page.getByRole('tab', { name: 'Split-Pay' });
    const receiveTab = page.getByRole('tab', { name: 'Receive' });
    const accountsTab = page.getByRole('tab', { name: 'Accounts' });
    const profilePill = page.getByRole('button', { name: 'Profile' });

    await expect(splitPayTab).toBeVisible();
    await expect(receiveTab).toBeVisible();
    await expect(accountsTab).toBeVisible();
    await expect(profilePill).toBeVisible();

    // Verify icon tab bar sits at the bottom of the mobile viewport
    const tabBox = await splitPayTab.boundingBox();
    expect(tabBox).not.toBeNull();
    expect(tabBox!.y).toBeGreaterThan(700);

    // Traverse tabs cleanly
    for (const tab of [splitPayTab, receiveTab, accountsTab]) {
      await tab.click();
      await assertNoHorizontalOverflow(page);
    }

    // Open Profile dropdown and verify Analytics, Security & Privacy, Profile, and Sign out
    await profilePill.click();
    await expect(page.getByRole('button', { name: 'Analytics' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Security & Privacy' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Profile' }).last()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.getByRole('button', { name: 'Analytics' }).click();
    await assertNoHorizontalOverflow(page);

    expect(getErrors()).toEqual([]);
  });
});
