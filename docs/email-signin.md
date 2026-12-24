# Email sign-in

The signed-out account menu leads with Create free account and a secondary Sign in action. Both open the email form directly, with the matching heading and Google beneath an alternative-method divider. The Guest card, device switching, and Save across devices disclosure are hidden in the signed-out dialog. Signed-in players retain their player management controls. After sending a code, the screen shows the destination address, hides the Google alternative, and uses compact resend/change-email controls. Email sign-in creates an account on the first verified use and signs into the same account on subsequent uses. Existing Google accounts use Supabase's account identity handling; the application binds profiles only to the verified Supabase user ID.

Design references reviewed on Mobbin: [Mixpanel's visible email form](https://mobbin.com/screens/80d98293-0bc4-48be-a191-96880a9596da) and [Jasper's focused email-code step](https://mobbin.com/flows/6f9d75c3-5a87-49bd-be6f-0fcd498f3af5).

Requesting a code does not upload progress or bind a profile. Verification uses `verifyOtp` with type `email`. A verified account follows the same profile binding and progress sync path as Google: it preserves the selected device player's progress, imports guest progress when creating a local profile, and reuses an account's existing local profile without merging a different player's history. Changed-player and cancelled attempts cannot bind a profile. Challenge details stay in memory. The UI has a 60-second resend cooldown; Supabase remains responsible for server-side expiry and rate limits.

## Production configuration

December 24 release handoff: Antigravity reports that a dedicated reviewer account
was created in Supabase and its credentials and login instructions were saved in
Play Console's Sign-in details. The optional password form added on December 21
uses normal Supabase password authentication and the verified profile binding
path. Email-code and Google sign-in remain available. Reviewer account setup is
reported complete; its credentials were not inspected or tested in this update.
Keep credentials in the private Console instructions, outside Git. See
[Google Play release status](google-play-release.md).

Configured on December 18, 2026 for the Earthling Supabase project `geowars` (`njlklquuzrezqheikcxp`). Resend has verified `auth.earthlinggame.com`; the sender is `Earthling <signin@auth.earthlinggame.com>`. Resend's Supabase integration created the SMTP credential and stored it in Supabase, outside the repository. The email provider and signup are enabled, confirmation remains required, codes have six digits and expire after ten minutes, and both signup and returning-user templates contain the code. Google remains enabled. The Site URL is `https://earthlinggame.com`, with previous Google redirects retained.

Both live code email templates include this footer: "This is an automated message. Please do not reply; this address does not receive email." The sender is configured for outbound delivery, without a receiving inbox or Reply-To address. The saved templates were read back to verify the footer and code placeholder.

The three required DNS records were added to the existing Netlify zone: the public DKIM TXT record at `resend._domainkey.auth` and the CNAME records at `rsend.auth` and `send.auth`. Existing website and mail records were preserved.

CanSpace handles domain registration; DNS is already delegated to the Netlify zone. Public NS lookup on December 18, 2026 returned `dns1.p06.nsone.net` through `dns4.p06.nsone.net`. Email setup therefore used Netlify's existing DNS access, without a CanSpace login or a nameserver change. Registrar access would be needed to change that delegation or manage registration. The Resend records and DMARC policy were read back from `dns1.p06.nsone.net` on the same date. See [Netlify DNS delegation](https://docs.netlify.com/manage/domains/set-up-netlify-dns/).

After the user reported successful sign-in with the first email placed in spam, authoritative DNS confirmed that neither the sender subdomain nor its parent had a DMARC record. An initial `v=DMARC1; p=none;` TXT policy was added at `_dmarc.auth.earthlinggame.com` and verified on authoritative DNS. This adds a DMARC policy without rejecting mail during initial validation. Inbox placement still depends on recipient filtering and sender reputation; authentication records cannot guarantee it. No reporting address was invented and no existing mail policy was replaced. See [Resend's spam-placement guidance](https://resend.com/guides/email/deliverability/why-emails-go-to-spam).

Validation: typecheck, all 378 unit tests, French/Spanish translation checks, and production build passed for the signup-first account entry changes. Tests cover signup/sign-in presentation, restored-account controls, retained email/code input, and French/Spanish headings, alongside existing progress-preservation and account-binding checks. The user requested code checks only; browser tests were not run. Phone visual review and a fresh consenting-mailbox delivery check remain outstanding. No automated production test accounts or test email were created. The user previously confirmed email receipt and successful code verification.

## Maintaining the sender

1. Configure custom SMTP with the chosen email provider and a verified Earthling sender domain. Keep SMTP credentials in Supabase, outside application source.
2. Enable the email provider, keep signup enabled, and set email OTP length to six to match this UI. Use a short code lifetime, such as ten minutes, and retain server-side send and verification limits.
3. Include `{{ .Token }}` in **both** the Confirm signup and Magic link / OTP email templates. New and returning accounts may receive different templates. Use branded subjects and code-only messages rather than requiring a redirect link.
4. Set the Site URL to `https://earthlinggame.com` and retain existing Google redirect allow-list entries. No redirect is needed to verify a code on the game screen.
5. Validate delivery and account identity handling with a consenting mailbox. Local automated tests use mocked Supabase exclusively; they never send production email or create production accounts.

References: [Supabase passwordless email](https://supabase.com/docs/guides/auth/auth-email-passwordless), [production SMTP](https://supabase.com/docs/guides/auth/auth-smtp).
