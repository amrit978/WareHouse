import { test, expect } from '@playwright/test';

// Read demo credentials from environment variables as required by evaluation runner
const adminUser = process.env.EVAL_ADMIN_USERNAME || 'demo_admin';
const adminPass = process.env.EVAL_ADMIN_PASSWORD || 'AdminDemo@Pass2026!';

const auditorUser = process.env.EVAL_AUDITOR_USERNAME || 'demo_auditor';
const auditorPass = process.env.EVAL_AUDITOR_PASSWORD || 'AuditorDemo@Pass2026!';

const technicianUser = process.env.EVAL_TECHNICIAN_USERNAME || 'demo_technician';
const technicianPass = process.env.EVAL_TECHNICIAN_PASSWORD || 'TechnicianDemo@Pass2026!';

test.describe('Warehouse Management System — E2E Verification Suite', () => {

  test('1. Authentication: Technician can sign in and view warehouse floor grid', async ({ page }) => {
    await page.goto('/');

    // Verify login page elements
    await expect(page.getByTestId('input-username')).toBeVisible();
    await expect(page.getByTestId('input-password')).toBeVisible();

    // Login as technician
    await page.getByTestId('input-username').fill(technicianUser);
    await page.getByTestId('input-password').fill(technicianPass);
    await page.getByTestId('btn-login-submit').click();

    // Verify successful login to warehouse floor
    await expect(page.getByTestId('nav-map')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('AEROWMS')).toBeVisible();

    // Verify Transfer Point A1 is present and distinguished
    const slotA1 = page.getByTestId('slot-A1');
    await expect(slotA1).toBeVisible();
    await expect(slotA1).toContainText('TRANSFER POINT');

    // Verify 5x5 grid locations (e.g. B2, C3, E5)
    await expect(page.getByTestId('slot-B2')).toBeVisible();
    await expect(page.getByTestId('slot-E5')).toBeVisible();

    // Verify legend
    await expect(page.getByText('Free Location (Green + FREE badge)')).toBeVisible();
    await expect(page.getByText('Occupied Location (Red + OCCUPIED badge)')).toBeVisible();
  });

  test('2. Stock Operations: Technician can load a new pallet into an empty location', async ({ page }) => {
    await page.goto('/');

    // Login as technician
    await page.getByTestId('input-username').fill(technicianUser);
    await page.getByTestId('input-password').fill(technicianPass);
    await page.getByTestId('btn-login-submit').click();
    await expect(page.getByTestId('nav-map')).toBeVisible({ timeout: 10000 });

    // Open load modal
    await page.getByTestId('btn-open-load-modal').click();
    await expect(page.getByTestId('load-pallet-modal')).toBeVisible();

    const uniqueId = Math.floor(100000 + Math.random() * 900000);
    const palletNum = `PAL-TEST-${uniqueId}`;
    const barcode = `BC-TEST-${uniqueId}`;

    await page.getByTestId('input-pallet-number').fill(palletNum);
    await page.getByTestId('input-barcode').fill(barcode);
    await page.getByTestId('input-product-name').fill('Industrial IoT Sensors');
    await page.getByTestId('input-quantity').fill('65');

    // Select destination storage location (e.g. B4 or first free)
    await page.getByTestId('select-destination').selectOption({ index: 0 });
    const selectedDest = await page.getByTestId('select-destination').inputValue();

    // Submit load
    await page.getByTestId('btn-submit-load').click();

    // Verify dialog closes and slot updates to occupied
    await expect(page.getByTestId('load-pallet-modal')).toBeHidden({ timeout: 8000 });

    // Assert the target slot now displays the new pallet
    const targetSlot = page.getByTestId(`slot-${selectedDest}`);
    await expect(targetSlot).toContainText(palletNum, { timeout: 10000 });
    await expect(targetSlot).toContainText('OCCUPIED');

    // Click on target slot to view pallet details
    await targetSlot.click();
    const detailModal = page.getByTestId('pallet-detail-modal');
    await expect(detailModal).toBeVisible();
    await expect(detailModal.getByRole('heading', { name: 'Industrial IoT Sensors' })).toBeVisible();
    await expect(detailModal.getByText('65 units')).toBeVisible();

    // Close modal
    await page.getByTestId('btn-close-modal').click();
    await expect(page.getByTestId('pallet-detail-modal')).toBeHidden();
  });

  test('3. Stock Operations: Technician can unload a pallet and free the storage slot', async ({ page }) => {
    await page.goto('/');

    // Login as technician
    await page.getByTestId('input-username').fill(technicianUser);
    await page.getByTestId('input-password').fill(technicianPass);
    await page.getByTestId('btn-login-submit').click();
    await expect(page.getByTestId('nav-map')).toBeVisible({ timeout: 10000 });

    // Click on occupied location B2 (seeded during demo setup)
    const slotB2 = page.getByTestId('slot-B2');
    await slotB2.click();

    // Pallet modal opens
    await expect(page.getByTestId('pallet-detail-modal')).toBeVisible();

    // Click unload trigger
    await page.getByTestId('btn-trigger-unload').click();

    // Confirm unload
    await page.getByTestId('btn-confirm-unload').click();

    // Modal closes and B2 becomes FREE
    await expect(page.getByTestId('pallet-detail-modal')).toBeHidden({ timeout: 8000 });
    await expect(slotB2).toContainText('FREE', { timeout: 10000 });
  });

  test('4. RBAC: Auditor has read-only access and cannot load pallets', async ({ page }) => {
    await page.goto('/');

    // Login as Auditor
    await page.getByTestId('input-username').fill(auditorUser);
    await page.getByTestId('input-password').fill(auditorPass);
    await page.getByTestId('btn-login-submit').click();
    await expect(page.getByTestId('nav-map')).toBeVisible({ timeout: 10000 });

    // Verify "Load Pallet" button is NOT available to Auditor
    await expect(page.getByTestId('btn-open-load-modal')).toBeHidden();
    await expect(page.getByText('Auditor Mode (Read-Only)')).toBeVisible();

    // Verify Auditor cannot access User Admin nav tab
    await expect(page.getByTestId('nav-users')).toBeHidden();
  });

  test('5. Auditor Dashboard: Auditor can inspect 7-day occupancy chart and statistics', async ({ page }) => {
    await page.goto('/');

    // Login as Auditor
    await page.getByTestId('input-username').fill(auditorUser);
    await page.getByTestId('input-password').fill(auditorPass);
    await page.getByTestId('btn-login-submit').click();
    await expect(page.getByTestId('nav-dashboard')).toBeVisible({ timeout: 10000 });

    // Navigate to Auditor Dashboard
    await page.getByTestId('nav-dashboard').click();
    await expect(page.getByTestId('auditor-dashboard-page')).toBeVisible();

    // Verify KPI summary cards
    await expect(page.getByText('Storage Capacity', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Occupied Slots', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Available Slots', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Utilization Rate', { exact: true }).first()).toBeVisible();

    // Verify 7-day occupancy chart
    await expect(page.getByTestId('occupancy-chart')).toBeVisible();

    // Verify audit event ledger
    await expect(page.getByText('Warehouse Audit Event Ledger')).toBeVisible();
  });

  test('6. Shuttle Telemetry: All roles can inspect automated shuttle status', async ({ page }) => {
    await page.goto('/');

    // Login
    await page.getByTestId('input-username').fill(technicianUser);
    await page.getByTestId('input-password').fill(technicianPass);
    await page.getByTestId('btn-login-submit').click();
    await expect(page.getByTestId('nav-shuttle')).toBeVisible({ timeout: 10000 });

    // Navigate to shuttle page
    await page.getByTestId('nav-shuttle').click();
    await expect(page.getByTestId('shuttle-status-page')).toBeVisible();

    // Verify shuttle data
    await expect(page.getByText('SH-001')).toBeVisible();
    await expect(page.getByText('Battery Reserve')).toBeVisible();
    await expect(page.getByText('Autonomous Shuttle Telemetry')).toBeVisible();
  });

});
