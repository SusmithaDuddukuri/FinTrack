# Create Transaction - FinTrack

## Purpose
Record focused manual regression checks for the FinTrack personal finance tracker.

## Test Scenarios
- Open the add transaction form
- Inspect income and expense type controls
- Enter a valid sample transaction
- Save the transaction
- Verify the new transaction appears in the list and dashboard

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
