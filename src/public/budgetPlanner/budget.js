// --- Global State ---
let state = {
    tripDetails: {
        days: 7,
        destination: '',
        travelers: 2,
        travelStyle: 'normal'
    },
    budget: {
        total: 5000,
        currency: 'SGD',
        dailyBudget: 0,
        categories: {
            accom: { percentage: 30, amount: 0, color: '#4299e1', label: 'Accommodation' },
            food: { percentage: 25, amount: 0, color: '#f6ad55', label: 'Food' },
            shop: { percentage: 15, amount: 0, color: '#9f7aea', label: 'Shopping' },
            attr: { percentage: 15, amount: 0, color: '#fc8181', label: 'Attractions' },
            trans: { percentage: 10, amount: 0, color: '#48bb78', label: 'Transport' },
            buffer: { percentage: 15, amount: 0, color: '#cbd5e0', label: 'Emergency Buffer' }
        }
    },
    expenses: [],
    activities: [],
    selectedActivities: [],
    alerts: []
};

let chart = null;
let exchangeRates = {};

<<<<<<< Updated upstream
// --- Utility Functions ---
const formatCurrency = (amount, currency = state.budget.currency) => {
    const symbols = {
        SGD: 'S$', USD: '$', EUR: '€', GBP: '£', JPY: '¥', AUD: 'A$', CNY: '¥', MYR: 'RM'
    };
    return `${symbols[currency] || currency} ${amount.toFixed(2)}`;
};

const saveToLocalStorage = () => {
    localStorage.setItem('budgetPlannerState', JSON.stringify(state));
};

const loadFromLocalStorage = () => {
    const saved = localStorage.getItem('budgetPlannerState');
    if (saved) {
        state = { ...state, ...JSON.parse(saved) };
    }
};

// --- Currency Conversion ---
async function fetchExchangeRates() {
    try {
        const response = await fetch('https://api.exchangerate-api.com/v4/latest/SGD');
        const data = await response.json();
        exchangeRates = data.rates;
    } catch (error) {
        console.warn('Failed to fetch exchange rates, using fallback rates');
        exchangeRates = {
            SGD: 1, USD: 0.74, EUR: 0.68, GBP: 0.59, JPY: 107.5, AUD: 1.08, CNY: 5.2, MYR: 3.08
=======
// --- Model: Handles data, state, and business logic ---
class BudgetModel {
    constructor() {
        this.state = {
            tripDetails: {
                days: 7,
                destination: '',
                travelers: 2,
                travelStyle: 'normal'
            },
            budget: {
                total: 5000,
                currency: 'SGD',
                dailyBudget: 0,
            categories: {
                    accom: { percentage: 30, amount: 0, color: '#4299e1', label: 'Accommodation', locked: false },
                    food: { percentage: 25, amount: 0, color: '#f6ad55', label: 'Food', locked: false },
                    shop: { percentage: 15, amount: 0, color: '#9f7aea', label: 'Shopping', locked: false },
                    attr: { percentage: 15, amount: 0, color: '#fc8181', label: 'Attractions', locked: false },
                    trans: { percentage: 10, amount: 0, color: '#48bb78', label: 'Transport', locked: false },
                    buffer: { percentage: 15, amount: 0, color: '#cbd5e0', label: 'Emergency Buffer', locked: false },
                    others: { percentage: 0, amount: 0, color: '#a0aec0', label: 'Others', locked: false }
                }
            },
            expenses: [],
            activities: [],
            selectedActivities: [],
            alerts: [],
            customCategories: [],
            tripSummary: {
                totalBudget: 0,
                totalSpent: 0,
                remaining: 0,
                dailyAverage: 0,
                duration: 0,
                travelers: 0,
                currency: 'SGD'
            }
>>>>>>> Stashed changes
        };
    }
}

function convertCurrency(amount, fromCurrency, toCurrency) {
    if (fromCurrency === toCurrency) return amount;
    const amountInSGD = amount / exchangeRates[fromCurrency];
    return amountInSGD * exchangeRates[toCurrency];
}

// --- Daily Budget Allocation Algorithm ---
function calculateDailyBudget() {
    const { total, categories } = state.budget;
    const { days, travelers } = state.tripDetails;

    // Base daily budget (excluding buffer)
    const allocatedBudget = Object.keys(categories)
        .filter(key => key !== 'buffer')
        .reduce((sum, key) => sum + (total * categories[key].percentage / 100), 0);

    const dailyBudget = allocatedBudget / days / travelers;
    state.budget.dailyBudget = dailyBudget;

    return dailyBudget;
}

// --- Budget Distribution ---
function distributeBudget() {
    const { total, categories } = state.budget;

    Object.keys(categories).forEach(key => {
        categories[key].amount = total * categories[key].percentage / 100;
    });
}

// --- Auto-Categorization Algorithm ---
function autoCategorizeExpense(description) {
    const desc = description.toLowerCase();

    const keywords = {
        accommodation: ['hotel', 'hostel', 'airbnb', 'bnb', 'stay', 'room', 'lodging'],
        food: ['restaurant', 'food', 'meal', 'lunch', 'dinner', 'breakfast', 'cafe', 'eat'],
        shopping: ['shop', 'mall', 'store', 'buy', 'purchase', 'gift', 'souvenir'],
        attractions: ['museum', 'park', 'tour', 'ticket', 'show', 'attraction', 'sightseeing'],
        transport: ['taxi', 'uber', 'bus', 'train', 'flight', 'metro', 'subway', 'transport']
    };

    for (const [category, words] of Object.entries(keywords)) {
        if (words.some(word => desc.includes(word))) {
            return category;
        }
    }

    return 'other';
}

// --- Threshold Alerts System ---
function checkThresholds() {
    const alerts = [];
    const { categories, total } = state.budget;
    const totalSpent = state.expenses.reduce((sum, exp) => sum + exp.amount, 0);

    // Budget utilization alerts
    Object.keys(categories).forEach(key => {
        const category = categories[key];
        const spentInCategory = state.expenses
            .filter(exp => exp.category === key)
            .reduce((sum, exp) => sum + exp.amount, 0);

        const utilization = (spentInCategory / category.amount) * 100;

        if (utilization > 90) {
            alerts.push({
                type: 'error',
                message: `${category.label} budget is ${utilization.toFixed(1)}% used. Consider reducing spending.`
            });
        } else if (utilization > 75) {
            alerts.push({
                type: 'warning',
                message: `${category.label} budget is ${utilization.toFixed(1)}% used.`
            });
        }
    });

    // Daily budget alerts
    const today = new Date().toDateString();
    const spentToday = state.expenses
        .filter(exp => new Date(exp.date).toDateString() === today)
        .reduce((sum, exp) => sum + exp.amount, 0);

    if (spentToday > state.budget.dailyBudget * 1.2) {
        alerts.push({
            type: 'warning',
            message: `You've spent ${formatCurrency(spentToday)} today, exceeding your daily budget by ${(spentToday / state.budget.dailyBudget * 100 - 100).toFixed(1)}%.`
        });
    }

    // Overall budget alerts
    const remainingBudget = total - totalSpent;
    if (remainingBudget < total * 0.1) {
        alerts.push({
            type: 'error',
            message: `Only ${formatCurrency(remainingBudget)} remaining in total budget.`
        });
    }

    state.alerts = alerts;
    updateAlertsDisplay();
}

// --- Knapsack Algorithm for Activity Selection ---
function knapsackActivitySelection(activities, budget) {
    const n = activities.length;
    const dp = Array(n + 1).fill().map(() => Array(budget + 1).fill(0));
    const selected = Array(n + 1).fill().map(() => Array(budget + 1).fill([]));

    for (let i = 1; i <= n; i++) {
        const activity = activities[i - 1];
        for (let w = 0; w <= budget; w++) {
            if (activity.cost <= w) {
                const include = dp[i - 1][w - activity.cost] + activity.value;
                const exclude = dp[i - 1][w];

                if (include > exclude) {
                    dp[i][w] = include;
                    selected[i][w] = [...selected[i - 1][w - activity.cost], activity.id];
                } else {
                    dp[i][w] = exclude;
                    selected[i][w] = [...selected[i - 1][w]];
                }
            } else {
                dp[i][w] = dp[i - 1][w];
                selected[i][w] = [...selected[i - 1][w]];
            }
        }
    }

    return selected[n][budget];
}

// --- UI Update Functions ---
function updateChart() {
    const ctx = document.getElementById('budgetChart').getContext('2d');
    const data = Object.values(state.budget.categories);

    if (chart) {
        chart.data.datasets[0].data = data.map(c => c.amount);
        chart.update();
    } else {
        chart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: data.map(c => c.label),
                datasets: [{
                    data: data.map(c => c.amount),
                    backgroundColor: data.map(c => c.color),
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { padding: 15, font: { size: 12 } }
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                const label = context.label || '';
                                const value = context.parsed || 0;
                                const amount = value.toFixed(2);
                                return `${label}: ${formatCurrency(parseFloat(amount))}`;
                            }
                        }
                    }
                }
            }
        });
    }
}

function updateDisplays() {
    const { budget, tripDetails } = state;

    // Update daily budget
    document.getElementById('dailyBudget').textContent = formatCurrency(calculateDailyBudget());

    // Update category displays
    Object.keys(budget.categories).forEach(key => {
        const cat = budget.categories[key];
        document.getElementById(key + 'Value').textContent = cat.percentage + '%';
        document.getElementById(key + 'Amount').textContent = formatCurrency(cat.amount);
    });

    // Update summary
    const totalSpent = state.expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const today = new Date().toDateString();
    const spentToday = state.expenses
        .filter(exp => new Date(exp.date).toDateString() === today)
        .reduce((sum, exp) => sum + exp.amount, 0);

    document.getElementById('spentToday').textContent = formatCurrency(spentToday);
    document.getElementById('totalSpent').textContent = formatCurrency(totalSpent);
    document.getElementById('remainingBudget').textContent = formatCurrency(budget.total - totalSpent) + ' remaining';

    document.getElementById('summaryTotal').textContent = formatCurrency(budget.total);
    document.getElementById('summaryAllocated').textContent = formatCurrency(
        Object.keys(budget.categories)
            .filter(key => key !== 'buffer')
            .reduce((sum, key) => sum + budget.categories[key].amount, 0)
    );
    document.getElementById('summaryBuffer').textContent = formatCurrency(budget.categories.buffer.amount);

    updateChart();
    checkThresholds();
}

function updateExpensesDisplay() {
    const container = document.getElementById('expensesList');
    container.innerHTML = '';

    state.expenses.slice(-10).reverse().forEach(expense => {
        const item = document.createElement('div');
        item.className = 'expense-item';
        item.innerHTML = `
            <div>
                <div class="description">${expense.description}</div>
                <div class="category">${expense.category}</div>
            </div>
            <div class="amount">${formatCurrency(expense.amount)}</div>
        `;
        container.appendChild(item);
    });
}

function updateAlertsDisplay() {
    const container = document.getElementById('alertsContainer');
    container.innerHTML = '';

    state.alerts.forEach(alert => {
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${alert.type}`;
        alertDiv.textContent = alert.message;
        container.appendChild(alertDiv);
    });
}

function loadActivities() {
    // Sample activities based on destination
    const activitiesByDestination = {
        tokyo: [
            { id: 1, name: 'Tokyo Skytree', cost: 20, value: 85, category: 'attractions', description: 'Iconic tower with panoramic views' },
            { id: 2, name: 'Senso-ji Temple', cost: 0, value: 70, category: 'attractions', description: 'Ancient Buddhist temple in Asakusa' },
            { id: 3, name: 'Shibuya Crossing', cost: 0, value: 60, category: 'attractions', description: 'World-famous pedestrian scramble' },
            { id: 4, name: 'Tsukiji Fish Market', cost: 15, value: 75, category: 'food', description: 'Fresh seafood and sushi experience' },
            { id: 5, name: 'Ginza Shopping', cost: 50, value: 80, category: 'shopping', description: 'Luxury shopping district' },
            { id: 6, name: 'Shinjuku Gyoen Park', cost: 5, value: 65, category: 'attractions', description: 'Beautiful national garden' }
        ],
        paris: [
            { id: 1, name: 'Eiffel Tower', cost: 30, value: 95, category: 'attractions', description: 'Iconic iron lattice tower' },
            { id: 2, name: 'Louvre Museum', cost: 17, value: 90, category: 'attractions', description: 'World\'s largest art museum' },
            { id: 3, name: 'Seine River Cruise', cost: 15, value: 80, category: 'attractions', description: 'Scenic boat tour' },
            { id: 4, name: 'Montmartre District', cost: 0, value: 75, category: 'attractions', description: 'Artistic hilltop neighborhood' },
            { id: 5, name: 'Champs-Élysées', cost: 0, value: 70, category: 'shopping', description: 'Famous avenue for shopping' },
            { id: 6, name: 'Palace of Versailles', cost: 20, value: 85, category: 'attractions', description: 'Opulent royal residence' }
        ],
        default: [
            { id: 1, name: 'City Museum', cost: 15, value: 75, category: 'attractions', description: 'Local history and culture' },
            { id: 2, name: 'Central Park Visit', cost: 0, value: 60, category: 'attractions', description: 'Relax in the city\'s green space' },
            { id: 3, name: 'Local Food Tour', cost: 25, value: 80, category: 'food', description: 'Taste authentic local cuisine' },
            { id: 4, name: 'Market Shopping', cost: 20, value: 70, category: 'shopping', description: 'Browse local markets' },
            { id: 5, name: 'Bus Tour', cost: 30, value: 85, category: 'attractions', description: 'See all major sights' },
            { id: 6, name: 'Night Market', cost: 10, value: 65, category: 'food', description: 'Evening street food experience' }
        ]
    };

    const destination = state.tripDetails.destination || 'default';
    state.activities = activitiesByDestination[destination] || activitiesByDestination.default;
    updateActivitiesDisplay();
}

function updateActivitiesDisplay(filter = 'all') {
    const container = document.getElementById('activitiesGrid');
    container.innerHTML = '';

    let filteredActivities = state.activities;

    if (filter !== 'all') {
        const costRanges = {
            free: [0, 0],
            budget: [1, 20],
            premium: [21, Infinity]
        };
        const [min, max] = costRanges[filter];
        filteredActivities = state.activities.filter(a => a.cost >= min && a.cost <= max);
    }

    filteredActivities.forEach(activity => {
        const card = document.createElement('div');
        card.className = `activity-card ${state.selectedActivities.includes(activity.id) ? 'selected' : ''}`;
        card.onclick = () => toggleActivity(activity.id);

        const budgetLevel = activity.cost === 0 ? 'low' :
                           activity.cost <= 20 ? 'medium' : 'high';

        card.innerHTML = `
            <h3>${activity.name}</h3>
            <p>${activity.description}</p>
            <div class="flex justify-between items-center mt-3">
                <span class="price-tag">${formatCurrency(activity.cost)}</span>
                <span class="budget-level budget-${budgetLevel}">${budgetLevel}</span>
            </div>
        `;

        container.appendChild(card);
    });

    updateActivitySummary();
}

function updateActivitySummary() {
    const selected = state.activities.filter(a => state.selectedActivities.includes(a.id));
    const totalCost = selected.reduce((sum, a) => sum + a.cost, 0);
    const budget = state.budget.categories.attr.amount;

    document.getElementById('selectedCount').textContent = selected.length;
    document.getElementById('selectedCost').textContent = formatCurrency(totalCost);
    document.getElementById('budgetRemaining').textContent = formatCurrency(Math.max(0, budget - totalCost));
}

// --- Event Handlers ---
function toggleActivity(activityId) {
    const index = state.selectedActivities.indexOf(activityId);
    if (index > -1) {
        state.selectedActivities.splice(index, 1);
    } else {
        state.selectedActivities.push(activityId);
    }
    updateActivitiesDisplay(document.querySelector('.activity-filter.active').dataset.filter);
}

function normalizePercentages(changedKey) {
    const keys = Object.keys(state.budget.categories);
    let total = keys.reduce((s, k) => s + state.budget.categories[k].percentage, 0);

    const minPercents = { accom: 0, food: 0, shop: 0, attr: 0, trans: 0, buffer: 10 };
    const maxPercent = 100;

    if (Math.abs(total - 100) < 0.0001) {
        keys.forEach(k => {
            if (document.getElementById(k + 'Slider')) {
                document.getElementById(k + 'Slider').value = String(Math.round(state.budget.categories[k].percentage));
            }
        });
        distributeBudget();
        updateDisplays();
        return;
    }

    if (total > 100) {
        let excess = total - 100;
        const otherKeys = keys.filter(k => k !== changedKey);
        let reducible = otherKeys.reduce((sum, k) => sum + Math.max(0, state.budget.categories[k].percentage - (minPercents[k] || 0)), 0);

        if (reducible <= 0) {
            state.budget.categories[changedKey].percentage = Math.max((minPercents[changedKey] || 0), state.budget.categories[changedKey].percentage - excess);
        } else {
            otherKeys.forEach(k => {
                const avail = Math.max(0, state.budget.categories[k].percentage - (minPercents[k] || 0));
                const reduction = (avail / reducible) * excess;
                state.budget.categories[k].percentage = Math.max((minPercents[k] || 0), state.budget.categories[k].percentage - reduction);
            });
        }
    } else if (total < 100) {
        let deficit = 100 - total;
        const otherKeys = keys.filter(k => k !== changedKey);
        let increasable = otherKeys.reduce((sum, k) => sum + Math.max(0, maxPercent - state.budget.categories[k].percentage), 0);

        if (increasable <= 0) {
            state.budget.categories[changedKey].percentage = Math.min(maxPercent, state.budget.categories[changedKey].percentage + deficit);
        } else {
            otherKeys.forEach(k => {
                const cap = Math.max(0, maxPercent - state.budget.categories[k].percentage);
                const addition = (cap / increasable) * deficit;
                state.budget.categories[k].percentage = Math.min(maxPercent, state.budget.categories[k].percentage + addition);
            });
        }
    }

<<<<<<< Updated upstream
    keys.forEach(k => { state.budget.categories[k].percentage = Math.round(state.budget.categories[k].percentage * 100) / 100; });
    let finalTotal = keys.reduce((s, k) => s + state.budget.categories[k].percentage, 0);
    const diff = Math.round((100 - finalTotal) * 100) / 100;
    if (Math.abs(diff) >= 0.01) {
        const targetKey = keys.find(k => k !== changedKey) || changedKey;
        state.budget.categories[targetKey].percentage = Math.min(maxPercent, Math.max((minPercents[targetKey] || 0), state.budget.categories[targetKey].percentage + diff));
=======
    updateDisplays() {
        const { budget, tripDetails } = this.model.state;

        document.getElementById('dailyBudget').textContent = this.model.formatCurrency(this.model.calculateDailyBudget());

        Object.keys(budget.categories).forEach(key => {
            const cat = budget.categories[key];
            document.getElementById(key + 'Value').textContent = cat.percentage + '%';
            document.getElementById(key + 'Amount').textContent = this.model.formatCurrency(cat.amount);
            const input = document.getElementById(key + 'Input');
            if (input) {
                input.value = cat.percentage;
                input.disabled = cat.locked;
            }
        });

        const totalSpent = this.model.state.expenses.reduce((sum, exp) => sum + exp.amount, 0);
        const today = new Date().toDateString();
        const spentToday = this.model.state.expenses
            .filter(exp => new Date(exp.date).toDateString() === today)
            .reduce((sum, exp) => sum + exp.amount, 0);

        document.getElementById('spentToday').textContent = this.model.formatCurrency(spentToday);
        document.getElementById('totalSpent').textContent = this.model.formatCurrency(totalSpent);
        document.getElementById('remainingBudget').textContent = this.model.formatCurrency(budget.total - totalSpent) + ' remaining';

        document.getElementById('summaryTotal').textContent = this.model.formatCurrency(budget.total);
        document.getElementById('summaryAllocated').textContent = this.model.formatCurrency(
            Object.keys(budget.categories)
                .filter(key => key !== 'buffer')
                .reduce((sum, key) => sum + budget.categories[key].amount, 0)
        );
        document.getElementById('summaryBuffer').textContent = this.model.formatCurrency(budget.categories.buffer.amount);

        this.updateChart();
        this.model.checkThresholds();
        this.updateAlertsDisplay();
>>>>>>> Stashed changes
    }

    keys.forEach(k => {
        if (document.getElementById(k + 'Slider')) {
            document.getElementById(k + 'Slider').value = String(Math.round(state.budget.categories[k].percentage));
        }
    });

    distributeBudget();
    updateDisplays();
}

// --- Event Listeners Setup ---
function setupEventListeners() {
    // Trip details
    document.getElementById('tripDays').addEventListener('input', (e) => {
        state.tripDetails.days = parseInt(e.target.value) || 7;
        updateDisplays();
        saveToLocalStorage();
    });

    document.getElementById('destination').addEventListener('change', (e) => {
        state.tripDetails.destination = e.target.value;
        loadActivities();
        saveToLocalStorage();
    });

    document.getElementById('travelers').addEventListener('input', (e) => {
        state.tripDetails.travelers = parseInt(e.target.value) || 2;
        updateDisplays();
        saveToLocalStorage();
    });

    document.getElementById('travelStyle').addEventListener('change', (e) => {
        state.tripDetails.travelStyle = e.target.value;
        // Adjust percentages based on travel style
        const adjustments = {
            budget: { accom: 25, food: 30, shop: 10, attr: 10, trans: 15, buffer: 10 },
            normal: { accom: 30, food: 25, shop: 15, attr: 15, trans: 10, buffer: 5 },
            luxury: { accom: 40, food: 20, shop: 20, attr: 10, trans: 5, buffer: 5 }
        };

        if (adjustments[e.target.value]) {
            Object.keys(adjustments[e.target.value]).forEach(key => {
                state.budget.categories[key].percentage = adjustments[e.target.value][key];
            });
            distributeBudget();
            updateDisplays();
        }
        saveToLocalStorage();
    });

    // Budget inputs
    document.getElementById('totalBudget').addEventListener('input', (e) => {
        state.budget.total = parseFloat(e.target.value) || 0;
        distributeBudget();
        updateDisplays();
        saveToLocalStorage();
    });

    document.getElementById('currency').addEventListener('change', async (e) => {
        const newCurrency = e.target.value;
        if (newCurrency !== state.budget.currency) {
            const converted = convertCurrency(state.budget.total, state.budget.currency, newCurrency);
            state.budget.total = converted;
            state.budget.currency = newCurrency;
            document.getElementById('totalBudget').value = converted;
            distributeBudget();
            updateDisplays();
            saveToLocalStorage();
        }
    });

    // Category sliders
    Object.keys(state.budget.categories).forEach(key => {
        const slider = document.getElementById(key + 'Slider');
        if (slider) {
            slider.addEventListener('input', (e) => {
                const newVal = parseFloat(e.target.value) || 0;
                const minP = key === 'buffer' ? 10 : 0;
                const clamped = Math.max(minP, Math.min(100, newVal));
                state.budget.categories[key].percentage = clamped;
                normalizePercentages(key);
                saveToLocalStorage();
            });
        }
    });

    // Expense tracking
    document.getElementById('addExpenseBtn').addEventListener('click', () => {
        const description = document.getElementById('expenseDescription').value.trim();
        const amount = parseFloat(document.getElementById('expenseAmount').value);
        let category = document.getElementById('expenseCategory').value;

        if (!description || isNaN(amount) || amount <= 0) return;

        if (category === '') {
            category = autoCategorizeExpense(description);
        }

        const expense = {
            id: Date.now(),
            description,
            amount,
            category,
            date: new Date().toISOString()
        };

        state.expenses.push(expense);

        // Clear form
        document.getElementById('expenseDescription').value = '';
        document.getElementById('expenseAmount').value = '';
        document.getElementById('expenseCategory').value = '';

        updateExpensesDisplay();
        updateDisplays();
        saveToLocalStorage();
    });

    // Activity filters
    document.querySelectorAll('.activity-filter').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.activity-filter').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            updateActivitiesDisplay(e.target.dataset.filter);
        });
    });

    // Optimize activities
    document.getElementById('optimizeActivitiesBtn').addEventListener('click', () => {
        const budget = state.budget.categories.attr.amount;
        const selectedIds = knapsackActivitySelection(state.activities, Math.floor(budget));
        state.selectedActivities = selectedIds;
        updateActivitiesDisplay(document.querySelector('.activity-filter.active').dataset.filter);
    });
}

// --- Scroll Reveal Animation ---
function setupScrollReveal() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed');
            }
        });
    }, { threshold: 0.1 });

<<<<<<< Updated upstream
    document.querySelectorAll('.scroll-reveal').forEach(el => observer.observe(el));
=======
        // Category sliders and buttons
        Object.keys(this.model.state.budget.categories).forEach(key => {
            const input = document.getElementById(key + 'Input');
            const lockBtn = document.getElementById(key + 'LockBtn');
            const editBtn = document.getElementById(key + 'EditBtn');

            if (input) {
                input.addEventListener('input', (e) => {
                    if (this.model.state.budget.categories[key].locked) return;
                    const newVal = parseFloat(e.target.value) || 0;
                    const minP = key === 'buffer' ? 10 : 0;
                    const clamped = Math.max(minP, Math.min(100, newVal));
                    this.model.state.budget.categories[key].percentage = clamped;
                    this.model.normalizePercentages(key);
                    this.view.updateDisplays();
                    this.model.saveToLocalStorage();
                    this.model.saveBudget();
                });
            }

            if (lockBtn) {
                lockBtn.addEventListener('click', () => {
                    this.model.state.budget.categories[key].locked = !this.model.state.budget.categories[key].locked;
                    lockBtn.textContent = this.model.state.budget.categories[key].locked ? 'Unlock' : 'Lock';
                    lockBtn.classList.toggle('bg-navy', !this.model.state.budget.categories[key].locked);
                    lockBtn.classList.toggle('bg-red-500', this.model.state.budget.categories[key].locked);
                    input.disabled = this.model.state.budget.categories[key].locked;
                    this.model.saveToLocalStorage();
                });
            }

            if (editBtn) {
                editBtn.addEventListener('click', () => {
                    const newPercentage = prompt(`Enter new percentage for ${this.model.state.budget.categories[key].label}:`, this.model.state.budget.categories[key].percentage);
                    if (newPercentage !== null && !isNaN(parseFloat(newPercentage))) {
                        const val = parseFloat(newPercentage);
                        const minP = key === 'buffer' ? 10 : 0;
                        const clamped = Math.max(minP, Math.min(100, val));
                        this.model.state.budget.categories[key].percentage = clamped;
                        this.model.normalizePercentages(key);
                        this.view.updateDisplays();
                        this.model.saveToLocalStorage();
                        this.model.saveBudget();
                    }
                });
            }
        });

        // Expense tracking
        document.getElementById('addExpenseBtn').addEventListener('click', () => {
            const description = document.getElementById('expenseDescription').value.trim();
            const amount = parseFloat(document.getElementById('expenseAmount').value);
            let category = document.getElementById('expenseCategory').value;
            const currency = document.getElementById('expenseCurrency').value || this.model.state.budget.currency;
            const notes = document.getElementById('expenseNotes').value.trim();
            const tags = document.getElementById('expenseTags').value.trim();

            if (!description || isNaN(amount) || amount <= 0) return;

            if (category === '') {
                category = this.model.autoCategorizeExpense(description);
            }

            const convertedAmount = currency !== this.model.state.budget.currency ?
                this.model.convertCurrency(amount, currency, this.model.state.budget.currency) : amount;

            const expense = {
                id: Date.now(),
                description,
                amount: convertedAmount,
                originalAmount: amount,
                currency,
                category,
                notes: notes || undefined,
                tags: tags || undefined,
                date: new Date().toISOString()
            };

            this.model.state.expenses.push(expense);

            document.getElementById('expenseDescription').value = '';
            document.getElementById('expenseAmount').value = '';
            document.getElementById('expenseCategory').value = '';
            document.getElementById('expenseCurrency').value = this.model.state.budget.currency;
            document.getElementById('expenseNotes').value = '';
            document.getElementById('expenseTags').value = '';

            this.view.updateExpensesDisplay();
            this.view.updateTripSummary();
            this.view.updateDisplays();
            this.model.saveToLocalStorage();
            this.model.saveExpenses();
        });

        // Activity filters
        document.querySelectorAll('.activity-filter').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.activity-filter').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.view.updateActivitiesDisplay(e.target.dataset.filter);
            });
        });

        // Add custom category
        document.getElementById('addCustomCategoryBtn').addEventListener('click', () => {
            const customCategoryName = document.getElementById('customCategoryName').value.trim();
            if (!customCategoryName) return;

            if (!this.model.state.customCategories.includes(customCategoryName)) {
                this.model.state.customCategories.push(customCategoryName);
                this.view.updateCategoryOptions();
                document.getElementById('customCategoryName').value = '';
                this.model.saveToLocalStorage();
                this.model.saveCustomCategories();
            }
        });

        // Optimize activities
        document.getElementById('optimizeActivitiesBtn').addEventListener('click', () => {
            const budget = this.model.state.budget.categories.attr.amount;
            const selectedIds = this.model.knapsackActivitySelection(this.model.state.activities, Math.floor(budget));
            this.model.state.selectedActivities = selectedIds;
            this.view.updateActivitiesDisplay(document.querySelector('.activity-filter.active').dataset.filter);
        });
    }

    toggleActivity(activityId) {
        const index = this.model.state.selectedActivities.indexOf(activityId);
        if (index > -1) {
            this.model.state.selectedActivities.splice(index, 1);
        } else {
            this.model.state.selectedActivities.push(activityId);
        }
        this.view.updateActivitiesDisplay(document.querySelector('.activity-filter.active').dataset.filter);
    }

    setupScrollReveal() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('revealed');
                }
            });
        }, { threshold: 0.1 });

        document.querySelectorAll('.scroll-reveal').forEach(el => observer.observe(el));
    }
>>>>>>> Stashed changes
}

// --- Initialization ---
async function init() {
    loadFromLocalStorage();
    await fetchExchangeRates();
    distributeBudget();
    loadActivities();
    updateDisplays();
    updateExpensesDisplay();
    setupEventListeners();
    setupScrollReveal();
}

document.addEventListener('DOMContentLoaded', init);
