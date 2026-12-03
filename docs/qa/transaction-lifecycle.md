# Transaction Lifecycle Regression Checks

## Purpose
Verify that transaction records behave consistently throughout the application.

## Scenarios
- Open the transactions section.
- Create a valid income transaction.
- Create a valid expense transaction.
- Verify both transactions appear in the transaction list.
- Edit an existing transaction.
- Verify the updated details are displayed.
- Delete a transaction.
- Verify the deleted transaction no longer appears.
- Refresh the application and verify the remaining records persist.

## Expected Result
Transaction creation, editing, deletion, and persistence behave consistently without affecting unrelated records.
