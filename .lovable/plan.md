# Fix real SMS OTP delivery

## Changes
- Update the provider request to send the 10-digit mobile number directly, without automatically adding the `91` prefix.
- Replace the current Velorent SMS copy with the provider-approved UDOPVL template, inserting the generated six-digit OTP into the template variable position.
- Keep OTP generation, expiry, rate limiting, attempt limits, database storage, and verification unchanged.
- Make provider-response handling accept documented successful responses while still rejecting HTTP errors or explicit provider failures.
- Keep the API key server-only and store the newly supplied value securely; it will not be added to source code.

## Verification
- Send one live OTP through the app to the supplied test number.
- Confirm the provider accepts the request and returns a delivery/message identifier.
- Confirm the generated OTP can be entered in the login dialog and successfully advances to the name step.
- If delivery is accepted but no SMS arrives, capture the provider request/message ID so the provider can trace carrier or DLT delivery without exposing the OTP or API key.

## Technical scope
- `src/lib/otp.server.ts`: align recipient formatting, approved text template, and success parsing.
- Secret store: securely replace `SMS_API_KEY` with the newly supplied credential.
- No UI, booking, document, admin, or unrelated security changes.