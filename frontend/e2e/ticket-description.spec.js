import { expect, test } from '@playwright/test';

test('the description chevron follows the collapsed preview overflow', async ({ page, request }) => {
  const fixtures = [
    { title: 'Confirm the release', description: 'Confirm the release date.\nNotify the team.' },
    { title: 'Verify project milestones', description: 'Confirm milestone dates with the team before sharing the plan.' },
    { title: 'Create planning notes' },
  ];
  for (const data of fixtures) {
    await expect(await request.post('/api/tickets', { data })).toBeOK();
  }

  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/');

  for (const { title } of fixtures) {
    await expect(page.getByRole('button', { name: `Edit ${title}` })).toBeVisible();
    await expect(page.getByRole('button', { name: `Expand description for ${title}` })).toHaveCount(0);
  }

  const expand = page.getByRole('button', { name: 'Expand description for Verify project milestones' });
  const collapse = page.getByRole('button', { name: 'Collapse description for Verify project milestones' });
  await page.setViewportSize({ width: 768, height: 800 });
  await expect(expand).toHaveAttribute('aria-expanded', 'false');

  await expand.press('Space');
  await expect(collapse).toHaveAttribute('aria-expanded', 'true');
  await collapse.press('Enter');
  await expect(expand).toHaveAttribute('aria-expanded', 'false');

  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(expand).toHaveCount(0);
});
