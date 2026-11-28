# Orders

Orders is TapSynk USA's standalone fulfillment workspace. It reads and updates the existing TapSynk USA Supabase database. Stripe checkout and order creation run in TapSynk USA.

## Run locally

1. Copy .env.example to .env.local and fill in the Supabase URL, publishable or anon key, service role key, and the approved fulfillment staff emails. Use the same Supabase project as TapSynk USA.
2. Set TAPSYNK_PROFILE_TABLE to the profile table used by TapSynk USA. Use profiles for the existing USA project.
3. Set TAPSYNK_CARD_PROFILE_ORIGIN to the public USA TapSynk website, https://tapsynk.com. NFC links and QR codes point to that site.
4. Run npm ci, then npm run dev. Open http://localhost:3102 and sign in with an existing staff account.

For a new USA project with the TapSynk base tables, apply `supabase/0012_order_fulfillment.sql` first.
Apply `supabase/0013_order_print_submissions.sql` to the shared USA Supabase project to enable customer artwork.
This is the same migration shipped as `0012_order_print_submissions.sql` in the USA website. Run either copy.

## Customer artwork

Customers can submit the front of a physical card from their paid individual order until fulfillment starts.
Open **Inspect & Print** to review the submitted design, download the original photo and logo, and export the front as a print-ready PNG or SVG.
The uploads are in a private storage bucket. Refresh the Orders page if the artwork links expire.

## Deploy independently

Deploy this directory as its own Next.js app. Configure the same variables on the new host. The service role key is server-side and must remain outside source control. The app uses its own session cookie. Use the same approved staff accounts as TapSynk USA.

When the new deployment is ready, set TAPSYNK_ORDERS_APP_URL in the original TapSynk USA website to the new Orders app origin and redeploy TapSynk USA to activate forwarding from its old fulfillment links.
