## TODO

- [x] Update "Others" allocation logic
  - When a category slider increases and there is not enough remaining budget in "Others", do not allow "Others" to go negative.
  - Instead, only adjust the category's own value (and any other unlocked categories as per existing rules).
  - Only increase or decrease the "Others" category when there is surplus budget to be allocated or reclaimed.

- [x] Add direct amount edit popup
  - [x] Add an "Edit" button at the end of each category row, next to the displayed amount.
  - [x] When the user clicks "Edit", open a modal popup that asks for the amount they want to allocate directly to that category.
  - [x] On Save, update:
    - The category's amount display.
    - The corresponding slider position (percentage).
    - The allocation chart and any related totals that depend on this category.

3. Standardize and brighten button colors  
   - Update the "Edit", "Lock", and any other action buttons in the category breakdown section to use a single, consistent color style (background, text color, hover state).  
   - Change these buttons to a brighter color that matches the current palette so they stand out more clearly against the background.  
   - Ensure the updated styling is applied across all categories (accom, food, shop, attr, trans, buffer, others) so the interface looks visually unified.

4. Adjust per-category row layout  
   For each main category block (e.g. Accommodation, Food, etc.), update the structure to:

   - **Row 1:**  
     - Show the category name.  
     - Show the current percentage value.  
     - Show the lock/unlock button.

   - **Row 2:**  
     - Show only the slider control for adjusting the percentage.

   - **Row 3:**  
     - Show the allocated amount.  
     - Place the "Edit" button at the end of this row, aligned with the amount.
