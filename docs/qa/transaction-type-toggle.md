# Transaction Type Toggle - FinTrack

## Purpose
Record focused manual regression checks for the FinTrack personal finance tracker.

## Test Scenarios
- Select income transaction type
- Select expense transaction type
- Verify active toggle styling
- Switch types before saving
- Verify the saved transaction has the selected type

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
