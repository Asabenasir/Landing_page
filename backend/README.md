# Contact API

Express 5 API for handling website enquiries. The API validates the request, verifies Cloudflare Turnstile server-side, sends an email notification through Resend and returns a safe response.

## Endpoints

- `GET /health` - liveness check; does not contact providers.
- `POST /api/v1/contact-inquiries` - accepts a validated enquiry.

## Install and run

```powershell
npm install
Copy-Item .env.example .env
# Edit .env with valid local/test values.
npm run dev
```

Run automated tests:

```powershell
npm test
```

Check JavaScript syntax:

```powershell
npm run check
```

## Test expectations

Tests inject fake Turnstile and email functions. They do not call Cloudflare or Resend and do not require real secrets. The valid test token is a local fixture and must never be used as a production token.

## Security notes

- The API does not store enquiries in a database.
- The recipient and sender are server configuration, not visitor-controlled request fields.
- The sender must be verified with the transactional email provider before production use.
- Turnstile Siteverify is mandatory for each real submission.
- In-memory rate limiting is single-instance only.
- Configure `TRUST_PROXY_HOPS` only after checking the production proxy topology.
- Do not log form content, complete email addresses, tokens or secrets.
