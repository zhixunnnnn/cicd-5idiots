// --- Data Model ---
let categories = [
    { name: "Accommodation", percentage: 0.35, budgetedAmount: 0, color: '#007bff' },
    { name: "Food", percentage: 0.20, budgetedAmount: 0, color: '#fd7e14' },
    { name: "Shopping", percentage: 0.10, budgetedAmount: 0, color: '#6f42c1' },
    { name: "Attractions", percentage: 0.15, budgetedAmount: 0, color: '#dc3545' },
    { name: "Transport", percentage: 0.10, budgetedAmount: 0, color: '#28a745' },
    { name: "Buffer", percentage: 0.10, budgetedAmount: 0, color: '#adb5bd' },
];

// Initial state variables
let totalBudget = parseFloat(document.getElementById('total-budget').value) || 2500;
let currentCurrency = document.getElementById('currency-selector').value || 'USD';
let budgetChart; // Variable to hold the Chart.js instance

// --- 1. Budget Distribution Algorithm ---
function runDistributionAlgorithm(budget) {
    // Core Logic: Distribute budget based on current percentages
    categories = categories.map(cat => ({
        ...cat,
        budgetedAmount: budget * cat.percentage
    }));
    
    updatePieChart(categories);
    // Future step: call updateCategorySliders(categories);
    // Future step: call updateDailyBreakdown(budget);
}

// --- 2. Budget Change Handler (Attached to HTML input 'onchange' or 'onblur') ---
function handleBudgetChange() {
    const inputElement = document.getElementById('total-budget');
    const newBudget = parseFloat(inputElement.value);

    if (isNaN(newBudget) || newBudget <= 0) {
        console.error("Invalid budget input.");
        return;
    }

    totalBudget = newBudget;
    document.getElementById('chart-center-total').textContent = `${currentCurrency} ${totalBudget.toLocaleString()}`;

    // Re-run the core algorithm
    runDistributionAlgorithm(totalBudget);
}

// --- 3. Currency Conversion Handler (Attached to HTML select 'onchange') ---
async function handleCurrencyChange() {
    const selector = document.getElementById('currency-selector');
    const newCurrency = selector.value;
    
    if (newCurrency === currentCurrency) return;

    // --- Currency Auto-Conversion Logic (Placeholder) ---
    let converted = totalBudget;
    
    // Example: USD to SGD conversion
    if (currentCurrency === 'USD' && newCurrency === 'SGD') {
        // NOTE: In a real app, this value would come from an external API call.
        converted = totalBudget * 1.36; 
        document.getElementById('converted-amount').textContent = `${converted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${newCurrency} (Approx.)`;
    } else {
        // Simplified display for other conversions
        document.getElementById('converted-amount').textContent = `Conversion to ${newCurrency} pending...`;
    }
    
    currentCurrency = newCurrency;
    
    // Update the chart label to reflect the new currency (though amount is still the base totalBudget)
    document.getElementById('chart-center-total').textContent = `${currentCurrency} ${totalBudget.toLocaleString()}`;
}

// --- 4. Pie Chart Visualization (Uses Chart.js library) ---
function updatePieChart(data) {
    const ctx = document.getElementById('budget-pie-chart').getContext('2d');
    
    const chartData = {
        labels: data.map(c => c.name),
        datasets: [{
            data: data.map(c => c.budgetedAmount),
            backgroundColor: data.map(c => c.color),
            hoverOffset: 10
        }]
    };

    if (budgetChart) {
        // Update existing chart
        budgetChart.data.datasets[0].data = chartData.datasets[0].data;
        budgetChart.data.labels = chartData.labels;
        budgetChart.update();
    } else {
        // Initialize chart
        budgetChart = new Chart(ctx, {
            type: 'doughnut',
            data: chartData,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            generateLabels: (chart) => {
                                const total = data.reduce((sum, cat) => sum + cat.budgetedAmount, 0);
                                return chart.data.labels.map((label, i) => {
                                    const value = data[i].budgetedAmount;
                                    const percentage = ((value / total) * 100).toFixed(1);
                                    return {
                                        text: `${label}: ${currentCurrency} ${value.toLocaleString()} (${percentage}%)`,
                                        fillStyle: chart.data.datasets[0].backgroundColor[i],
                                        strokeStyle: chart.data.datasets[0].backgroundColor[i],
                                        lineWidth: 1,
                                        hidden: chart.getDatasetMeta(0).data[i].hidden,
                                        index: i
                                    };
                                });
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                const label = context.label || '';
                                const value = context.parsed;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${label}: ${currentCurrency} ${value.toLocaleString()} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }
}

// Initial setup call when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
    // Set initial budget display
    document.getElementById('chart-center-total').textContent = `${currentCurrency} ${totalBudget.toLocaleString()}`;
    // Run distribution to draw the initial chart
    runDistributionAlgorithm(totalBudget);
});