import { test, expect } from '@playwright/test';

test.describe('Faculty & Academic Coordinator Journey', () => {
  test('signs in as faculty and accesses department metrics and student directory', async ({ page }) => {
    await page.goto('/login');

    // Switch to Admin / Faculty tab
    await page.getByRole('button', { name: 'Admin / Faculty Portal' }).click();

    // Fast-sign in using Demo Faculty
    const facultyDemoBtn = page.getByRole('button', { name: 'Faculty Demo' });
    await expect(facultyDemoBtn).toBeVisible();
    await facultyDemoBtn.click();

    // Verify redirection to faculty dashboard
    await expect(page).toHaveURL(/\/faculty/);
    await expect(page.getByText('DEPARTMENT OVERVIEW')).toBeVisible();

    // Verify Faculty Navigation links in sidebar
    await expect(page.getByRole('link', { name: 'Student Directory' })).toBeVisible();

    // 1. Visit Student Directory
    await page.goto('/faculty/students');
    await expect(page).toHaveURL('/faculty/students');
    await expect(page.getByRole('heading', { name: 'Student Directory' })).toBeVisible();

    // 2. Visit Cohort Contribution Activity
    await page.goto('/faculty/activity');
    await expect(page).toHaveURL('/faculty/activity');
    await expect(page.getByRole('heading', { name: 'Contribution Graph' })).toBeVisible();

    // 3. Visit Faculty Leaderboard
    await page.goto('/faculty/leaderboard');
    await expect(page).toHaveURL('/faculty/leaderboard');
    await expect(page.locator('body')).not.toContainText('404');
    await expect(page.getByRole('heading', { name: 'Developer Leaderboard' })).toBeVisible();

    // 4. Visit Admin Audit Log
    await page.goto('/faculty/audit-log');
    await expect(page).toHaveURL('/faculty/audit-log');
    await expect(page.getByRole('heading', { name: 'Privacy Audit Log' })).toBeVisible();
  });
});
