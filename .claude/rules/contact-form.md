# Contact form and anti-spam

`app/api/contact/route.ts` sends via Resend. Conventions that must survive edits:

- **Recipients** come from the Vercel env `CONTACT_FORM_RECIPIENT_EMAIL` — a comma-separated list, no spaces — merged with `ADDITIONAL_CONTACT_RECIPIENTS` in the route. Adding a recipient is an env edit + redeploy, not a code change.
- **Honeypots fake success.** The hidden `website` text field and the invisible `aiDisclosure` checkbox return a 200 that looks identical to a real send without sending. Never "fix" them to return errors — the point is that bots can't tell.
- **`notSoliciting` is required** and returns a real 400 when unchecked. Its copy deliberately welcomes teachers/facilitators and rejects business pitches ("My message is about the jam, not a business pitch"). Keep that distinction when rewording.
- The route answers CORS preflight (`OPTIONS`) with permissive headers so the form works from preview deployments; keep `CORS_HEADERS` on every response via the `json()` helper.
