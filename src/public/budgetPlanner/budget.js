// Budget Planner Application
class BudgetPlanner {
    constructor() {
        this.state = {
            destination: {
                country: '',
                city: ''
            },
            tripDetails: {
                startDate: '',
                endDate: '',
                days: 7,
                travelers: 2,
                tripType: 'normal'
            },
            currency: {
                selected: 'SGD',
                rates: {}
            },
            budget: {
                total: 5000,
                recommended: 0,
                categories: {
                    accommodation: { percentage: 30, amount: 0, color: '#1e3a5f', label: 'Accommodation' },
                    food: { percentage: 25, amount: 0, color: '#f59e0b', label: 'Food' },
                    shopping: { percentage: 15, amount: 0, color: '#8b5cf6', label: 'Shopping' },
                    attractions: { percentage: 15, amount: 0, color: '#ef4444', label: 'Attractions' },
                    transport: { percentage: 10, amount: 0, color: '#10b981', label: 'Transport' },
                    other: { percentage: 5, amount: 0, color: '#6b7280', label: 'Other' }
                }
            },
            expenses: [],
            countries: [],
            cities: []
        };

        // Country to currency mapping
        this.countryToCurrency = {
            'Singapore': 'SGD',
            'Malaysia': 'MYR',
            'Thailand': 'THB',
            'Indonesia': 'IDR',
            'Vietnam': 'VND',
            'Philippines': 'PHP',
            'Cambodia': 'KHR',
            'Myanmar': 'MMK',
            'Laos': 'LAK',
            'Brunei': 'BND',
            'Japan': 'JPY',
            'South Korea': 'KRW',
            'China': 'CNY',
            'Taiwan': 'TWD',
            'Hong Kong': 'HKD',
            'India': 'INR',
            'Sri Lanka': 'LKR',
            'Nepal': 'NPR',
            'Bangladesh': 'BDT',
            'Pakistan': 'PKR',
            'United Arab Emirates': 'AED',
            'Saudi Arabia': 'SAR',
            'Qatar': 'QAR',
            'Oman': 'OMR',
            'Jordan': 'JOD',
            'United Kingdom': 'GBP',
            'Germany': 'EUR',
            'France': 'EUR',
            'Italy': 'EUR',
            'Spain': 'EUR',
            'Netherlands': 'EUR',
            'Switzerland': 'CHF',
            'Austria': 'EUR',
            'Belgium': 'EUR',
            'Sweden': 'SEK',
            'Norway': 'NOK',
            'Denmark': 'DKK',
            'Finland': 'EUR',
            'Ireland': 'EUR',
            'Portugal': 'EUR',
            'United States': 'USD',
            'Canada': 'CAD',
            'Mexico': 'MXN',
            'Australia': 'AUD',
            'New Zealand': 'NZD',
            'South Africa': 'ZAR',
            'Egypt': 'EGP',
            'Morocco': 'MAD',
            'Kenya': 'KES',
            'Tanzania': 'TZS',
            'Brazil': 'BRL',
            'Argentina': 'ARS',
            'Chile': 'CLP',
            'Peru': 'PEN',
            'Colombia': 'COP'
        };
        this.chart = null;
        this.init();
    }

    async init() {
        this.loadFromLocalStorage();
        await Promise.all([
            this.loadCountries(),
            this.loadCurrencyRates()
        ]);
        this.setupEventListeners();
        this.populateCityDropdown();
        this.updateBudget();
        this.updateUI();
        this.renderCategories();
        this.renderExpenses();
    }

    setupEventListeners() {
        // Destination selectors
        document.getElementById('countrySelect').addEventListener('change', (e) => {
            this.state.destination.country = e.target.value;

            // Auto-change currency based on country
            const newCurrency = this.countryToCurrency[this.state.destination.country];
            if (newCurrency && newCurrency !== this.state.currency.selected) {
                this.state.currency.selected = newCurrency;
                // Update currency dropdown
                const currencySelect = document.getElementById('currency');
                if (currencySelect) {
                    currencySelect.value = newCurrency;
                }
            } else if (!this.state.destination.country) {
                // Reset currency to Select Currency if no country selected
                this.state.currency.selected = '';
                const currencySelect = document.getElementById('currency');
                if (currencySelect) {
                    currencySelect.value = '';
                }
            }

            this.populateCityDropdown();
            this.calculateRecommendedBudget();
            this.saveToLocalStorage();
            this.updateUI();
        });

        document.getElementById('citySelect').addEventListener('change', (e) => {
            this.state.destination.city = e.target.value;
            this.saveToLocalStorage();
            this.updateUI();
        });

        // Date inputs
        document.getElementById('startDate').addEventListener('change', (e) => {
            this.state.tripDetails.startDate = e.target.value;
            this.calculateDays();
            this.calculateRecommendedBudget();
            this.saveToLocalStorage();
            this.updateUI();
        });

        document.getElementById('endDate').addEventListener('change', (e) => {
            this.state.tripDetails.endDate = e.target.value;
            this.calculateDays();
            this.calculateRecommendedBudget();
            this.saveToLocalStorage();
            this.updateUI();
        });

        // Trip details
        document.getElementById('travelers').addEventListener('input', (e) => {
            this.state.tripDetails.travelers = parseInt(e.target.value) || 2;
            this.calculateRecommendedBudget();
            this.saveToLocalStorage();
            this.updateUI();
        });

        document.getElementById('tripType').addEventListener('change', (e) => {
            this.state.tripDetails.tripType = e.target.value;
            this.calculateRecommendedBudget();
            this.saveToLocalStorage();
            this.updateUI();
        });

        document.getElementById('currency').addEventListener('change', (e) => {
            if (e.target.value) {
                this.state.currency.selected = e.target.value;
                this.loadCurrencyRates();
                this.saveToLocalStorage();
                this.updateUI();
            }
        });

        document.getElementById('totalBudget').addEventListener('input', (e) => {
            this.state.budget.total = parseFloat(e.target.value) || 0;
            this.updateBudget();
            this.updateBudgetStatus();
            this.updateUI();
            this.saveToLocalStorage();
        });

        // Add expense
        document.getElementById('addExpenseBtn').addEventListener('click', () => {
            this.addExpense();
        });

        // Enter key for expense input
        document.getElementById('expenseAmount').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.addExpense();
            }
        });

        // Expense currency change
        document.getElementById('expenseCurrency').addEventListener('change', (e) => {
            this.updateSGDEquivalent();
        });

        // Expense amount input
        document.getElementById('expenseAmount').addEventListener('input', (e) => {
            this.updateSGDEquivalent();
        });

        // Set default expense date to today
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('expenseDate').value = today;
    }

    updateBudget() {
        Object.keys(this.state.budget.categories).forEach(key => {
            this.state.budget.categories[key].amount = (this.state.budget.total * this.state.budget.categories[key].percentage) / 100;
        });
    }

    updateUI() {
        // Update displays - default to SGD if no country selected or currency is empty
        let currency = this.state.currency.selected;
        if (!currency || !this.state.currency.rates[currency] || !this.state.destination.country) {
            currency = 'SGD';
            if (!this.state.destination.country) {
                this.state.currency.selected = '';
            } else {
                this.state.currency.selected = currency;
            }
        }
        const formatter = new Intl.NumberFormat('en-SG', {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        });

        document.getElementById('totalBudgetDisplay').textContent = formatter.format(this.convertFromBase(this.state.budget.total, currency));

        const totalSpent = this.state.expenses.reduce((sum, exp) => sum + exp.amount, 0);
        document.getElementById('totalSpentDisplay').textContent = formatter.format(this.convertFromBase(totalSpent, currency));

        const remaining = this.state.budget.total - totalSpent;
        document.getElementById('remainingDisplay').textContent = formatter.format(this.convertFromBase(remaining, currency));

        // Update chart
        this.updateChart();

        // Update categories display
        this.renderCategories();

        // Check alerts
        this.checkAlerts();
    }

    renderCategories() {
        const container = document.getElementById('categoriesContainer');
        container.innerHTML = '';

        const currency = this.state.currency.selected;
        const formatter = new Intl.NumberFormat('en-SG', {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        });

        Object.entries(this.state.budget.categories).forEach(([key, category]) => {
            const categoryDiv = document.createElement('div');
            categoryDiv.className = 'bg-gray-50 rounded-lg p-4 mb-4 border border-gray-200';

            categoryDiv.innerHTML = `
                <div class="flex justify-between items-center mb-3">
                    <div class="flex items-center gap-3">
                        <div class="w-4 h-4 rounded-full" style="background-color: ${category.color}"></div>
                        <span class="font-medium text-gray-900">${category.label}</span>
                    </div>
                    <div class="text-right">
                        <div class="font-semibold text-gray-900">${formatter.format(this.convertFromBase(category.amount, currency))}</div>
                        <div class="text-sm text-gray-500">${category.percentage.toFixed(2)}%</div>
                    </div>
                </div>
                <div class="flex items-center gap-2">
                    <span class="text-xs text-gray-500">0%</span>
                    <input type="range" min="0" max="100" value="${category.percentage}" step="0.01"
                           class="percentage-slider flex-1" data-category="${key}">
                    <span class="text-xs text-gray-500">100%</span>
                </div>
            `;

            // Add event listeners
            const slider = categoryDiv.querySelector('.percentage-slider');

            slider.addEventListener('input', (e) => {
                const newValue = parseFloat(e.target.value);
                this.updateCategoryPercentage(key, newValue);
            });

            container.appendChild(categoryDiv);
        });
    }

    updateChart() {
        const ctx = document.getElementById('budgetChart').getContext('2d');
        const data = Object.values(this.state.budget.categories);
        const currency = this.state.currency.selected;

        if (this.chart) {
            this.chart.data.datasets[0].data = data.map(c => this.convertFromBase(c.amount, currency));
            this.chart.update();
        } else {
            this.chart = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: data.map(c => c.label),
                    datasets: [{
                        data: data.map(c => this.convertFromBase(c.amount, currency)),
                        backgroundColor: data.map(c => c.color),
                        borderWidth: 2,
                        borderColor: '#fff'
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                padding: 20,
                                usePointStyle: true
                            }
                        }
                    }
                }
            });
        }
    }

    addExpense() {
        const description = document.getElementById('expenseDescription').value.trim();
        const amount = parseFloat(document.getElementById('expenseAmount').value);
        const category = document.getElementById('expenseCategory').value;
        const expenseDate = document.getElementById('expenseDate').value;
        const expenseCurrency = document.getElementById('expenseCurrency').value;
        const traveller = document.getElementById('expenseTraveller').value.trim();

        if (!description || isNaN(amount) || amount <= 0) {
            alert('Please enter a valid description and amount');
            return;
        }

        // Convert amount to SGD base
        const sgdAmount = expenseCurrency ? this.convertToBase(amount, expenseCurrency) : amount;

        const expense = {
            id: Date.now(),
            description,
            amount: sgdAmount,
            category: category || this.autoCategorize(description),
            date: expenseDate ? new Date(expenseDate).toISOString() : new Date().toISOString(),
            originalAmount: amount,
            originalCurrency: expenseCurrency || 'SGD',
            traveller: traveller || null
        };

        this.state.expenses.push(expense);
        this.saveToLocalStorage();

        // Clear inputs
        document.getElementById('expenseDescription').value = '';
        document.getElementById('expenseAmount').value = '';
        document.getElementById('expenseTraveller').value = '';
        document.getElementById('sgdEquivalent').textContent = '';

        this.renderExpenses();
        this.updateUI();
    }

    autoCategorize(description) {
        const desc = description.toLowerCase();
        const keywords = {
            accommodation: ['hotel', 'hostel', 'bnb', 'stay', 'room'],
            food: ['restaurant', 'food', 'meal', 'lunch', 'dinner', 'cafe', 'eat'],
            shopping: ['shop', 'mall', 'store', 'buy', 'purchase'],
            attractions: ['museum', 'park', 'tour', 'ticket', 'show'],
            transport: ['taxi', 'bus', 'train', 'flight', 'metro', 'uber']
        };

        for (const [cat, words] of Object.entries(keywords)) {
            if (words.some(word => desc.includes(word))) {
                return cat;
            }
        }
        return 'other';
    }

    renderExpenses() {
        const container = document.getElementById('expensesList');
        if (!container) return;
        container.innerHTML = '';

        const currency = this.state.currency.selected;
        const formatter = new Intl.NumberFormat('en-SG', {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
        });

        this.state.expenses.slice(-10).reverse().forEach(expense => {
            const displayAmount = expense.originalAmount && expense.originalCurrency
                ? this.convertFromBase(expense.amount, currency)
                : this.convertFromBase(expense.amount, currency);

            const div = document.createElement('div');
            div.className = 'flex justify-between items-center p-3 bg-gray-50 rounded-lg';
            div.innerHTML = `
                <div>
                    <div class="font-medium">${expense.description}</div>
                    <div class="text-sm text-gray-500 capitalize">${expense.category}${expense.traveller ? ` • ${expense.traveller}` : ''}</div>
                    <div class="text-xs text-gray-400">${new Date(expense.date).toLocaleDateString()}</div>
                </div>
                <div class="text-right">
                    <div class="font-semibold">${formatter.format(displayAmount)}</div>
                    ${expense.originalAmount && expense.originalCurrency && expense.originalCurrency !== currency
                        ? `<div class="text-xs text-gray-500">${expense.originalCurrency} ${expense.originalAmount.toFixed(2)}</div>`
                        : ''}
                </div>
            `;
            container.appendChild(div);
        });
    }

    checkAlerts() {
        const container = document.getElementById('alertsContainer');
        if (!container) return;
        container.innerHTML = '';

        const totalSpent = this.state.expenses.reduce((sum, exp) => sum + exp.amount, 0);
        const remaining = this.state.budget.total - totalSpent;

        if (remaining < 0) {
            this.showAlert('You have exceeded your budget!', 'error');
        } else if (remaining < this.state.budget.total * 0.1) {
            this.showAlert('You are running low on budget. Consider reducing expenses.', 'warning');
        }
    }

    showAlert(message, type) {
        const container = document.getElementById('alertsContainer');
        const alert = document.createElement('div');
        alert.className = `p-4 rounded-lg ${type === 'error' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`;
        alert.textContent = message;
        container.appendChild(alert);
    }

    saveToLocalStorage() {
        localStorage.setItem('budgetPlannerState', JSON.stringify(this.state));
    }

    async loadCountries() {
        try {
            const response = await fetch('https://countriesnow.space/api/v0.1/countries/population/cities');
            const data = await response.json();
            if (data.data) {
                // Filter out invalid entries (like footnoteSeqID, 13, etc.)
                const validData = data.data.filter(item =>
                    item.country &&
                    item.country !== 'footnoteSeqID' &&
                    item.country !== '13' &&
                    typeof item.country === 'string' &&
                    item.country.trim().length > 0 &&
                    !/^\d+$/.test(item.country) // Exclude purely numeric country names
                );

                // Save the filtered raw list for later city filtering
                this.state.countriesRaw = validData;

                // Create a unique, sorted array of country names
                const countrySet = new Set(validData.map(item => item.country));
                this.state.countries = Array.from(countrySet).sort();

                this.populateCountryDropdown();
            }
        } catch (error) {
            console.error('Failed to load countries:', error);
        }
    }

    populateCountryDropdown() {
        const countrySelect = document.getElementById('countrySelect');
        if (!countrySelect) return;

        countrySelect.innerHTML = '<option value="">Select Country</option>';
        this.state.countries.forEach(countryName => {
            const option = document.createElement('option');
            option.value = countryName;
            option.textContent = countryName;
            countrySelect.appendChild(option);
        });
    }

    populateCityDropdown() {
        const citySelect = document.getElementById('citySelect');
        if (!citySelect) return;

        citySelect.innerHTML = '<option value="">Select City</option>';

        if (!this.state.destination.country) {
            citySelect.disabled = true;
            return;
        }

        citySelect.disabled = false;
        // Filter all cities for the selected country
        const citiesForCountry = this.state.countriesRaw
            .filter(item => item.country === this.state.destination.country)
            .map(item => item.city)
            .filter(city => city); // Remove any null/undefined cities

        if (citiesForCountry.length > 0) {
            const uniqueCities = [...new Set(citiesForCountry)].sort();
            uniqueCities.forEach(city => {
                const option = document.createElement('option');
                option.value = city;
                option.textContent = city;
                citySelect.appendChild(option);
            });
        }
    }

    async loadCurrencyRates() {
        try {
            const response = await fetch(`https://api.exchangerate-api.com/v4/latest/SGD`);
            const data = await response.json();
            this.state.currency.rates = data.rates;
            this.populateCurrencyDropdown();
        } catch (error) {
            console.error('Failed to load currency rates:', error);
        }
    }

    populateCurrencyDropdown() {
        const currencySelect = document.getElementById('currency');
        if (!currencySelect) return;

        currencySelect.innerHTML = '<option value="">Select Currency</option>';
        const currencies = Object.keys(this.state.currency.rates).sort();
        currencies.forEach(currency => {
            const option = document.createElement('option');
            option.value = currency;
            option.textContent = currency;
            if (currency === this.state.currency.selected) {
                option.selected = true;
            }
            currencySelect.appendChild(option);
        });
    }

    convertFromBase(amount, targetCurrency) {
        if (!this.state.currency.rates[targetCurrency]) return amount;
        return amount * this.state.currency.rates[targetCurrency];
    }

    convertToBase(amount, sourceCurrency) {
        if (!this.state.currency.rates[sourceCurrency]) return amount;
        return amount / this.state.currency.rates[sourceCurrency];
    }

    loadFromLocalStorage() {
        const saved = localStorage.getItem('budgetPlannerState');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                Object.assign(this.state, parsed);
            } catch (e) {
                console.error('Failed to load saved data:', e);
            }
        }
    }

    calculateDays() {
        if (this.state.tripDetails.startDate && this.state.tripDetails.endDate) {
            const start = new Date(this.state.tripDetails.startDate);
            const end = new Date(this.state.tripDetails.endDate);
            const diffTime = Math.abs(end - start);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
            this.state.tripDetails.days = diffDays;

            // Update the days input field
            const daysInput = document.getElementById('tripDays');
            if (daysInput) {
                daysInput.value = diffDays;
            }
        }
    }

    calculateRecommendedBudget() {
        const { destination, tripDetails } = this.state;

        if (!destination.country || !tripDetails.startDate || !tripDetails.endDate) {
            this.state.budget.recommended = 0;
            return;
        }

        // Base costs per day by region (in SGD)
        const regionalCosts = {
            // Southeast Asia
            'Singapore': 150, 'Malaysia': 120, 'Thailand': 100, 'Indonesia': 90, 'Vietnam': 80, 'Philippines': 85,
            'Cambodia': 70, 'Myanmar': 65, 'Laos': 60, 'Brunei': 140,

            // East Asia
            'Japan': 180, 'South Korea': 160, 'China': 130, 'Taiwan': 140, 'Hong Kong': 200,

            // South Asia
            'India': 75, 'Sri Lanka': 70, 'Nepal': 55, 'Bangladesh': 50, 'Pakistan': 60,

            // Middle East
            'United Arab Emirates': 220, 'Saudi Arabia': 190, 'Qatar': 250, 'Oman': 170, 'Jordan': 120,

            // Europe
            'United Kingdom': 250, 'Germany': 200, 'France': 220, 'Italy': 190, 'Spain': 180,
            'Netherlands': 210, 'Switzerland': 280, 'Austria': 200, 'Belgium': 190, 'Sweden': 230,
            'Norway': 260, 'Denmark': 240, 'Finland': 220, 'Ireland': 200, 'Portugal': 160,

            // North America
            'United States': 280, 'Canada': 220, 'Mexico': 120,

            // Oceania
            'Australia': 240, 'New Zealand': 200,

            // Africa
            'South Africa': 140, 'Egypt': 100, 'Morocco': 90, 'Kenya': 110, 'Tanzania': 95,

            // South America
            'Brazil': 130, 'Argentina': 110, 'Chile': 120, 'Peru': 100, 'Colombia': 95,

            // Default for other countries
            'default': 120
        };

        // Get base cost for the country
        const baseCostPerDay = regionalCosts[destination.country] || regionalCosts['default'];

        // Adjust by trip type
        const tripTypeMultipliers = {
            'budget': 0.7,
            'normal': 1.0,
            'luxury': 1.8
        };

        const adjustedCostPerDay = baseCostPerDay * tripTypeMultipliers[tripDetails.tripType];

        // Calculate total recommended budget
        const recommendedPerPerson = adjustedCostPerDay * tripDetails.days;
        const recommendedTotal = recommendedPerPerson * tripDetails.travelers;

        this.state.budget.recommended = Math.round(recommendedTotal);

        // Update the recommended budget input field
        const recommendedInput = document.getElementById('recommendedBudget');
        if (recommendedInput) {
            recommendedInput.value = this.state.budget.recommended;
        }

        // Update budget status
        this.updateBudgetStatus();
    }

    updateBudgetStatus() {
        const statusDiv = document.getElementById('budgetStatus');
        if (!statusDiv) return;

        const { total, recommended } = this.state.budget;

        if (recommended === 0) {
            statusDiv.textContent = 'Set dates to calculate';
            statusDiv.className = 'w-full px-4 py-3 border border-border bg-canvas text-ink text-center font-medium';
            return;
        }

        if (total === 0) {
            statusDiv.textContent = 'Enter your budget';
            statusDiv.className = 'w-full px-4 py-3 border border-border bg-canvas text-ink text-center font-medium';
            return;
        }

        const difference = ((total - recommended) / recommended) * 100;
        const absDifference = Math.abs(difference);

        if (absDifference < 5) {
            statusDiv.textContent = 'Perfect match!';
            statusDiv.className = 'w-full px-4 py-3 border border-green-300 bg-green-50 text-green-800 text-center font-medium';
        } else if (difference > 0) {
            statusDiv.textContent = `+${absDifference.toFixed(0)}% above recommendation`;
            statusDiv.className = 'w-full px-4 py-3 border border-blue-300 bg-blue-50 text-blue-800 text-center font-medium';
        } else {
            statusDiv.textContent = `${absDifference.toFixed(0)}% below recommendation`;
            statusDiv.className = 'w-full px-4 py-3 border border-orange-300 bg-orange-50 text-orange-800 text-center font-medium';
        }
    }

    updateSGDEquivalent() {
        const amountInput = document.getElementById('expenseAmount');
        const currencySelect = document.getElementById('expenseCurrency');
        const sgdEquivalentDiv = document.getElementById('sgdEquivalent');

        if (!amountInput || !currencySelect || !sgdEquivalentDiv) return;

        const amount = parseFloat(amountInput.value);
        const selectedCurrency = currencySelect.value;

        if (isNaN(amount) || amount <= 0 || !selectedCurrency) {
            sgdEquivalentDiv.textContent = '';
            return;
        }

        const sgdAmount = this.convertToBase(amount, selectedCurrency);
        sgdEquivalentDiv.textContent = `≈ SGD ${sgdAmount.toFixed(2)}`;
    }

    updateCategoryPercentage(categoryKey, newPercentage) {
        // Ensure percentage is between 0 and 100
        newPercentage = Math.max(0, Math.min(100, newPercentage));

        const currentPercentage = this.state.budget.categories[categoryKey].percentage;
        const difference = newPercentage - currentPercentage;

        if (difference === 0) return; // No change needed

        // Get all other categories
        const otherCategories = Object.keys(this.state.budget.categories).filter(key => key !== categoryKey);

        // Calculate total percentage of other categories
        const totalOtherPercentage = otherCategories.reduce((sum, key) => sum + this.state.budget.categories[key].percentage, 0);

        if (totalOtherPercentage === 0) {
            // If all other categories are 0, distribute evenly among them
            const evenShare = (100 - newPercentage) / otherCategories.length;
            otherCategories.forEach(key => {
                this.state.budget.categories[key].percentage = Math.max(0, evenShare);
            });
        } else {
            // Distribute the difference proportionally among other categories
            otherCategories.forEach(key => {
                const category = this.state.budget.categories[key];
                const proportion = category.percentage / totalOtherPercentage;
                const adjustment = difference * proportion;
                category.percentage = Math.max(0, category.percentage - adjustment);
            });
        }

        // Set the new percentage for the changed category
        this.state.budget.categories[categoryKey].percentage = newPercentage;

        // Ensure total is exactly 100% (handle floating point precision issues)
        const total = Object.values(this.state.budget.categories).reduce((sum, cat) => sum + cat.percentage, 0);
        if (Math.abs(total - 100) > 0.01) {
            // Adjust the largest category to make total exactly 100
            const largestCategory = Object.keys(this.state.budget.categories).reduce((a, b) =>
                this.state.budget.categories[a].percentage > this.state.budget.categories[b].percentage ? a : b
            );
            this.state.budget.categories[largestCategory].percentage += (100 - total);
        }

        // Recalculate amounts
        this.updateBudget();

        // Save to localStorage and update UI
        this.saveToLocalStorage();
        this.updateUI();
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    new BudgetPlanner();
});
