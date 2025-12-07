let exchangeRates = {};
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
};
let chart;

// --- Utility Functions ---
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-SG', {
        style: 'currency',
        currency: state.budget.currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }).format(amount);
}

async function fetchExchangeRates() {
    try {
        const response = await fetch('https://api.exchangerate-api.com/v4/latest/SGD');
        const data = await response.json();
        exchangeRates = data.rates;
    } catch (error) {
        console.error('Failed to fetch exchange rates:', error);
        // Fallback rates
        exchangeRates = {
            SGD: 1,
            USD: 0.74,
            EUR: 0.68,
            JPY: 82.5,
            GBP: 0.58
        };
    }
}

function saveToLocalStorage() {
    localStorage.setItem('budgetPlannerState', JSON.stringify(state));
}

function loadFromLocalStorage() {
    const saved = localStorage.getItem('budgetPlannerState');
    if (saved) {
        const parsed = JSON.parse(saved);
        Object.assign(state, parsed);
    }
}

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
        };
    }

    formatCurrency(amount) {
        return formatCurrency(amount);
    }

    convertCurrency(amount, fromCurrency, toCurrency) {
        if (fromCurrency === toCurrency) return amount;
        const amountInSGD = amount / exchangeRates[fromCurrency];
        return amountInSGD * exchangeRates[toCurrency];
    }

    calculateDailyBudget() {
        const { total, categories } = this.state.budget;
        const { days, travelers } = this.state.tripDetails;

        // Base daily budget (excluding buffer)
        const allocatedBudget = Object.keys(categories)
            .filter(key => key !== 'buffer')
            .reduce((sum, key) => sum + (total * categories[key].percentage / 100), 0);

        const dailyBudget = allocatedBudget / days / travelers;
        this.state.budget.dailyBudget = dailyBudget;

        return dailyBudget;
    }

    distributeBudget() {
        const { total, categories } = this.state.budget;

        Object.keys(categories).forEach(key => {
            categories[key].amount = total * categories[key].percentage / 100;
        });
    }

    autoCategorizeExpense(description) {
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

    checkThresholds() {
        const alerts = [];
        const { categories, total } = this.state.budget;
        const totalSpent = this.state.expenses.reduce((sum, exp) => sum + exp.amount, 0);

        // Budget utilization alerts
        Object.keys(categories).forEach(key => {
            const category = categories[key];
            const spentInCategory = this.state.expenses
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
        const spentToday = this.state.expenses
            .filter(exp => new Date(exp.date).toDateString() === today)
            .reduce((sum, exp) => sum + exp.amount, 0);

        if (spentToday > this.state.budget.dailyBudget * 1.2) {
            alerts.push({
                type: 'warning',
                message: `You've spent ${this.formatCurrency(spentToday)} today, exceeding your daily budget by ${(spentToday / this.state.budget.dailyBudget * 100 - 100).toFixed(1)}%.`
            });
        }

        // Overall budget alerts
        const remainingBudget = total - totalSpent;
        if (remainingBudget < total * 0.1) {
            alerts.push({
                type: 'error',
                message: `Only ${this.formatCurrency(remainingBudget)} remaining in total budget.`
            });
        }

        this.state.alerts = alerts;
    }

    knapsackActivitySelection(activities, budget) {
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

    normalizePercentages(changedKey) {
        const keys = Object.keys(this.state.budget.categories);
        const othersKey = 'others';

        // Calculate sum of all categories except 'others'
        const otherKeys = keys.filter(k => k !== othersKey);
        let sumOthers = otherKeys.reduce((s, k) => s + this.state.budget.categories[k].percentage, 0);

        // If sumOthers > 100, distribute excess proportionally to unlocked categories (excluding changedKey)
        if (sumOthers > 100) {
            const excess = sumOthers - 100;
            const unlockedKeys = otherKeys.filter(k => !this.state.budget.categories[k].locked && k !== changedKey);
            if (unlockedKeys.length > 0) {
                const totalUnlocked = unlockedKeys.reduce((s, k) => s + this.state.budget.categories[k].percentage, 0);
                unlockedKeys.forEach(k => {
                    const proportion = this.state.budget.categories[k].percentage / totalUnlocked;
                    this.state.budget.categories[k].percentage -= excess * proportion;
                    this.state.budget.categories[k].percentage = Math.max(0, this.state.budget.categories[k].percentage);
                });
                sumOthers = otherKeys.reduce((s, k) => s + this.state.budget.categories[k].percentage, 0);
            } else if (changedKey && changedKey !== othersKey) {
                // Fallback: reduce changed category if no unlocked categories
                this.state.budget.categories[changedKey].percentage = Math.max(0, this.state.budget.categories[changedKey].percentage - excess);
                sumOthers = 100;
            }
        }

        // Set 'others' to balance the total to 100% (minimum 0)
        this.state.budget.categories[othersKey].percentage = Math.max(0, 100 - sumOthers);

        // Round percentages
        keys.forEach(k => {
            this.state.budget.categories[k].percentage = Math.round(this.state.budget.categories[k].percentage * 100) / 100;
        });

        // Update input values
        keys.forEach(k => {
            if (document.getElementById(k + 'Input')) {
                document.getElementById(k + 'Input').value = this.state.budget.categories[k].percentage;
            }
        });

        this.distributeBudget();
    }

    saveToLocalStorage() {
        saveToLocalStorage();
    }
}

// --- View: Handles UI updates ---
class BudgetView {
    constructor(model) {
        this.model = model;
    }

    updateChart() {
        const chartEl = document.getElementById('budgetChart');
        if (!chartEl || typeof Chart === 'undefined') return;
        const ctx = chartEl.getContext('2d');
        const data = Object.values(this.model.state.budget.categories);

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
                                    return `${label}: ${this.model.formatCurrency(parseFloat(amount))}`;
                                }
                            }
                        }
                    }
                }
            });
        }
    }

    updateDisplays() {
        const { budget, tripDetails } = this.model.state;

        // Update daily budget
        const dailyBudgetEl = document.getElementById('dailyBudget');
        if (dailyBudgetEl) dailyBudgetEl.textContent = this.model.formatCurrency(this.model.calculateDailyBudget());

        // Update category displays
        Object.keys(budget.categories).forEach(key => {
            const cat = budget.categories[key];
            const valueEl = document.getElementById(key + 'Value');
            if (valueEl) valueEl.textContent = Math.round(cat.percentage) + '%';
            const amountEl = document.getElementById(key + 'Amount');
            if (amountEl) amountEl.textContent = this.model.formatCurrency(cat.amount);

            // Update input values
            const input = document.getElementById(key + 'Input');
            if (input) {
                input.value = cat.percentage;
            }

            // Update lock button states
            const lockBtn = document.getElementById(key + 'LockBtn');
            if (lockBtn) {
                lockBtn.textContent = cat.locked ? 'Unlock' : 'Lock';
                lockBtn.classList.toggle('bg-red-200', cat.locked);
                lockBtn.classList.toggle('text-red-700', cat.locked);
                lockBtn.classList.toggle('bg-gray-200', !cat.locked);
                lockBtn.classList.toggle('text-gray-700', !cat.locked);
            }
        });

        const totalSpent = this.model.state.expenses.reduce((sum, exp) => sum + exp.amount, 0);
        const today = new Date().toDateString();
        const spentToday = this.model.state.expenses
            .filter(exp => new Date(exp.date).toDateString() === today)
            .reduce((sum, exp) => sum + exp.amount, 0);

        const spentTodayEl = document.getElementById('spentToday');
        if (spentTodayEl) spentTodayEl.textContent = this.model.formatCurrency(spentToday);
        const totalSpentEl = document.getElementById('totalSpent');
        if (totalSpentEl) totalSpentEl.textContent = this.model.formatCurrency(totalSpent);
        const remainingBudgetEl = document.getElementById('remainingBudget');
        if (remainingBudgetEl) remainingBudgetEl.textContent = this.model.formatCurrency(budget.total - totalSpent) + ' remaining';

        const summaryTotalEl = document.getElementById('summaryTotal');
        if (summaryTotalEl) summaryTotalEl.textContent = this.model.formatCurrency(budget.total);
        const summaryAllocatedEl = document.getElementById('summaryAllocated');
        if (summaryAllocatedEl) summaryAllocatedEl.textContent = this.model.formatCurrency(
            Object.keys(budget.categories)
                .filter(key => key !== 'buffer')
                .reduce((sum, key) => sum + budget.categories[key].amount, 0)
        );
        const summaryBufferEl = document.getElementById('summaryBuffer');
        if (summaryBufferEl) summaryBufferEl.textContent = this.model.formatCurrency(budget.categories.buffer.amount);

        this.updateChart();
        this.model.checkThresholds();
        this.updateAlertsDisplay();
    }

    updateExpensesDisplay() {
        const container = document.getElementById('expensesList');
        if (!container) return;
        container.innerHTML = '';

        this.model.state.expenses.slice(-10).reverse().forEach(expense => {
            const item = document.createElement('div');
            item.className = 'expense-item';
            item.innerHTML = `
                <div>
                    <div class="description">${expense.description}</div>
                    <div class="category">${expense.category}</div>
                </div>
                <div class="amount">${this.model.formatCurrency(expense.amount)}</div>
            `;
            container.appendChild(item);
        });
    }

    updateAlertsDisplay() {
        const container = document.getElementById('alertsContainer');
        if (!container) return;
        container.innerHTML = '';

        this.model.state.alerts.forEach(alert => {
            const alertDiv = document.createElement('div');
            alertDiv.className = `alert alert-${alert.type}`;
            alertDiv.textContent = alert.message;
            container.appendChild(alertDiv);
        });
    }

    loadActivities() {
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

        const destination = this.model.state.tripDetails.destination || 'default';
        this.model.state.activities = activitiesByDestination[destination] || activitiesByDestination.default;
        this.updateActivitiesDisplay();
    }

    updateActivitiesDisplay(filter = 'all') {
        const container = document.getElementById('activitiesGrid');
        container.innerHTML = '';

        let filteredActivities = this.model.state.activities;

        if (filter !== 'all') {
            const costRanges = {
                free: [0, 0],
                budget: [1, 20],
                premium: [21, Infinity]
            };
            const [min, max] = costRanges[filter];
            filteredActivities = this.model.state.activities.filter(a => a.cost >= min && a.cost <= max);
        }

        filteredActivities.forEach(activity => {
            const card = document.createElement('div');
            card.className = `activity-card ${this.model.state.selectedActivities.includes(activity.id) ? 'selected' : ''}`;
            card.onclick = () => this.toggleActivity(activity.id);

            const budgetLevel = activity.cost === 0 ? 'low' :
                               activity.cost <= 20 ? 'medium' : 'high';

            card.innerHTML = `
                <h3>${activity.name}</h3>
                <p>${activity.description}</p>
                <div class="flex justify-between items-center mt-3">
                    <span class="price-tag">${this.model.formatCurrency(activity.cost)}</span>
                    <span class="budget-level budget-${budgetLevel}">${budgetLevel}</span>
                </div>
            `;

            container.appendChild(card);
        });

        this.updateActivitySummary();
    }

    updateActivitySummary() {
        const selected = this.model.state.activities.filter(a => this.model.state.selectedActivities.includes(a.id));
        const totalCost = selected.reduce((sum, a) => sum + a.cost, 0);
        const budget = this.model.state.budget.categories.attr.amount;
        const selectedCountEl = document.getElementById('selectedCount');
        if (selectedCountEl) selectedCountEl.textContent = selected.length;
        const selectedCostEl = document.getElementById('selectedCost');
        if (selectedCostEl) selectedCostEl.textContent = this.model.formatCurrency(totalCost);
        const budgetRemainingEl = document.getElementById('budgetRemaining');
        if (budgetRemainingEl) budgetRemainingEl.textContent = this.model.formatCurrency(Math.max(0, budget - totalCost));
    }

    toggleActivity(activityId) {
        const index = this.model.state.selectedActivities.indexOf(activityId);
        if (index > -1) {
            this.model.state.selectedActivities.splice(index, 1);
        } else {
            this.model.state.selectedActivities.push(activityId);
        }
        this.updateActivitiesDisplay(document.querySelector('.activity-filter.active').dataset.filter);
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
}

// --- Controller: Handles user interactions ---
class BudgetController {
    constructor(model, view) {
        this.model = model;
        this.view = view;
        this.currentEditingCategory = null;
    }

    init() {
        this.setupEventListeners();
        this.model.distributeBudget();
        this.view.loadActivities();
        this.view.updateDisplays();
        this.view.updateExpensesDisplay();
        this.view.setupScrollReveal();
    }

    setupEventListeners() {
        // Trip details
        const tripDaysEl = document.getElementById('tripDays');
        if (tripDaysEl) {
            tripDaysEl.addEventListener('input', (e) => {
                this.model.state.tripDetails.days = parseInt(e.target.value) || 7;
                this.view.updateDisplays();
                this.model.saveToLocalStorage();
            });
        }

        const destinationEl = document.getElementById('destination');
        if (destinationEl) {
            destinationEl.addEventListener('change', (e) => {
                this.model.state.tripDetails.destination = e.target.value;
                this.view.loadActivities();
                this.model.saveToLocalStorage();
            });
        }

        const travelersEl = document.getElementById('travelers');
        if (travelersEl) {
            travelersEl.addEventListener('input', (e) => {
                this.model.state.tripDetails.travelers = parseInt(e.target.value) || 2;
                this.view.updateDisplays();
                this.model.saveToLocalStorage();
            });
        }

        const travelStyleEl = document.getElementById('travelStyle');
        if (travelStyleEl) {
            travelStyleEl.addEventListener('change', (e) => {
                this.model.state.tripDetails.travelStyle = e.target.value;
            // Adjust percentages based on travel style
            const adjustments = {
                budget: { accom: 25, food: 30, shop: 10, attr: 10, trans: 15, buffer: 10 },
                normal: { accom: 30, food: 25, shop: 15, attr: 15, trans: 10, buffer: 5 },
                luxury: { accom: 40, food: 20, shop: 20, attr: 10, trans: 5, buffer: 5 }
            };

            if (adjustments[e.target.value]) {
                Object.keys(adjustments[e.target.value]).forEach(key => {
                    this.model.state.budget.categories[key].percentage = adjustments[e.target.value][key];
                });
                this.model.distributeBudget();
                this.view.updateDisplays();
            }
            this.model.saveToLocalStorage();
            });
        }

        // Budget inputs
        const totalBudgetEl = document.getElementById('totalBudget');
        if (totalBudgetEl) {
            totalBudgetEl.addEventListener('input', (e) => {
                this.model.state.budget.total = parseFloat(e.target.value) || 0;
                this.model.distributeBudget();
                this.view.updateDisplays();
                this.model.saveToLocalStorage();
            });
        }

        const currencyEl = document.getElementById('currency');
        if (currencyEl) {
            currencyEl.addEventListener('change', async (e) => {
                const newCurrency = e.target.value;
                if (newCurrency !== this.model.state.budget.currency) {
                    const converted = this.model.convertCurrency(this.model.state.budget.total, this.model.state.budget.currency, newCurrency);
                    this.model.state.budget.total = converted;
                    this.model.state.budget.currency = newCurrency;
                    const totalBudgetInput = document.getElementById('totalBudget');
                    if (totalBudgetInput) totalBudgetInput.value = converted;
                    this.model.distributeBudget();
                    this.view.updateDisplays();
                    this.model.saveToLocalStorage();
                }
            });
        }

        // Category inputs
        Object.keys(this.model.state.budget.categories).forEach(key => {
            const input = document.getElementById(key + 'Input');
            const lockBtn = document.getElementById(key + 'LockBtn');
            const editBtn = document.getElementById(key + 'EditBtn');

            if (input) {
                input.addEventListener('input', (e) => {
                    const newVal = parseFloat(e.target.value) || 0;
                    const minP = key === 'buffer' ? 10 : 0;
                    const maxP = key === 'buffer' ? 100 : Infinity; // Allow others to go over 100
                    const clamped = Math.max(minP, Math.min(maxP, newVal));
                    this.model.state.budget.categories[key].percentage = clamped;
                    this.model.normalizePercentages(key);
                    this.view.updateDisplays();
                    this.model.saveToLocalStorage();
                });
            }

            if (lockBtn) {
                lockBtn.addEventListener('click', () => {
                    this.model.state.budget.categories[key].locked = !this.model.state.budget.categories[key].locked;
                    lockBtn.textContent = this.model.state.budget.categories[key].locked ? 'Unlock' : 'Lock';
                    lockBtn.classList.toggle('bg-red-200', this.model.state.budget.categories[key].locked);
                    lockBtn.classList.toggle('text-red-700', this.model.state.budget.categories[key].locked);
                    lockBtn.classList.toggle('bg-gray-200', !this.model.state.budget.categories[key].locked);
                    lockBtn.classList.toggle('text-gray-700', !this.model.state.budget.categories[key].locked);
                    if (input) input.disabled = this.model.state.budget.categories[key].locked;
                    this.model.saveToLocalStorage();
                });
            }

            if (editBtn) {
                editBtn.addEventListener('click', () => {
                    this.currentEditingCategory = key;
                    const category = this.model.state.budget.categories[key];
                    document.getElementById('editModalTitle').textContent = `Edit ${category.label} Amount`;
                    document.getElementById('editAmountInput').value = category.amount.toFixed(2);
                    document.getElementById('editModal').classList.remove('hidden');
                });
            }
        });

        // Modal event listeners
        document.getElementById('editModalSave').addEventListener('click', () => {
            if (this.currentEditingCategory) {
                const newAmount = parseFloat(document.getElementById('editAmountInput').value);
                if (!isNaN(newAmount) && newAmount >= 0) {
                    const key = this.currentEditingCategory;
                    const total = this.model.state.budget.total;
                    const newPercentage = (newAmount / total) * 100;
                    const minP = key === 'buffer' ? 10 : 0;
                    const clamped = Math.max(minP, Math.min(100, newPercentage));
                    this.model.state.budget.categories[key].percentage = clamped;
                    this.model.normalizePercentages(key);
                    this.view.updateDisplays();
                    this.model.saveToLocalStorage();
                }
                document.getElementById('editModal').classList.add('hidden');
                this.currentEditingCategory = null;
            }
        });

        document.getElementById('editModalCancel').addEventListener('click', () => {
            document.getElementById('editModal').classList.add('hidden');
            this.currentEditingCategory = null;
        });

        // Close modal when clicking outside
        document.getElementById('editModal').addEventListener('click', (e) => {
            if (e.target.id === 'editModal') {
                document.getElementById('editModal').classList.add('hidden');
                this.currentEditingCategory = null;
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
            this.view.updateDisplays();
            this.model.saveToLocalStorage();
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
}

// --- Initialization ---
async function init() {
    loadFromLocalStorage();
    await fetchExchangeRates();

    const model = new BudgetModel();
    const view = new BudgetView(model);
    const controller = new BudgetController(model, view);

    model.distributeBudget();
    view.loadActivities();
    view.updateDisplays();
    view.updateExpensesDisplay();
    view.setupScrollReveal();
}

// --- Initialize MVC ---
const model = new BudgetModel();
const view = new BudgetView(model);
const controller = new BudgetController(model, view);

document.addEventListener('DOMContentLoaded', () => controller.init());
