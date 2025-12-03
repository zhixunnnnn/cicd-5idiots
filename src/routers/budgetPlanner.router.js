const express = require('express');
const router = express.Router();

const {
    saveTripDetailsController,
    loadTripDetailsController,
    saveBudgetController,
    loadBudgetController,
    saveExpensesController,
    loadExpensesController,
    saveCustomCategoriesController,
    loadCustomCategoriesController,
    calculateDailyBudgetController,
    distributeBudgetController,
    autoCategorizeExpenseController,
    checkThresholdsController,
    knapsackActivitySelectionController,
    loadActivitiesController,
    formatCurrencyController,
    convertCurrencyController,
    normalizePercentagesController
} = require('../controller/budgetPlanner');

// Trip Details Routes
router.post('/trip-details', saveTripDetailsController);
router.get('/trip-details', loadTripDetailsController);

// Budget Routes
router.post('/budget', saveBudgetController);
router.get('/budget', loadBudgetController);

// Expense Routes
router.post('/expenses', saveExpensesController);
router.get('/expenses', loadExpensesController);

// Custom Categories Routes
router.post('/custom-categories', saveCustomCategoriesController);
router.get('/custom-categories', loadCustomCategoriesController);

// Business Logic Routes
router.post('/calculate-daily-budget', calculateDailyBudgetController);
router.post('/distribute-budget', distributeBudgetController);
router.post('/auto-categorize-expense', autoCategorizeExpenseController);
router.post('/check-thresholds', checkThresholdsController);
router.post('/knapsack-activity-selection', knapsackActivitySelectionController);
router.post('/load-activities', loadActivitiesController);

// Utility Routes
router.post('/format-currency', formatCurrencyController);
router.post('/convert-currency', convertCurrencyController);
router.post('/normalize-percentages', normalizePercentagesController);

module.exports = router;
