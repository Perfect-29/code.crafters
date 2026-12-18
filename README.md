# CODE CRAFTERS

Premium digital agency website built with Next.js App Router, TypeScript, Tailwind CSS, Three.js / React Three Fiber, GSAP ScrollTrigger, Framer Motion, and Lucide.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Contact and enquiry setup

Copy `.env.example` to `.env.local` and add verified contact details. Leave unset values empty until they are ready to publish.

- `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_CONTACT_PHONE`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, and the social URL variables control the public contact links.
- `NEXT_PUBLIC_INSTAGRAM_USERNAME`, `NEXT_PUBLIC_TELEGRAM_USERNAME`, and `NEXT_PUBLIC_INSTAGRAM_URL` configure the contact icon destinations.
- `NEXT_PUBLIC_SITE_URL` sets the canonical metadata origin.
- `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` enable server-side enquiry persistence. Keep the service-role key private.
- `RESEND_API_KEY`, `ENQUIRY_TO_EMAIL`, and `ENQUIRY_FROM_EMAIL` enable the optional admin email notification fallback.
- WhatsApp Cloud API delivery requires `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ADMIN_NUMBER`, an approved `WHATSAPP_TEMPLATE_NAME` and language, and `WHATSAPP_ADMIN_OPT_IN_CONFIRMED=true` only after verifying opt-in. The approved template must accept one body text variable.
- `WHATSAPP_WEBHOOK_VERIFY_TOKEN` and `META_APP_SECRET` configure the signed delivery-status webhook at `/api/webhooks/whatsapp`.
- `CRON_SECRET` protects `POST /api/cron/enquiry-notifications`; configure an external scheduler to call it periodically for retries.

The enquiry API validates and saves the enquiry before starting notifications. The form shows success only after Supabase confirms the save; notification failures are tracked separately and do not discard the enquiry. Resend is optional. No Instagram DM notification is implemented because a username alone does not provide an eligible Instagram recipient or messaging permission.

The backend schema is defined in `supabase/migrations/20261218000000_backend_integration.sql` and `supabase/migrations/20261218160000_enquiry_notifications.sql`. Apply them in order only through the approved database release process; this implementation does not apply migrations. The current rate limiter is process-local, so deployments with multiple server instances should replace it with a shared rate-limit store.

## Routes

- `/` — Agency overview and enquiry form
- `/services/[slug]` — Service details
- `/work/[slug]` — Project concept details

## Checks

```bash
npm run lint
npm run build
```
