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
- `RESEND_API_KEY`, `ENQUIRY_TO_EMAIL`, and `ENQUIRY_FROM_EMAIL` enable delivery of the project enquiry form through Resend.

The form validates input in the browser and on the server. Until email delivery is configured, the API responds with a clear configuration error rather than showing a false success.

## Routes

- `/` — Agency overview and enquiry form
- `/services/[slug]` — Service details
- `/work/[slug]` — Project concept details

## Checks

```bash
npm run lint
npm run build
```
