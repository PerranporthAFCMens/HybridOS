# Stripe webhook: class packs only through the gym's own Stripe account (14 December 2026)

**Problem (from the 14 December audit):** when Stripe reported a paid class pack, `stripe-webhook` gave the pack to whichever gym, member and pack the payment's notes (metadata) named. Any gym owner controls their own Stripe account and can write those notes, so a small payment made through gym A's account could create a pack at gym B. `stripe-pack-buy` (the member's own confirm step) already checked the account; the webhook did not.

**Fix:** the webhook now looks up the gym's Stripe account and refuses the pack unless the payment came through that account. A refused payment is answered 200 (so Stripe does not retry it for days) with the reason in the function's logs.

**Not checked on purpose:** the amount. Within one gym the owner controls both the price and the account, and a price change between the card form and the payment must not refuse a member who paid.

**Tests:** four new cases in `web/tests/stripewebhook.test.ts`.

**Deploy:** merging does not deploy. The owner redeploys `stripe-webhook` (pasted into the Supabase function editor, JWT check off as before). No database change. All gyms; no live customers yet.
