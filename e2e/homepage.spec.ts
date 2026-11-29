import { test, expect } from '@playwright/test';

test.describe('Homepage', () => {
  test('loads successfully', async ({ page }) => {
    const response = await page.goto('/');
    expect(response?.status()).toBe(200);
  });

  test('header is visible with expected text', async ({ page }) => {
    await page.goto('/');

    const header = page.locator('header');
    await expect(header).toBeVisible();
    await expect(header).toContainText('Eccles Park Ward Information');
    await expect(header).toContainText(
      'The Church of Jesus Christ of Latter-day Saints',
    );
  });

  test('shows the Eccles Park Sacrament Zoom button', async ({ page }) => {
    await page.goto('/');

    const button = page.getByRole('link', { name: 'Eccles Park Sacrament' });
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute('href', 'https://zoom.us/j/94890487875');
  });
});
