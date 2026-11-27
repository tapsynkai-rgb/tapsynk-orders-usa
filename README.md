# Orders

Orders is TapSynk India's standalone fulfillment workspace. It reads and updates the existing TapSynk India Supabase database. Stripe checkout and order creation run in TapSynk India.

## Run locally

1. Copy .env.example to .env.local and fill in the Supabase URL, publishable or anon key, service role key, and the approved fulfillment staff emails. Use the same Supabase project as TapSynk India.
2. Set TAPSYNK_PROFILE_TABLE to the profile table used by TapSynk India. Its value is usually tapsynk_profiles for a shared Supabase setup and profiles for a dedicated project.
3. Set TAPSYNK_CARD_PROFILE_ORIGIN to the public TapSynk website. NFC links and QR codes point to that site.
4. Run npm ci, then npm run dev. Open http://localhost:3101 and sign in with an existing staff account.

The India project already has the fulfillment migration. For another compatible TapSynk database, apply supabase/0012_order_fulfillment.sql once after the TapSynk billing migrations.

## Deploy independently

Deploy this directory as its own Next.js app. Configure the same variables on the new host. The service role key is server-side and must remain outside source control. The app uses its own session cookie. Use the same approved staff accounts as TapSynk India.

When the new deployment is ready, set TAPSYNK_ORDERS_APP_URL in the original TapSynk India website to the new Orders app origin and redeploy TapSynk India to activate forwarding from its old fulfillment links.
