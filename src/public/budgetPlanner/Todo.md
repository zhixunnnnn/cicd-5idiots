<<<<<<< Updated upstream
## 6. Budget Breakdown (Categories + Chart)

- [ ] Keep a fixed set of categories:
  - [ ] Accommodation, Food, Transport, Attractions, Shopping, Other.
  - [ ] Do NOT allow users to rename or add/remove categories.

- [ ] Show a table/list for the breakdown:
  - [ ] One row per category.
  - [ ] Columns: Category name, Percentage of total budget, Calculated amount (in SGD base).
  - [ ] Display the percentage with exactly 2 decimal places (e.g. `25.00%`).

- [ ] Ensure category percentages are valid:
  - [ ] Validate that the sum of all category percentages is 100.00% (within rounding).
  - [ ] If user edits a percentage and the total is not 100.00%, either:
    - [ ] Show a validation message, OR
    - [ ] Auto-adjust the “Other” category to make the total 100.00%.

- [ ] Link breakdown to a visual chart:
  - [ ] Use the category percentages to drive a pie chart.
  - [ ] When percentages change, update the chart data and redraw so the visual always matches the table.

## 7. Category Editing Interaction

- [ ] Provide a way for users to change category percentages:
  - [ ] Option A: Clicking a category row opens a popup/modal where they can type a new percentage.
  - [ ] Option B: Show sliders (0–100) for each category and update the percentage label as they move it.

<<<<<<< Updated upstream
   - **Row 3:**  
     - Show the allocated amount.  
     - Place the "Edit" button at the end of this row, aligned with the amount.
=======
- [ ] Handle edge cases when editing:
  - [ ] Prevent negative percentages.
  - [ ] Prevent any single category from exceeding 100%.
  - [ ] Prevent overall total from drifting too far from 100% (either block save or auto-correct “Other”).
  - [ ] Always re-format to 2 decimal places after edits.

- [ ] After any edit:
  - [ ] Recalculate each category amount = `totalBudgetSGD * (categoryPercent / 100)`.
  - [ ] Update the pie chart and the amounts shown in the table.

## 8. Add Expense (MVC + Database + Currency)

- [ ] “Add Expense” form:
  - [ ] Fields: Description, Category, Date, Amount, Currency, (optional) Traveller, (optional) Country/City.
  - [ ] Show the Amount label as “Amount (in selected currency)” to make it clear to users.

- [ ] Tie expense currency to the selected display currency:
  - [ ] When the user opens the form, default the Currency field to the current `state.currency.selected`.
  - [ ] When the user types an amount, treat it as being in that selected currency.

- [ ] Convert and store expenses in base SGD:
  - [ ] On submit:
    - [ ] Convert the entered amount from the selected currency into base SGD using the exchange rates.
    - [ ] Store this base SGD value in the database (and/or state) so all totals use a consistent base.
  - [ ] Also keep the original currency code and original amount if needed for display.

- [ ] Show SGD equivalent under the Amount input:
  - [ ] While the user is typing an amount:
    - [ ] Calculate the equivalent in SGD using the current rates.
    - [ ] Display helper text like: “≈ SGD X.XX” right below the input.
  - [ ] Update this helper text whenever the amount or selected currency changes.

- [ ] Backend integration (MVC with Prisma & NeonDB):
  - [ ] In the controller handling “Add Expense”:
    - [ ] Receive the form data (description, category, date, amount in base SGD, currency, etc.).
    - [ ] Use Prisma and the `Expense` model from `schema.prisma` to insert a new row into the `expense` table.
    - [ ] Confirm using the provided NeonDB connection string.
  - [ ] Return the created expense as JSON to the front-end.

- [ ] After successful insert:
  - [ ] Add the new expense to the client-side expenses list.
  - [ ] Recalculate total spent (in SGD) and remaining budget.
  - [ ] Refresh any summaries, daily recommendation, and charts that depend on expenses.

## 9. Final Wiring and Testing

- [ ] Ensure all sections react together:
  - [ ] Changing country/dates/trip type affects recommended budget and Budget Status.
  - [ ] Changing total budget affects category amounts and pie chart.
  - [ ] Changing selected currency affects all displayed amounts but does not change stored SGD values.
  - [ ] Adding an expense instantly updates totals and Budget Status.

- [ ] Testing:
  - [ ] Try different countries and confirm city dropdown filters correctly.
  - [ ] Try changing category percentages and check they stay at 2 decimal places and total 100%.
  - [ ] Add expenses in multiple currencies and verify:
    - [ ] The SGD equivalent shown is correct.
    - [ ] The totals and remaining budget look right when you switch display currency.
>>>>>>> Stashed changes
=======
# Budget Planner - Budget Breakdown Removal

## Removal Summary
Removed all budget breakdown and adjust budget categories functionality from budgetMain.html, budget.js, and budget.css.

## Removed Tasks

### 1. HTML Updates (budgetMain.html)
- [x] Removed entire "Budget Breakdown" section containing chart and categories adjustment interface
- [x] Removed "Adjust Budget Categories" section with sliders

### 2. JavaScript Updates (budget.js)
- [x] Reverted `renderSliders()` method to original simple form
- [x] Removed complex card-based layout for budget categories
- [x] Removed color indicators, percentage displays, and amount displays
- [x] Removed chart update logic for slider changes
- [x] Simplified slider rendering to basic range inputs

### 3. CSS Updates (budget.css)
- [x] Removed `.modal-percentage-slider` styles
- [x] Removed hover effects and transitions for advanced sliders
- [x] Removed navy color and shadow effects for slider thumbs

## Current State
- Budget planner operates without budget breakdown visualization
- No category adjustment sliders
- Simplified budget overview with total, spent, and remaining amounts
- Chart.js library still included but not used for budget breakdown
- Basic slider functionality retained for future use if needed

## Notes
- All existing core functionality preserved (expense tracking, budget calculation, etc.)
- Reverted to original simpler budget planner design
- Ready for future enhancements if needed
>>>>>>> Stashed changes
