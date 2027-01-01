# Ankit Jangid’s portfolio

Next.js App Router site with React Three Fiber previews and Notion project articles.

## Local development

Use Node.js 22.12 or newer. Run `npm ci` and `npm run dev`, then open [localhost:3000](http://localhost:3000).

The homepage works without credentials. To load articles, put these variables in an untracked `.env.local` file and restart the server.

| Variable | Purpose |
| --- | --- |
| `NOTION_TOKEN` | Server-only token for an integration with read access to the projects database |
| `NOTION_PROJECTS_DB_ID` | Database with Name, Order and Executed properties |
| `NEXT_PUBLIC_WEBSITE_URL` | Public site origin including the protocol, set before building |

Keep the projects database limited to public material. The reader looks up every named page by slug. The [portfolio list](lib/portfolio.ts) controls the homepage, sitemap and sharing cards. See [search and sharing](docs/phase-3/README.md) for URL fallbacks.

## Verification

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. Stop the dev server before building in the same checkout because both use `.next`. Run `npm start` to serve the build.

The [workflow](.github/workflows/nextjs.yml) runs these checks and tests metadata against local fixtures. The [PR checks guide](.github/rulesets/README.md) covers enforcement and the automated Chrome preview suite. It does not publish a site. The browser checks for [3D previews](docs/phase-1-5/README.md), [articles](docs/phase-2-4/README.md) and [keyboard and motion preferences](docs/phase-2-5/README.md) can be run separately with Chrome and playwright-core.

## Hosting

Use a Next.js host or Node.js server. Project articles use [on-demand ISR and stable media URLs](docs/phase-7/README.md), which require a server runtime. See [Web Vitals](docs/phase-8/README.md) for lab checks and optional Speed Insights. Supply the public URL at build time and both Notion variables at runtime. Deploy the entire `public` directory from the build. Next generates portraits and Draco files for development and production. Production builds also copy previews, models, HDR lighting, portraits and decoders to `public/portfolio-assets/<hash>/`. Only these versioned URLs get a one-year immutable cache policy. The three Draco files share a version because the loader takes a directory URL.

Run `node docs/phase-6/check-assets.mjs http://localhost:3000` against the matching production build to verify the served files, headers and initial HTML.

The package manifest overrides Next.js 15’s nested PostCSS version to use the same patched release as Tailwind. Recheck the override with `npm ls postcss` and `npm audit` when upgrading Next.js.
