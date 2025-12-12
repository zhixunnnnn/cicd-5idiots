# Budget Planner Backend Integration TODO

## 1. Data Persistence (High Priority)
- [x] Add API helper methods to budget.js for common operations
- [x] Replace saveToLocalStorage() with API calls to /api/expenses, /api/budget, /api/trip-details
- [x] Replace loadFromLocalStorage() with API calls to load data on app initialization
- [x] Keep localStorage as fallback when backend is unavailable
- [ ] Test data persistence with backend

## 2. Business Logic Integration (Medium Priority)
- [x] Use backend autoCategorizeExpense API for expense categorization
- [x] Use backend checkThresholds API for budget alerts and warnings
- [x] Use backend loadActivities API for activity recommendations
- [x] Update UI to display backend-generated alerts and recommendations

## 3. Utility Functions (Low Priority)
- [x] Use backend formatCurrency for consistent currency formatting
- [x] Keep existing convertFromBase/convertToBase for immediate UI conversions
- [x] Ensure backend handles conversions during data persistence

## 4. Advanced Features
- [x] Integrate knapsackActivitySelection for optimal activity planning
- [x] Use calculateDailyBudget and distributeBudget from backend for calculations
- [ ] Save final budget breakdown (categories) into database via API (removed - categories now managed locally only)
- [x] Add UI for activity selection and budget optimization features

## Bug Fixes
- [x] Fixed async/await issue in renderCategories method - made it async and properly awaited updateCategoryDisplays

## Testing
- [ ] Test offline functionality with localStorage fallback
- [ ] Test API error handling and graceful degradation
- [ ] Test data synchronization between frontend and backend
- [ ] Test all CRUD operations for budget, expenses, and categories
