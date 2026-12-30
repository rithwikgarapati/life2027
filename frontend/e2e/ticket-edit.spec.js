import { expect, test } from '@playwright/test';

test('saving an edited Done ticket keeps it in Done', async ({ page, request }) => {
  const created = await request.post('/api/tickets', { data: { title: 'Send recap' } });
  await expect(created).toBeOK();
  const { id } = await created.json();
  const moved = await request.patch(`/api/tickets/${id}/status`, { data: { status: 'done' } });
  await expect(moved).toBeOK();

  await page.goto('/');
  const done = page.getByRole('region', { name: 'Done', exact: true });
  await done.getByRole('button', { name: 'Edit Send recap' }).click();

  const dialog = page.getByRole('dialog', { name: 'Edit ticket' });
  const title = dialog.getByRole('textbox', { name: 'Title', exact: true });
  await expect(title).toHaveValue('Send recap');
  await title.fill('Recap sent');
  await dialog.getByRole('button', { name: 'Save changes' }).click();

  const updatedTitle = done.getByRole('heading', { name: 'Recap sent', exact: true });
  await expect(dialog).toBeHidden();
  await expect(updatedTitle).toBeVisible();
  await page.reload();
  await expect(updatedTitle).toBeVisible();
});
