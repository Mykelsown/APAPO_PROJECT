import { expect, test } from '@playwright/test';
import {
  assertApapoWordmarkVisible,
  assertNoHorizontalOverflow,
  attachConsoleAndPageErrorGuard,
} from '../../src/helpers/assertions';
import { MARKETING_URL, WORKSPACE_URL } from '../../src/helpers/fixtures';

test.describe('Tier 4 UI — Cross-Surface End-to-End Discovery to Workspace Onboarding', () => {
  test('Journey 1 UI: Marketing Landing CTA -> relative /onboarding path -> Workspace Onboarding renders cleanly', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const getErrors = await attachConsoleAndPageErrorGuard(page);

    await page.goto(MARKETING_URL, { waitUntil: 'networkidle' });
    await assertApapoWordmarkVisible(page);
    const getStarted = page.getByRole('link', { name: /get started/i }).first();
    const targetPath = await getStarted.getAttribute('href');
    expect(targetPath).toBe('/onboarding');

    // Follow shared-origin relative route onto Workspace origin
    await page.goto(`${WORKSPACE_URL.replace(/\/$/, '')}${targetPath}`, {
      waitUntil: 'networkidle',
    });
    await assertApapoWordmarkVisible(page);
    await expect(page.getByLabel(/mobile number|phone/i).first()).toBeVisible();
    await assertNoHorizontalOverflow(page);

    expect(getErrors()).toEqual([]);
  });
});
