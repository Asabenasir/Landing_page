# Frontend | Asabe Nasir Professional Landing page

The frontend of the Asabe Nasir professional landing page, built with Astro, TypeScript, semantic HTML and CSS.

## Technology Stack

- Astro 7
- TypeScript
- HTML
- CSS
- Minimal browser-side JavaScript
- Static-site generation

## Project Structure

```text
frontend/
├── public/
│   ├── favicon.svg
│   └── images/
├── src/
│   ├── components/
│   │   ├── Header.astro
│   │   └── Footer.astro
│   ├── layouts/
│   │   └── BaseLayout.astro
│   ├── pages/
│   │   └── index.astro
│   └── styles/
│       └── global.css
├── astro.config.mjs
├── package.json
├── package-lock.json
└── tsconfig.json
```

## Local Development

Requirements: Node.js 24.x and npm.

Install dependencies:

```powershell
npm install
```

Start the development server:

```powershell
npm run dev
```

Open:

```text
http://localhost:4321/
```

## Production Build

Generate the static website:

```powershell
npm run build
```

Generated files are placed in:

```text
dist/
```

Preview the production build:

```powershell
npm run preview
```

## Current Features

- Professional personal-brand landing page.
- Responsive page layout.
- Reusable Astro header and footer components.
- Professional profile and service sections.
- Selected project presentation.
- Technology and tools section.
- Contact form presentation.
- Custom typography and visual styling.
- Local image and illustration assets.

## Development Status

The visual landing page is under development.

The contact form is not yet connected to the Express contact API. Cloudflare Turnstile integration, form submission handling, accessibility verification, SEO and production deployment remain development tasks.

## Related Documentation

See the project root `README.md` for the complete application architecture, backend setup, security configuration and development instructions.

See `../docs/architecture-security-api-design.md` for the technical architecture and security decisions.