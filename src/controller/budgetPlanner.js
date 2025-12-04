const createError = require('http-errors');
const {
    saveTripDetails,
    loadTripDetails,
    saveBudget,
    loadBudget,
    saveExpenses,
    loadExpenses,
    saveCustomCategories,
    loadCustomCategories,
    calculateDailyBudget,
    distributeBudget,
    autoCategorizeExpense,
    checkThresholds,
    knapsackActivitySelection,
    loadActivities,
    formatCurrency,
    convertCurrency,
    normalizePercentages
} = require('../models/budgetPlanner.model');

// Trip Details Controllers
async function saveTripDetailsController(req, res, next) {
    try {
        const tripDetails = req.body;
        if (!tripDetails) {
            return next(createError(400, 'Trip details are required'));
        }

        const result = await saveTripDetails(tripDetails);
        return res.json(result);
    } catch (error) {
        return next(error);
    }
}

async function loadTripDetailsController(req, res, next) {
    try {
        const data = await loadTripDetails();
        return res.json(data);
    } catch (error) {
        return next(error);
    }
}

// Budget Controllers
async function saveBudgetController(req, res, next) {
    try {
        const budget = req.body;
        if (!budget) {
            return next(createError(400, 'Budget data is required'));
        }

        const result = await saveBudget(budget);
        return res.json(result);
    } catch (error) {
        return next(error);
    }
}

async function loadBudgetController(req, res, next) {
    try {
        const data = await loadBudget();
        return res.json(data);
    } catch (error) {
        return next(error);
    }
}

// Expense Controllers
async function saveExpensesController(req, res, next) {
    try {
        const expenses = req.body;
        if (!Array.isArray(expenses)) {
            return next(createError(400, 'Expenses must be an array'));
        }

        const result = await saveExpenses(expenses);
        return res.json(result);
    } catch (error) {
        return next(error);
    }
}

async function loadExpensesController(req, res, next) {
    try {
        const data = await loadExpenses();
        return res.json(data);
    } catch (error) {
        return next(error);
    }
}

// Custom Categories Controllers
async function saveCustomCategoriesController(req, res, next) {
    try {
        const customCategories = req.body;
        if (!Array.isArray(customCategories)) {
            return next(createError(400, 'Custom categories must be an array'));
        }

        const result = await saveCustomCategories(customCategories);
        return res.json(result);
    } catch (error) {
        return next(error);
    }
}

async function loadCustomCategoriesController(req, res, next) {
    try {
        const data = await loadCustomCategories();
        return res.json(data);
    } catch (error) {
        return next(error);
    }
}

// Business Logic Controllers
async function calculateDailyBudgetController(req, res, next) {
    try {
        const { budget, tripDetails } = req.body;
        if (!budget || !tripDetails) {
            return next(createError(400, 'Budget and trip details are required'));
        }

        const dailyBudget = calculateDailyBudget(budget, tripDetails);
        return res.json({ dailyBudget });
    } catch (error) {
        return next(error);
    }
}

async function distributeBudgetController(req, res, next) {
    try {
        const { budget } = req.body;
        if (!budget) {
            return next(createError(400, 'Budget data is required'));
        }

        const categories = distributeBudget(budget);
        return res.json({ categories });
    } catch (error) {
        return next(error);
    }
}

async function autoCategorizeExpenseController(req, res, next) {
    try {
        const { description } = req.body;
        if (!description) {
            return next(createError(400, 'Description is required'));
        }

        const category = autoCategorizeExpense(description);
        return res.json({ category });
    } catch (error) {
        return next(error);
    }
}

async function checkThresholdsController(req, res, next) {
    try {
        const { budget, expenses } = req.body;
        if (!budget || !expenses) {
            return next(createError(400, 'Budget and expenses are required'));
        }

        const alerts = checkThresholds(budget, expenses);
        return res.json({ alerts });
    } catch (error) {
        return next(error);
    }
}

async function knapsackActivitySelectionController(req, res, next) {
    try {
        const { activities, budget } = req.body;
        if (!activities || budget === undefined) {
            return next(createError(400, 'Activities and budget are required'));
        }

        const selectedIds = knapsackActivitySelection(activities, budget);
        return res.json({ selectedIds });
    } catch (error) {
        return next(error);
    }
}

async function loadActivitiesController(req, res, next) {
    try {
        const { tripDetails } = req.body;
        if (!tripDetails) {
            return next(createError(400, 'Trip details are required'));
        }

        const activities = loadActivities(tripDetails);
        return res.json({ activities });
    } catch (error) {
        return next(error);
    }
}

// Utility Controllers
async function formatCurrencyController(req, res, next) {
    try {
        const { amount, currency } = req.body;
        if (amount === undefined) {
            return next(createError(400, 'Amount is required'));
        }

        const formatted = formatCurrency(amount, currency);
        return res.json({ formatted });
    } catch (error) {
        return next(error);
    }
}

async function convertCurrencyController(req, res, next) {
    try {
        const { amount, fromCurrency, toCurrency } = req.body;
        if (amount === undefined || !fromCurrency || !toCurrency) {
            return next(createError(400, 'Amount, fromCurrency, and toCurrency are required'));
        }

        const converted = convertCurrency(amount, fromCurrency, toCurrency);
        return res.json({ converted });
    } catch (error) {
        return next(error);
    }
}

async function normalizePercentagesController(req, res, next) {
    try {
        const { budget, changedKey } = req.body;
        if (!budget || !changedKey) {
            return next(createError(400, 'Budget and changedKey are required'));
        }

        const categories = normalizePercentages(budget, changedKey);
        return res.json({ categories });
    } catch (error) {
        return next(error);
    }
}

module.exports = {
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
};
