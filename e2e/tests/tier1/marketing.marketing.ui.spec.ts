import { expect, test } from '@playwright/test';
import {
  assertApapoWordmarkVisible,
  assertNoHorizontalOverflow,
  attachConsoleAndPageErrorGuard,
} from '../../src/helpers/assertions';

const MARKETING_ROUTES = [
  { path: '/', heading: /all your banks/i },
  { path: '/features', heading: /see it together/i },
  { path: '/security', heading: /you decide what['’]s connected/i },
  { path: '/faqs', heading: /answers before you get started/i },
  { path: '/about', heading: /built for life across banks/i },
];

test.describe('Tier 1 UI — Marketing Site (5 Routes, Desktop 1440×900 & Mobile 390×844)', () => {
  test('renders all 5 marketing routes cleanly at 1440×900 with relative auth links and zero errors/overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const getErrors = await attachConsoleAndPageErrorGuard(page);

    for (const route of MARKETING_ROUTES) {
      const response = await page.goto(route.path, { waitUntil: 'networkidle' });
      expect(response?.status()).toBe(200);
      await assertApapoWordmarkVisible(page);
      await expect(page.getByRole('heading', { name: route.heading }).first()).toBeVisible();
      await assertNoHorizontalOverflow(page);

      // Relative auth links to /signin and /onboarding
      const loginLink = page.getByRole('link', { name: /log in/i }).first();
      await expect(loginLink).toBeVisible();
      expect(await loginLink.getAttribute('href')).toBe('/signin');

      const startLink = page.getByRole('link', { name: /get started/i }).first();
      await expect(startLink).toBeVisible();
      expect(await startLink.getAttribute('href')).toBe('/onboarding');
    }

    // Verify top nav navigation between pages
    await page.goto('/', { waitUntil: 'networkidle' });
    const primaryNav = page.getByRole('navigation', { name: 'Primary' });
    await primaryNav.getByRole('link', { name: 'Features' }).click();
    await expect(page).toHaveURL(/\/features$/);
    await primaryNav.getByRole('link', { name: 'Security' }).click();
    await expect(page).toHaveURL(/\/security$/);
    await primaryNav.getByRole('link', { name: 'FAQs' }).click();
    await expect(page).toHaveURL(/\/faqs$/);
    await primaryNav.getByRole('link', { name: 'About' }).click();
    await expect(page).toHaveURL(/\/about$/);

    expect(getErrors()).toEqual([]);
  });

  test('renders all 5 marketing routes at 390×844 mobile viewport and operates hamburger drawer', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const getErrors = await attachConsoleAndPageErrorGuard(page);

    for (const route of MARKETING_ROUTES) {
      const response = await page.goto(route.path, { waitUntil: 'networkidle' });
      expect(response?.status()).toBe(200);
      await assertApapoWordmarkVisible(page);
      await assertNoHorizontalOverflow(page);
    }

    // Open mobile hamburger menu drawer and navigate to Features
    await page.goto('/', { waitUntil: 'networkidle' });
    const menuBtn = page.getByRole('button', { name: /menu|open navigation/i });
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();

    const featuresDrawerLink = page.getByRole('link', { name: 'Features' }).first();
    await expect(featuresDrawerLink).toBeVisible();
    await featuresDrawerLink.click();
    await expect(page).toHaveURL(/\/features$/);
    await assertNoHorizontalOverflow(page);

    expect(getErrors()).toEqual([]);
  });
});
