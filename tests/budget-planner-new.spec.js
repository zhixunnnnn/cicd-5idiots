const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.goto('http://127.0.0.1:3000/budgetPlanner/budgetMain.html');
});

test.describe('Budget Planner - Updated Category Layout', () => {
  test('Should display all category cards with consistent layout', async ({ page }) => {
    // Check if all category rows exist
    const categories = ['accom', 'food', 'shop', 'attr', 'trans', 'buffer', 'others'];
    for (const category of categories) {
      const categoryRow = page.locator(`[data-category="${category}"]`);
      await expect(categoryRow).toBeVisible();
    }
  });
oka
  test('Should display percentage values for all categories', async ({ page }) => {
    const categories = ['accom', 'food', 'shop', 'attr', 'trans', 'buffer', 'others'];
    for (const category of categories) {
      const percentageEl = page.locator(`#${category}Value`);
      await expect(percentageEl).toBeVisible();
      const percentageText = await percentageEl.textContent();
      expect(percentageText).toMatch(/\d+%/);
    }
  });

  test('Should display amount values for all categories', async ({ page }) => {
    const categories = ['accom', 'food', 'shop', 'attr', 'trans', 'buffer', 'others'];
    for (const category of categories) {
      const amountEl = page.locator(`#${category}Amount`);
      await expect(amountEl).toBeVisible();
      const amountText = await amountEl.textContent();
      expect(amountText).toMatch(/S\$ \d+\.\d{2}/);
    }
  });

  test('Should have functional sliders for all categories', async ({ page }) => {
    const categories = ['accom', 'food', 'shop', 'attr', 'trans', 'buffer', 'others'];
    for (const category of categories) {
      const slider = page.locator(`#${category}Input`);
      await expect(slider).toBeVisible();
      expect(await slider.getAttribute('type')).toBe('range');
    }
  });

  test('Should have lock buttons for all categories', async ({ page }) => {
    const categories = ['accom', 'food', 'shop', 'attr', 'trans', 'buffer', 'others'];
    for (const category of categories) {
      const lockBtn = page.locator(`#${category}LockBtn`);
      await expect(lockBtn).toBeVisible();
    }
  });

  test('Should have edit buttons for all categories', async ({ page }) => {
    const categories = ['accom', 'food', 'shop', 'attr', 'trans', 'buffer', 'others'];
    for (const category of categories) {
      const editBtn = page.locator(`#${category}EditBtn`);
      await expect(editBtn).toBeVisible();
    }
  });

  test('Should update percentages and amounts when slider is moved', async ({ page }) => {
    // Set total budget first
    const totalBudgetInput = page.locator('#totalBudget');
    await totalBudgetInput.fill('10000');

    // Get initial food values
    const foodPercentageEl = page.locator('#foodValue');
    const foodAmountEl = page.locator('#foodAmount');
    const initialPercentage = await foodPercentageEl.textContent();
    const initialAmount = await foodAmountEl.textContent();

    // Move food slider
    const foodSlider = page.locator('#foodInput');
    await foodSlider.fill('30'); // Set to 30%

    // Wait for updates
    await page.waitForTimeout(100);

    // Check if values updated
    const newPercentage = await foodPercentageEl.textContent();
    const newAmount = await foodAmountEl.textContent();

    expect(newPercentage).toBe('30%');
    expect(newAmount).toBe('S$ 3,000.00');
  });

  test('Should normalize percentages when one category changes', async ({ page }) => {
    // Set total budget
    const totalBudgetInput = page.locator('#totalBudget');
    await totalBudgetInput.fill('10000');

    // Get initial values for multiple categories
    const foodPercentageEl = page.locator('#foodValue');
    const shopPercentageEl = page.locator('#shopValue');
    const attrPercentageEl = page.locator('#attrValue');

    const initialFood = await foodPercentageEl.textContent();
    const initialShop = await shopPercentageEl.textContent();
    const initialAttr = await attrPercentageEl.textContent();

    // Change accommodation percentage
    const accomSlider = page.locator('#accomInput');
    await accomSlider.fill('40'); // Increase from 30% to 40%

    // Wait for normalization
    await page.waitForTimeout(100);

    // Check that other categories were adjusted
    const newFood = await foodPercentageEl.textContent();
    const newShop = await shopPercentageEl.textContent();
    const newAttr = await attrPercentageEl.textContent();

    // At least one should have changed
    const changed = (newFood !== initialFood) || (newShop !== initialShop) || (newAttr !== initialAttr);
    expect(changed).toBe(true);
  });

  test('Should toggle lock state when lock button is clicked', async ({ page }) => {
    const foodLockBtn = page.locator('#foodLockBtn');

    // Initial state should be unlocked
    await expect(foodLockBtn).toHaveText('Lock');

    // Click to lock
    await foodLockBtn.click();
    await expect(foodLockBtn).toHaveText('Unlock');
    await expect(foodLockBtn).toHaveClass(/locked/);

    // Click to unlock
    await foodLockBtn.click();
    await expect(foodLockBtn).toHaveText('Lock');
    await expect(foodLockBtn).not.toHaveClass(/locked/);
  });

  test('Should open modal when edit button is clicked', async ({ page }) => {
    const foodEditBtn = page.locator('#foodEditBtn');
    await foodEditBtn.click();

    const modal = page.locator('#amountModal');
    await expect(modal).toBeVisible();

    // Close modal
    const cancelBtn = page.locator('#modalCancelBtn');
    await cancelBtn.click();
    await expect(modal).not.toBeVisible();
  });

  test('Should enforce buffer minimum of 10%', async ({ page }) => {
    // Set total budget
    const totalBudgetInput = page.locator('#totalBudget');
    await totalBudgetInput.fill('10000');

    // Try to set buffer below minimum
    const bufferSlider = page.locator('#bufferInput');
    await bufferSlider.fill('5'); // Try 5%

    // Wait for adjustment
    await page.waitForTimeout(100);

    // Should be adjusted to minimum 10%
    const bufferPercentageEl = page.locator('#bufferValue');
    const finalPercentage = await bufferPercentageEl.textContent();
    expect(finalPercentage).toBe('10%');
  });
});
