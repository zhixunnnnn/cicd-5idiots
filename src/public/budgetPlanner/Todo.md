## TODO

- [ ] Update "Others" allocation logic
  - When a category slider increases and there is not enough remaining budget in "Others", do not allow "Others" to go negative.
  - Instead, only adjust the category's own value (and any other unlocked categories as per existing rules).
  - Only increase or decrease the "Others" category when there is surplus budget to be allocated or reclaimed.

- [x] Add direct amount edit popup
  - [x] Add an "Edit" button at the end of each category row, next to the displayed amount.
  - [ ] When the user clicks "Edit", open a modal popup that asks for the amount they want to allocate directly to that category.
  - [ ] On Save, update:
    - The category's amount display.
    - The corresponding slider position (percentage).
    - The allocation chart and any related totals that depend on this category.
