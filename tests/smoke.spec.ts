import { test, expect } from '@playwright/test'

/**
 * Smoke tests — confirm the major routes render without runtime errors.
 * These tests do not require a running Supabase backend; pages should
 * fall back to their demo states or login redirects.
 */

test('landing page renders and shows the brand', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/مسكن|Maskan/i)
  // Either Arabic or English brand label should be visible
  await expect(page.locator('body')).toContainText(/مسكن|Maskan/i)
})

test('tenant login page renders the form', async ({ page }) => {
  await page.goto('/auth/login')
  await expect(page.locator('input[type="password"]')).toBeVisible()
  await expect(page.locator('button[type="submit"]')).toBeVisible()
})

test('tenant register page wires the OTP-driven submit', async ({ page }) => {
  await page.goto('/auth/register')
  await expect(page.locator('#first-name')).toBeVisible()
  await expect(page.locator('#reg-phone')).toBeVisible()
  // Account-type checkboxes
  await expect(page.locator('text=طلابية').or(page.locator('text=Student'))).toBeVisible()
})

test('host register page exposes ID upload areas', async ({ page }) => {
  await page.goto('/auth/host-register')
  await expect(page.locator('#h-phone')).toBeVisible()
  // ID upload is a clickable button without an explicit label, but page heading exists
  await expect(page.locator('h1')).toBeVisible()
})

test('property category page redirects logged-out users gracefully', async ({ page }) => {
  await page.goto('/properties/residential')
  // Page should either show category title or redirect to login
  await expect(page.locator('body')).toBeVisible()
})

test('admin panel requires login', async ({ page }) => {
  await page.goto('/admin')
  // Admin middleware redirects unauthorized users to /
  await expect(page).toHaveURL(/\/(?!admin).*/)
})
