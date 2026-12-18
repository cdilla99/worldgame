# Email sign-in

The player chooser offers Google and a six-digit email code under Save across devices. Email sign-in creates an account on the first verified use and signs into the same account on subsequent uses. Existing Google accounts use Supabase's account identity handling; the application binds profiles only to the verified Supabase user ID.

Requesting a code does not upload progress or bind a profile. Verification uses `verifyOtp` with type `email`. A verified account follows the same profile binding and progress sync path as Google: it preserves the selected device player's progress, imports guest progress when creating a local profile, and reuses an account's existing local profile without merging a different player's history. Changed-player and cancelled attempts cannot bind a profile. Challenge details stay in memory. The UI has a 60-second resend cooldown; Supabase remains responsible for server-side expiry and rate limits.

## Production configuration

Configured on December 18, 2026 for the Earthling Supabase project `geowars` (`njlklquuzrezqheikcxp`). Resend has verified `auth.earthlinggame.com`; the sender is `Earthling <signin@auth.earthlinggame.com>`. Resend's Supabase integration created the SMTP credential and stored it in Supabase, outside the repository. The email provider and signup are enabled, confirmation remains required, codes have six digits and expire after ten minutes, and both signup and returning-user templates contain the code. Google remains enabled. The Site URL is `https://earthlinggame.com`, with previous Google redirects retained.

The three required DNS records were added to the existing Netlify zone: the public DKIM TXT record at `resend._domainkey.auth` and the CNAME records at `rsend.auth` and `send.auth`. Existing website and mail records were preserved.

Validation: typecheck, all 371 unit tests, French/Spanish translation checks, and production build passed. The user requested code checks only; browser tests were authored but not run. No production test accounts or test email were created. Inbox receipt remains a manual verification step.

## Maintaining the sender

1. Configure custom SMTP with the chosen email provider and a verified Earthling sender domain. Keep SMTP credentials in Supabase, outside application source.
2. Enable the email provider, keep signup enabled, and set email OTP length to six to match this UI. Use a short code lifetime, such as ten minutes, and retain server-side send and verification limits.
3. Include `{{ .Token }}` in **both** the Confirm signup and Magic link / OTP email templates. New and returning accounts may receive different templates. Use branded subjects and code-only messages rather than requiring a redirect link.
4. Set the Site URL to `https://earthlinggame.com` and retain existing Google redirect allow-list entries. No redirect is needed to verify a code on the game screen.
5. Validate delivery and account identity handling with a consenting mailbox. Local automated tests use mocked Supabase exclusively; they never send production email or create production accounts.

References: [Supabase passwordless email](https://supabase.com/docs/guides/auth/auth-email-passwordless), [production SMTP](https://supabase.com/docs/guides/auth/auth-smtp).
