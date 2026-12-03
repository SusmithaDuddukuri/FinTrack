# Transaction Form Validation QA Scenarios

## Purpose
Verify validation behavior when users create or edit transactions.

## Scenarios
- Open the transaction form.
- Submit the form without an amount.
- Enter an amount of zero.
- Enter a negative amount.
- Enter a valid positive amount.
- Leave the description empty where optional.
- Verify a valid account is selected.
- Submit a valid transaction.
- Verify invalid submissions do not create unintended records.

## Expected Result
Invalid transaction values are rejected and valid transactions are saved with the intended details.
