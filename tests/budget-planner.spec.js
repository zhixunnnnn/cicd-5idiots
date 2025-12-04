const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.goto('http://127.0.0.1:3000/budgetPlanner');
});

test.describe('Budget Planner - Amount Input Fields', () => {
  test('Should display amount input field for buffer category', async ({ page }) => {
    // Check if buffer category row exists
    const bufferRow = page.locator('[data-category="buffer"]');
    await expect(bufferRow).toBeVisible();

    // Check if amount input field exists for buffer
    const bufferAmountInput = bufferRow.locator('input[type="number"][data-type="amount"]');
    await expect(bufferAmountInput).toBeVisible();
  });

  test('Should update percentage when amount is entered for buffer', async ({ page }) => {
    const bufferRow = page.locator('[data-category="buffer"]');
    const bufferAmountInput = bufferRow.locator('input[type="number"][data-type="amount"]');
    const bufferPercentageInput = bufferRow.locator('input[type="number"][data-type="percentage"]');

    // Set a total budget first (assuming there's a total budget input)
    const totalBudgetInput = page.locator('#totalBudget');
    if (await totalBudgetInput.isVisible()) {
      await totalBudgetInput.fill('10000');
    }

    // Enter amount for buffer
    await bufferAmountInput.fill('1000');

    // Check if percentage is updated (should be 10% for $1000 out of $10000)
    await expect(bufferPercentageInput).toHaveValue('10');
  });

  test('Should enforce minimum 10% for buffer category', async ({ page }) => {
    const bufferRow = page.locator('[data-category="buffer"]');
    const bufferAmountInput = bufferRow.locator('input[type="number"][data-type="amount"]');
    const bufferPercentageInput = bufferRow.locator('input[type="number"][data-type="percentage"]');

    // Set total budget
    const totalBudgetInput = page.locator('#totalBudget');
    if (await totalBudgetInput.isVisible()) {
      await totalBudgetInput.fill('10000');
    }

    // Try to set buffer below minimum (less than 10%)
    await bufferAmountInput.fill('500'); // 5%

    // Should automatically adjust to minimum 10%
    await expect(bufferPercentageInput).toHaveValue('10');
    await expect(bufferAmountInput).toHaveValue('1000');
  });

  test('Should handle invalid input gracefully', async ({ page }) => {
    const bufferRow = page.locator('[data-category="buffer"]');
    const bufferAmountInput = bufferRow.locator('input[type="number"][data-type="amount"]');

    // Enter invalid text
    await bufferAmountInput.fill('invalid');

    // Should remain empty or handle gracefully
    await expect(bufferAmountInput).toHaveValue('');
  });

  test('Should normalize other categories when buffer amount changes', async ({ page }) => {
    // Set total budget
    const totalBudgetInput = page.locator('#totalBudget');
    if (await totalBudgetInput.isVisible()) {
      await totalBudgetInput.fill('10000');
    }

    // Get initial values for other categories (assuming they exist)
    const foodRow = page.locator('[data-category="food"]');
    const foodPercentageInput = foodRow.locator('input[type="number"][data-type="percentage"]');

    // Record initial food percentage
    const initialFoodPercentage = await foodPercentageInput.inputValue();

    // Change buffer amount
    const bufferRow = page.locator('[data-category="buffer"]');
    const bufferAmountInput = bufferRow.locator('input[type="number"][data-type="amount"]');
    await bufferAmountInput.fill('1500'); // 15%

    // Check if food percentage was adjusted (normalized)
    const newFoodPercentage = await foodPercentageInput.inputValue();
    expect(newFoodPercentage).not.toBe(initialFoodPercentage);
  });

  test('Should work with sliders and lock buttons', async ({ page }) => {
    const bufferRow = page.locator('[data-category="buffer"]');
    const bufferAmountInput = bufferRow.locator('input[type="number"][data-type="amount"]');
    const bufferSlider = bufferRow.locator('input[type="range"]');
    const bufferLockButton = bufferRow.locator('button[data-action="lock"]');

    // Set total budget
    const totalBudgetInput = page.locator('#totalBudget');
    if (await totalBudgetInput.isVisible()) {
      await totalBudgetInput.fill('10000');
    }

    // Enter amount
    await bufferAmountInput.fill('1200');

    // Check if slider reflects the change
    if (await bufferSlider.isVisible()) {
      await expect(bufferSlider).toHaveValue('12'); // 12%
    }

    // Test lock functionality if it exists
    if (await bufferLockButton.isVisible()) {
      await bufferLockButton.click();
      // Lock state should be applied
      await expect(bufferLockButton).toHaveAttribute('data-locked', 'true');
    }
  });

  test('Should handle edge case: amount exceeding total budget', async ({ page }) => {
    const bufferRow = page.locator('[data-category="buffer"]');
    const bufferAmountInput = bufferRow.locator('input[type="number"][data-type="amount"]');

    // Set small total budget
    const totalBudgetInput = page.locator('#totalBudget');
    if (await totalBudgetInput.isVisible()) {
      await totalBudgetInput.fill('1000');
    }

    // Try to set buffer amount higher than total
    await bufferAmountInput.fill('1500');

    // Should be capped or handled appropriately
    const finalValue = await bufferAmountInput.inputValue();
    expect(parseFloat(finalValue)).toBeLessThanOrEqual(1000);
  });
});
