# Dashboard Balance - FinTrack

## Purpose
Record focused manual regression checks for the FinTrack personal finance tracker.

## Test Scenarios
- Verify the displayed monthly net balance
- Compare income minus expenses
- Test a month with equal income and expenses
- Test a month where expenses exceed income
- Verify the result after transaction changes

## Expected Result
The relevant FinTrack page or feature should display accurate information and respond consistently to supported user interactions.

## Test Notes
- Use sample financial data only.
- Do not enter real bank credentials or sensitive financial information.
- The application stores its data in browser localStorage.
- Verify saved data after reload when testing persistence.
- Record browser, test date, observed behavior, and any defects.
- Do not treat a visual success message as proof of external financial processing.

## Scope
This document adds manual QA scenarios only. It does not change application functionality.
