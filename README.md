
# Asabe Nasir | Professional Portfolio

A professional personal-brand website showcasing Asabe Nasir's work and capabilities across software engineering, technology, finance, business management, data analytics and business intelligence.

The website is designed to communicate professional expertise, present selected projects, explain services and provide a secure contact channel for prospective clients and collaborators.

## Project Status

The project is under active development.

### Frontend
The initial website implementation has been created using Astro, TypeScript, semantic HTML and CSS.

Current features include:
- Professional landing page and introductory hero section.
- Profile portrait and supporting visual assets.
- Selected projects and portfolio presentation.
- Skills, services and technology sections.
- About section.
- Responsive page layout.
- Contact form interface.

### Backend
The initial contact API implementation has been created using Node.js and Express.

Current capabilities include:
- Contact enquiry endpoint.
- Server-side request validation using Zod.
- Cloudflare Turnstile verification.
- Transactional email notification through Resend.
- Security middleware and rate limiting.
- Request identification and safe error handling.
- Automated tests.

### Remaining Development Work
- Connect the frontend contact form to the Express API.
- Implement Cloudflare Turnstile on the frontend.
- Add accessible submission, loading, success and error feedback.
- Complete accessibility and responsive design verification.
- Review SEO, metadata and website performance.
- Configure production credentials, hosting and domain.
- Perform end-to-end production-readiness testing.

The contact form is not yet connected to the Express API and should not be treated as operational.

## Technology Stack

### Frontend
- Astro 7
- TypeScript
- Semantic HTML
- CSS
- Minimal browser-side JavaScript
- Static-site generation

### Backend
- Node.js 24.x
- Express 5
- CommonJS
- Zod validation
- Helmet security middleware
- CORS
- Express Rate Limit
- Cloudflare Turnstile
- Resend email API

### Development Tools
- Git
- GitHub
- npm
- Visual Studio Code
- PowerShell

## Project Structure

```text
website-starter/
|
|-- backend/
|   |-- src/
|   |   |-- config/
|   |   |-- controllers/
|   |   |-- middleware/
|   |   |-- routes/
|   |   |-- schemas/
|   |   |-- services/
|   |   |-- app.js
|   |   |-- server.js
|   |   `-- server-lifecycle.js
|   |
|   |-- tests/
|   |-- .env.example
|   |-- package.json
|   `-- README.md
|
|-- docs/
|   |-- architecture-security-api-design.md
|   `-- frontend-plan.md
|
|-- frontend/
|   |-- public/
|   |   `-- images/
|   |
|   |-- src/
|   |   |-- components/
|   |   |-- layouts/
|   |   |-- pages/
|   |   `-- styles/
|   |
|   |-- astro.config.mjs
|   |-- package.json
|   `-- README.md
|
|-- .gitignore
`-- README.md
```

## Requirements

- Node.js 24.x
- npm
- Git

Check your installed versions:

```powershell
node --version
npm --version
```

Node.js 24.x is the common runtime target for both applications.

## Local Development

The frontend and backend run independently. Open two PowerShell terminals.

### 1. Start the Frontend

In the first terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Open the local website:

```text
http://localhost:4321/
```

### 2. Start the Backend

In the second terminal:

```powershell
cd backend
npm ci
Copy-Item .env.example .env
```

Open `backend/.env` and configure the required local test values.

Start the API:

```powershell
npm run dev
```

### 3. Check the Backend Health

Open another terminal:

```powershell
Invoke-RestMethod http://localhost:6060/health
```

A successful health response confirms that the API server is running.

## Contact API

### Available Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | API health check |
| POST | `/api/v1/contact-inquiries` | Submit a contact enquiry |

The contact endpoint validates incoming data, verifies the Turnstile token and requests an email notification through Resend.

### Contact Form Integration Status

The frontend contact form still requires integration with the backend API.

The planned integration will include:
- Client-side form validation.
- Turnstile token generation.
- Secure API submission.
- Accessible success and failure messages.
- Preservation of entered information when submission fails.

## Environment Variables and Secrets

Backend environment configuration is documented in:

`backend/.env.example`

Keep all private credentials in the local `.env` file or your production hosting provider's secret manager.

Never commit:
- API keys.
- Turnstile secret keys.
- Private credentials.
- Production environment files.

The `.env` file is excluded through Git ignore configuration. The `.env.example` file should remain tracked.

## Testing

Run backend tests:

```powershell
cd backend
npm test
```

Check backend JavaScript syntax:

```powershell
npm run check
```

Build the frontend:

```powershell
cd frontend
npm run build
```

Preview the production frontend build:

```powershell
npm run preview
```

## Security Considerations

- The backend validates submitted data on the server.
- Turnstile verification must be performed server-side.
- Email credentials remain on the backend.
- CORS should allow only explicitly approved frontend origins.
- Rate limiting is currently in-memory and intended for a single API instance.
- Do not log contact message contents, credentials, tokens or unnecessary personal information.
- No enquiry database or administrative dashboard is included in the initial release.

## Documentation

Additional technical documentation:

- [Frontend Documentation](frontend/README.md)
- [Backend Documentation](backend/README.md)
- [Architecture, Security and API Design](docs/architecture-security-api-design.md)

## Development Roadmap

1. Complete frontend and backend contact form integration.
2. Improve portfolio project presentations and case studies.
3. Complete responsive design and accessibility verification.
4. Implement SEO and performance optimisation.
5. Complete security and production configuration.
6. Deploy the website and verify the live experience.

---

**Project:** Asabe Nasir Professional Portfolio  
**Frontend:** Astro + TypeScript  
**Backend:** Node.js + Express  
**Repository:** Asabenasir/Landing_page
