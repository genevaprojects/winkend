# Working on Winkend

Use Node 24. Run `npm run dev`, then `npm run check`. No npm dependencies or production credentials are needed. Edit the plain HTML, CSS and JS in public/. Keep changes focused. The public repository excludes private operator records.

## Product rules

- Preserve SG and KL as separate cities with local currency and UTC+8 time. Test midnight, the New Year boundary, expiry, and a narrow screen.
- Show only explicitly shared interest cards. Never infer a gender or dating preference. Keep private preferences, names, schedules, location history, contact details, visit counts and keys off the public feed. A card is not proof of attendance.
- Keep public output fields allowlisted in SQL. Check mutual preferences server-side. Never trust browser input for identity, access control or moderation.
- Private invitations use a high-entropy fragment, one claim and host confirmation. Keep invitation secrets out of analytics and requests for third-party resources. Do not log raw requests. Test declines, cancellations, races and refreshes.
- Do not imply verification, a booking, a real member or staff availability without evidence. The stranger matching release is still paused. No member invitations or unsolicited messages from development.
- Keep the live website independent of code experiments. Use feature branches, synthetic fixtures and a staging database. Do not migrate the live service or deploy to production without the owner's approval.
- Never put server keys or campaign credentials in Git. Do not run the fresh-install SQL over a populated project. Use additive migrations for existing installations.

## High-value next work

1. Add sign-in, recovery and explicit revocation that survive a device change, with a migration for local plans.
2. Add separate private eligibility and portrait review, signed review events, audit trails and staffed report handling.
3. Tie each proposed introduction to two current approvals and two independent decisions. Show each participant an approved photo only with specific consent. Test withdrawals before and after acceptance.
4. Add opt-in reminders, no-show handling, an accessible rescheduling flow and measured conversion from plan to mutual feedback. Do not count tests as users.
