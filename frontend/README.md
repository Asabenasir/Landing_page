# Frontend | Asabe Nasir Professional Portfolio

The frontend of the Asabe Nasir professional portfolio website, built with Astro, TypeScript, semantic HTML and CSS. The website presents professional services, technical skills, selected projects and business solutions through a responsive, multi-page experience.

## Technology Stack

- Astro 7
- TypeScript
- Semantic HTML
- CSS
- JavaScript
- Poppins and Playfair Display typography
- Static-site generation
- Cloudflare Turnstile
- Express contact API integration

## Project Structure

```text
frontend/
├── public/
│   ├── images/
│   ├── favicon.svg
│   ├── favicon.ico
│   ├── robots.txt
│   └── sitemap.xml
├── src/
│   ├── components/
│   │   ├── Header.astro
│   │   └── Footer.astro
│   ├── layouts/
│   │   └── BaseLayout.astro
│   ├── pages/
│   │   ├── index.astro
│   │   └── projects/
│   │       └── nigalert.astro
│   └── styles/
│       └── global.css
├── astro.config.mjs
├── package.json
├── package-lock.json
└── tsconfig.json
```

## Local Development

Requirements:

- Node.js 24.x
- npm

Navigate to the frontend directory:

```powershell
cd frontend
```

Install dependencies:

```powershell
npm install
```

Start the development server:

```powershell
npm run dev
```

Open the local website:

```text
http://localhost:4321/
```

## Environment Configuration

The frontend uses environment variables to configure the contact form integration.

| Variable | Description |
|---|---|
| `PUBLIC_CONTACT_API_URL` | Base URL of the Express contact API. Defaults to `http://localhost:6060`. |
| `PUBLIC_TURNSTILE_SITE_KEY` | Public Cloudflare Turnstile site key used for contact form verification. |

Example local configuration:

```env
PUBLIC_CONTACT_API_URL=http://localhost:6060
PUBLIC_TURNSTILE_SITE_KEY=your-cloudflare-turnstile-site-key
```

Configure the appropriate production values in the deployment environment.

**Security note:** Only the public Turnstile site key belongs in the frontend. The Turnstile secret key, Resend API key and other private credentials must remain in the backend environment.

## Production Build

Generate the static website:

```powershell
npm run build
```

Generated files are placed in:

```text
dist/
```

Preview the production build locally:

```powershell
npm run preview
```

The static build generates the following primary routes:

```text
/
 /projects/nigalert/
```

## Current Features

### Portfolio and Navigation

- Professional personal-brand landing page.
- Responsive desktop, tablet and mobile layouts.
- Reusable Astro header and footer components.
- Hero section with professional introduction and portrait.
- Services and technical skills presentation.
- About section and contact information.
- Internal navigation between portfolio sections and project pages.

### Projects and Case Studies

- Selected project presentation for NigAlert, ThoughtShare-Dev and MGNREGA Analysis.
- Dedicated NigAlert project case-study page.
- Documentation of backend leadership, technical implementation and individual contribution areas.
- Internal project navigation from the homepage.
- Project enquiry functionality for the private NigAlert repository.

NigAlert is an ongoing collaborative project and has not yet been publicly deployed.

### Contact Form Integration

- Contact form with full name, email, enquiry category and message fields.
- Express backend API integration.
- Cloudflare Turnstile verification.
- Client-side form validation.
- Submission status and error feedback.
- API-based contact inquiry submission.

The contact form submits requests to:

```text
POST /api/v1/contact-inquiries
```

The backend handles server-side validation, security verification and email notification processing.

### SEO and Search Visibility

- Descriptive page titles and meta descriptions.
- Route-specific canonical URLs.
- Open Graph metadata.
- Twitter/X sharing metadata.
- Person structured data.
- Google Search Console ownership verification.
- XML sitemap.
- Robots.txt configuration.
- Favicon and social sharing image configuration.

## Design and Responsiveness

The portfolio maintains a consistent visual identity across its pages.

**Typography**
- Playfair Display for headings and editorial elements.
- Poppins for body text, navigation, buttons and interface elements.

**Colour palette**
- Primary background: `#1C2530`
- Secondary background: `#1D3037`
- Accent: `#E89A55`
- Light text: `#F5F2EF`
- Muted text: `#C0CCD0`

Responsive CSS breakpoints are used to adapt the homepage and project case-study pages to desktop, tablet and mobile screens.

## Deployment

The frontend is deployed as a static website on Render.

Production configuration:

| Setting | Value |
|---|---|
| Service type | Static Site |
| Root directory | `frontend` |
| Build command | `npm ci && npm run build` |
| Publish directory | `dist` |

The frontend communicates with the separately deployed Express contact API through its configured production API URL.

## Development Status

The portfolio frontend is implemented and deployed, with ongoing improvements to project documentation, search visibility and presentation.

The NigAlert case study is integrated as a dedicated internal project page. The contact form is connected to the backend service, and the website uses static-site generation for production delivery.

## Related Documentation

- See the project root `README.md` for the complete application architecture, backend setup, security configuration and development instructions.
- See `../docs/architecture-security-api-design.md` for the technical architecture and security decisions.