## Technical Architecture, Threat Model and API Design

**Status:** Architecture for the first release  
**Prepared:** 9 December 2026   
**Implementation status:** Architecture documented; code not yet implemented in this document.

---

## 1. Architecture goals

- Deliver a fast, accessible, responsive personal-brand website.
- Keep the public website mostly static and minimise browser JavaScript.
- Keep the enquiry API separate from the frontend.
- Avoid a database, user authentication, admin interface and CRM until a real need exists.
- Protect the contact endpoint against invalid input, bots, spam, abuse and provider failures.
- Keep all secrets on the server and make external services replaceable.
- Keep the project understandable, testable and maintainable by one developer.

## 2. System architecture

```text
Visitor's browser
       |
       | HTTPS: static pages and assets
       v
Astro + TypeScript static website
       |
       | POST /api/v1/contact-inquiries (JSON)
       | exact-origin CORS allowlist
       v
Node.js 24 LTS + Express 5 API
       |
       |-- Helmet security headers
       |-- CORS allowlist
       |-- body-size limit
       |-- rate limiting
       |-- Zod input validation
       |-- request ID / safe error handling
       |
       +---- Server-side Turnstile Siteverify
       |          (secret key stays server-side)
       |
       +---- Transactional email provider API over HTTPS
                  (server-side API key)
                         |
                         v
                 Owner's notification inbox
```

No database, visitor account, cookie-based session, payment flow or admin application is required for release one.

## 3. Technology decisions

### Frontend

**Astro + TypeScript + semantic HTML + CSS.**

I Use Astro's static output for the homepage, service content, about section and project case studies. The normal page content should not require a client-side JavaScript framework. Added only small browser-side JavaScript for the mobile navigation and enhanced contact-form submission/feedback.


### Backend

**Node.js 24 Maintenance LTS + Express 5, CommonJS modules.**

I used a modular REST API. Node.js 24 remains a supported Maintenance LTS line through 30 April 2028, so using it avoids an unnecessary runtime migration during the first build. Node.js 26 is the newer Active LTS line and would be evaluated for a planned upgrade after local dependencies and hosting compatibility are verified. Express 5 supports Node.js 18 and above and provides the requested REST API foundation.

### Validation

**Zod** for server-side schema validation. Define a strict allowlist of accepted fields, maximum lengths and enumerated enquiry categories. The browser may provide helpful validation, but the API is authoritative.

### Security middleware

- `helmet` for security-related response headers, with a Content Security Policy configured to permit only the resources the site actually uses.
- `cors` with an explicit production frontend origin and separate local-development origins.
- `express-rate-limit` for an application-level submission limit.
- Express JSON parsing with a small body-size limit (initial proposal: 16 KB).

The application run as one API instance initially. An in-memory rate-limit store is acceptable only for this single-instance first release; if the API is scaled to multiple instances, I'll move to a shared rate-limit store or enforce a suitable edge limit as well.

### Bot protection

**Cloudflare Turnstile**, subject to final account and domain setup. The public sitekey may appear in the frontend. The secret key must be held only in backend environment configuration. The API must call Siteverify for every submission and fail closed if verification fails or is unavailable. Check `success` and, where supplied/configured, hostname and action. Tokens expire after five minutes and are single-use.

### Email notification

**Resend is the initial provider candidate**, using its HTTPS API rather than raw SMTP. Keep provider calls behind an `email.service.js` adapter so the provider can be changed without rewriting the route/controller. Use a fixed verified sender and fixed owner recipient. The visitor's validated email may be used as `replyTo`, never as the sender address. Do not accept user-controlled email headers, arbitrary recipients or attachments.


### Hosting strategy

- **Frontend:** static-site hosting on a CDN; a free static-site plan is suitable for development and likely for the first low-traffic release.
- **Backend:** a managed Node web service. Render is one candidate because it supports Express web services and static sites.

- **Domain:** not selected. The chosen frontend domain must be included in the backend CORS allowlist and Turnstile hostname configuration.

Final provider selection, exact region, custom-domain DNS, plan terms and current costs will be revalidated at deployment.

## 4. Application structure

Proposed repository layout:

```text
website-starter/
|-- frontend/
|   |-- public/
|   |   |-- favicon.svg
|   |   |-- robots.txt
|   |   `-- images/
|   |-- src/
|   |   |-- components/
|   |   |-- layouts/
|   |   |-- pages/
|   |   |   |-- index.astro
|   |   |   `-- work/
|   |   |-- content/
|   |   `-- styles/
|   |-- astro.config.mjs
|   |-- package.json
|   `-- tsconfig.json
|-- backend/
|   |-- src/
|   |   |-- config/
|   |   |-- controllers/
|   |   |-- middleware/
|   |   |-- routes/
|   |   |-- schemas/
|   |   |-- services/
|   |   |-- app.js
|   |   `-- server.js
|   |-- tests/
|   |   |-- unit/
|   |   `-- integration/
|   |-- .env.example
|   `-- package.json
|-- docs/
|    |-- architecture-security-api-design.md
|    |-- api-contract.md
|    |-- threat-model.md
|   `-- decisions/
|-- .gitignore
`-- README.md
```

## 5. Contact API contract

### Endpoint

`POST /api/v1/contact-inquiries`

### Content type

`application/json`

### Request body (proposed)

```json
{
  "name": "Visitor's full name",
  "email": "visitor@example.com",
  "company": "Optional organisation name",
  "category": "software-technology",
  "budget": "not-sure",
  "timeline": "within-3-months",
  "message": "A description of the enquiry and the help required.",
  "turnstileToken": "token-generated-in-the-browser"
}
```

Allowed category values:

- `software-technology`
- `finance-business-management`
- `data-business-intelligence`
- `maintenance-support`
- `consultation`
- `other`

Optional budget and timeline values should be fixed enumerations or validated text with strict limits. Do not accept arbitrary keys. The precise option labels will be defined during implementation.

### Success response

HTTP `202 Accepted`

```json
{
  "status": "accepted",
  "message": "Your enquiry has been submitted. Thank you for getting in touch.",
  "requestId": "server-generated-request-id"
}
```

The message means the provider accepted the notification request; it is not a guarantee that the recipient's inbox has delivered or displayed the email.

### Error response shape

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please check the highlighted fields and try again.",
    "requestId": "server-generated-request-id"
  }
}
```

Expected status handling:

| Status | Meaning | Client behaviour |
|---|---|---|
| 202 | Notification request accepted | Show confirmation and clear form |
| 400 | Invalid/malformed input | Show field-level or general validation feedback |
| 403 | Turnstile verification failed | Ask visitor to retry the verification |
| 413 | Request payload too large | Explain that the message is too large |
| 429 | Rate limit exceeded | Ask visitor to retry later or use another contact channel |
| 503 | Email or bot-verification provider unavailable | Preserve entered form values and offer retry/alternate contact |
| 500 | Unexpected server failure | Show a generic error with request ID; do not expose internals |

Do not return stack traces, provider response bodies, API keys, internal hostnames or submitted personal information in errors.

## 6. Submission processing flow

1. Browser validates required fields for usability and obtains a Turnstile token.
2. Browser sends JSON to the API over HTTPS.
3. API assigns/propagates a request ID.
4. Apply request-size and rate limits before expensive provider calls.
5. Validate JSON shape and field lengths with Zod; normalise whitespace.
6. Verify Turnstile token server-side with a short timeout.
7. Reject failed, expired, replayed or wrongly scoped tokens.
8. Construct a safe notification using fixed sender and recipient values. Encode visitor content as text; never render submitted content as trusted HTML.
9. Call the transactional email provider over HTTPS with a timeout.
10. Return `202` only when the provider accepts the send request.
11. Log outcome and request ID without logging message contents, full email addresses, secrets or Turnstile tokens.
12. On dependency failure, return a safe retryable response; do not silently bypass bot protection or claim the enquiry was sent.

## 7. Environment variables

Backend `.env.example` document names only:

```dotenv
NODE_ENV=development
PORT=6060
FRONTEND_ORIGIN=http://localhost:4321
ALLOWED_ORIGINS=http://localhost:4321,http://127.0.0.1:4321
TURNSTILE_SECRET_KEY=
RESEND_API_KEY=
EMAIL_FROM=
EMAIL_TO=
```

Production values must be configured in the hosting provider's secret/environment-variable settings. The public Turnstile sitekey is a frontend build-time/public configuration value and is not secret. Keep development and production Turnstile widgets/keys separate.

## 8. Threat model

| Threat / failure | Likely impact | Primary mitigations | Residual risk |
|---|---|---|---|
| Automated spam/bot submissions | Inbox abuse, provider usage, service degradation | Turnstile server verification, rate limiting, request limits, monitoring | Sophisticated bots may still pass challenges |
| Forged/replayed Turnstile token | Bypass of bot protection | Verify every token server-side; check success, hostname/action; rely on single-use/expiry controls | Provider/network outage can block genuine submissions |
| Oversized/malformed payload | Resource exhaustion or parser errors | Small JSON body limit, strict schema, field-length limits | Distributed traffic may still require edge protection |
| XSS/injection in message content | Malicious content in notification or logs | Treat input as plain text, escape HTML email output, no browser rendering of raw content, strict schema | Email clients handle content differently; test template rendering |
| Email header/recipient injection | Abuse of notification provider or mail spoofing | Fixed recipient/from/subject template; validated reply-to only; no user-controlled headers/attachments | Compromised provider key remains a risk |
| API key/secret exposure | Unauthorised email sends or bot verification abuse | Server-side environment secrets, `.env` ignored, secret rotation, least privilege | Host account compromise remains possible |
| Cross-origin browser requests | Unwanted browser-based use | Exact CORS allowlist and content-type checks | CORS is not authentication and does not stop direct non-browser clients |
| Rate-limit bypass or proxy misconfiguration | Excess requests | Configure trusted proxy only for actual hosting topology; use platform/edge limits if scaled | In-memory limit is per instance and resets on restart |
| Sensitive information submitted in form | Unnecessary privacy exposure | Minimal fields, clear warning not to submit sensitive financial/identity data, no attachments, limited logs | Email inbox/provider retains submitted information |
| Email provider outage or rejected send | Lost or delayed enquiry | Provider timeout, safe 503, preserve form values, alternate contact route, monitoring | Without a database/queue, automatic retry is unavailable |
| CORS/CSP/security-header misconfiguration | Broken features or increased browser attack surface | Test exact origins and CSP; Helmet; review after adding third-party assets | Policy changes may be needed as site evolves |
| Dependency compromise/vulnerability | Supply-chain or runtime compromise | Lockfile, minimal dependencies, `npm audit`, updates, review dependency changes | No dependency process eliminates all supply-chain risk |

## 9. Privacy and data-handling design

- Collect only what is required to respond to the enquiry.
- Do not request identity documents, bank details, passwords, payroll files or confidential financial statements through the public form.
- Do not attach visitor uploads in release one.
- No application database is introduced initially.
- Enquiries are delivered to the designated mailbox; mailbox security, access and deletion become part of the owner's data-handling obligations.
- Review the email provider's current data-processing terms, retention, subprocessors and international data transfers before production.
- Publish a privacy notice that accurately describes the actual implementation and contact route for privacy requests.

## 10. Testing strategy

### Backend unit tests

- Name, email, company and message validation.
- Invalid category, budget and timeline values.
- Whitespace normalisation and maximum lengths.
- Malformed JSON and unexpected fields.
- Email-safe text formatting/escaping.
- Consistent error response formatting.

### Backend integration tests

- Valid submission sends one notification.
- Invalid payload does not call Turnstile or email provider unnecessarily.
- Invalid/expired/replayed Turnstile token is rejected.
- Turnstile timeout/failure returns a safe failure.
- Email provider rejection/timeout returns a safe failure.
- Rate limit returns 429.
- Oversized body returns 413.
- Unapproved browser origin receives no permissive CORS response.
- Logs do not contain message text, secrets or tokens.

### Frontend tests

- Labels, keyboard navigation and visible focus.
- Required fields and error summaries.
- Loading, accepted, validation, rate-limit and provider-failure states.
- WhatsApp, email and telephone links after public contact details are confirmed.
- Mobile navigation and responsive layouts.
- Reduced motion and screen-reader announcements.

### End-to-end acceptance test

Submit a test enquiry from a deployed preview using a test Turnstile widget and test email configuration. Confirm the API response, provider acceptance and inbox receipt. Use clearly labelled test data. Do not test against real visitor data.

## 11. Architecture decision records

### ADR-001: Static Astro frontend

**Decision:** Use Astro static output for the public website.  
**Reason:** Content is mostly static; minimal JavaScript and simple deployment suit the business landing page.  
**Rejected for release one:** A large client-side framework without a demonstrated requirement.

### ADR-002: Separate Express API

**Decision:** Use the owner's current Node.js 24 LTS environment with Express 5 for the first implementation; plan an upgrade assessment for Node.js 26 Active LTS.  
**Reason:** allows clear separation of route, controller, service, middleware and validation responsibilities.  
**Rejected for release one:** Putting provider credentials or email delivery logic in the browser.

### ADR-003: No database initially

**Decision:** Not adding PostgreSQL to release one.  
**Reason:** The initial workflow is notification-only. Persistent records, CRM or enquiry tracking have not been requested.  
**Revisit when:** Searchable history, lead status tracking, analytics requiring retained records or an admin workflow becomes a real requirement.

### ADR-004: Turnstile plus server-side verification

**Decision:** Use Turnstile as bot protection and verify all tokens server-side.  
**Reason:** Client-only checks can be forged; Cloudflare requires Siteverify validation and documents token expiry and single-use behaviour.  
**Failure behaviour:** Reject the submission safely if verification cannot be completed; do not bypass verification.

### ADR-005: Transactional email API

**Decision:** Use a provider adapter and initially evaluate Resend.  
**Reason:** HTTPS API avoids managing SMTP credentials/ports; free plan may be enough for low-volume enquiry notifications.  
**Revisit when:** Domain verification, delivery needs, privacy terms or volume indicate another provider is better.

### ADR-006: Free tier for preview, reliable paid API for production

**Decision:** Free hosting may be used for development/preview, but not relying on a sleeping free web service for a customer-facing enquiry API.  
**Reason:** Provider documentation states free web services spin down after inactivity and are not intended for production.  
**Trade-off:** A small monthly hosting cost may be required for an always-on API.

## 12. References 

- Node.js Release Working Group schedule: https://github.com/nodejs/Release (Node 24 Maintenance LTS through 30 April 2028; Node 26 Active LTS as of this preparation date)
- Astro documentation: https://docs.astro.build/en/
- Astro Islands architecture: https://docs.astro.build/en/concepts/islands/
- Express production security guidance: https://expressjs.com/en/advanced/best-practice-security/
- Express 5 migration/requirements: https://expressjs.com/en/guide/migrating-5/
- Cloudflare Turnstile server-side validation: https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
- OWASP Top 10:2025: https://top10.owasp.org/
- OWASP ASVS 5.0: https://asvs.owasp.org/
- Resend pricing: https://resend.com/pricing
- Render free service limitations: https://render.com/docs/free

---

