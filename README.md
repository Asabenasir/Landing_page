# Asabe Nasir Professional Landing Page

A personal-brand page for two primary service pillars: Software and Technology, and Finance and Business Management. Data analytics and business intelligence connect the two.

## Project status

- Stage 1: Initial business discovery captured.
- Stage 2: Available professional documents and project evidence reviewed.
- Stage 3: Sitemap, user journeys and functional requirements drafted in `docs/stage-3-website-requirements.md`.
- Stage 4: Architecture, API contract and threat model drafted in `docs/stage-4-architecture-security-api-design.md`.
- Stage 5: Initial contact API implementation scaffold created in `backend/`.
- Frontend implementation has not started.

## Architecture at a glance

- Frontend: Astro + TypeScript, static-first. To be implemented in Stage 7.
- Backend: Node.js 24 LTS + Express 5, CommonJS.
- Contact API: `POST /api/v1/contact-inquiries`.
- Bot protection: Cloudflare Turnstile, verified server-side.
- Notification: Resend HTTPS API adapter.
- Database: intentionally omitted from release one.

## Backend setup (Windows PowerShell)

Requirements: Node.js 24 LTS and npm.

1. Open PowerShell in the `backend` directory.
2. Install dependencies:

   ```powershell
   npm install
   ```

3. Create a local environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

4. Open `.env` and fill in the values. Never commit `.env`.
5. Start the development server:

   ```powershell
   npm run dev
   ```

6. Check the health endpoint in another terminal:

   ```powershell
   Invoke-RestMethod http://localhost:6060/health
   ```

7. Run the test suite:

   ```powershell
   npm test
   ```

The API will not accept contact submissions until real Turnstile and Resend credentials and a verified sender are configured. Do not use production secrets for local testing.

## Environment and secrets

See `backend/.env.example`. Keep keys only in `.env` locally or in the hosting provider's secret store in production. The `.env` file is ignored by Git.

## Important limitations

- This is a backend scaffold, not a deployed service.
- Automated tests are included but must be run after dependencies are installed.
- Provider delivery, Turnstile hostnames, CORS origins and public contact details remain to be configured and verified.
- The API uses an in-memory rate limiter. It is suitable only for the initial single-instance deployment. A shared store or edge enforcement is required before scaling horizontally.
- No enquiry database or admin dashboard is included.
