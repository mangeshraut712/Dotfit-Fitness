# Dotfit Fitness

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-5.9-007ACC?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" />
  <img src="https://img.shields.io/badge/Express.js-5-000000?style=for-the-badge&logo=express&logoColor=white" />
  <img src="https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-7-646CFF?style=for-the-badge&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Website-Live-00C853?style=for-the-badge&logo=github&logoColor=white" />
  <img src="https://github.com/mangeshraut712/Dotfit-Fitness/actions/workflows/ci.yml/badge.svg" />
  <img src="https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge" />
</p>

<p align="center"><strong>Official website for Dotfit Fitness — Baner, Pune.</strong></p>
<p align="center">A premium gym website with a React/Vite frontend, Express API backend, PostgreSQL, and an AI Health & Fitness Coach.</p>

<p align="center">
  <a href="https://mangeshraut712.github.io/Dotfit-Fitness/"><strong>Live site</strong></a>
</p>

Start with the class schedule and compare membership options. Staff access and booking services are separate from the public site.

[Gym application](artifacts/dotfit) · [API service](artifacts/api-server) · [Shared libraries](lib)

## Screenshots

Framed captures of the live site (current UI).

<div align="center">

<img src="docs/screenshots/01-home.webp" alt="Dotfit Fitness homepage: train in Baner today" width="720" />

<img src="docs/screenshots/02-pricing.webp" alt="Membership plans with transparent gym pricing" width="720" />

<img src="docs/screenshots/03-guide.webp" alt="Fitness Progression Guide with five training levels" width="720" />

<img src="docs/screenshots/04-coach.webp" alt="Dotfit AI Coach chat on the gym homepage" width="720" />

</div>

---

## Why this project stands out

- Premium landing page with strong conversion-focused design
- Trial and membership requests are saved in PostgreSQL. The form confirms a saved request only after the API returns the matching contact. An unconfirmed response keeps the draft available for editing or WhatsApp follow-up. While a request is sending, the form fields and plan buttons are disabled to keep the selected plan consistent with the request. Before submission, the contact form’s WhatsApp link asks about the selected plan. After a successful submission, it follows up on the saved request. Neither link includes contact details. If you stay with the form, focus moves to the result heading after any timed offer closes. Returning to the form puts focus on Full Name. Both moves respect an open navigation menu or coach panel, a change of focus, or scrolling away from the contact section.
- AI Health & Fitness Coach with streaming + offline fallback
- Lead management dashboard for gym staff. Search phone numbers with or without separators. CSV exports use the browser-local date in the filename.
  - CSV export pauses while a status change is saving or a failed refresh hides the lead list. Retry the refresh to export the updated list. A pending change can move leads into or out of the filtered list.
  - A status button accepts one change at a time. Release Enter before pressing it again to advance another step. When a keyboard action moves a lead out of the active filter, focus returns to that filter.
  - If a change cannot be confirmed, refresh to check the saved status before retrying. The warning clears when a later refresh returns that lead. A refresh already in progress when a save succeeds cannot overwrite that save.
- Polished SEO, metadata, and brand presentation

---

## Dotfit Fitness at a glance

| Item | Details |
|---|---|
| Address | 136/1, 5th Floor, Srushti Elegance, Old Baner-Balewadi Rd, Balewadi Phata, Pune 411045 |
| Phone | +91 95272 37213 |
| Email | Support@dotfitfitness.in |
| Founded | 2012 |
| Members | 25,000+ |
| Rating | 4.2/5 (726+ reviews) |
| Certification | K11 Certified |

### Timings

| Day | Morning | Evening |
|---|---|---|
| Mon–Sat | 6:00 AM – 12:00 PM | 4:00 PM – 10:00 PM |
| Sunday | 6:00 AM – 12:00 PM | Closed |

> 12 PM – 2 PM: rest period. 2 PM – 4 PM: trainer workout time.

### Membership

| Plan | Regular | Discounted |
|---|---|---|
| 1 Month | ₹3,500 | ₹3,000 |
| 3 Months | ₹5,500 | ₹5,000 |
| 6 Months | ₹7,500 | ₹7,000 |
| 1 Year | ₹12,000 | ₹10,000 |
| 7-Day Trial | ₹1,500 | — |
| Single Session | ₹500 | — |

### Gym details

- 2 cleaners maintain the male and female locker rooms
- Water machine supports cold, normal, and hot drinking water
- Membership transfer fee: ₹1,500–₹2,000
- Referral bonus: 1 month extension for bringing a new client on a 6–12 month membership
- All classes are free and first-come, first-served
- Front desk helps with inquiries, holidays, closures, and information
- Trainers are helpful and guide members on what to do next

---

## Design system

- Brand green: `#5c7e20` (hue 82, darkened so white text meets WCAG AA)
- Premium dark sections: `bg-gray-950`
- Display font: Oswald
- Body font: Inter
- Floating quick actions for call, WhatsApp, and AI coach

---

## AI Coach

The chatbot focuses on:

- Strength and muscle gain
- Fat loss and calorie control
- Exercise selection and form
- Gym policies and Dotfit details
- Safe training guidance

It supports:

- Streaming SSE responses
- One message at a time, including while the coach opens a new conversation
- Session memory
- Offline smart replies

---

## Tech stack

### Frontend — `artifacts/dotfit`

- React 19
- Vite 7
- TypeScript 5.9
- Tailwind CSS 4
- Framer Motion 12
- Lucide React
- React Hook Form + Zod
- @tanstack/react-query

### Backend — `artifacts/api-server`

- Express 5
- PostgreSQL
- Drizzle ORM
- Zod
- Pino
- OpenRouter via Replit AI Integrations

---

## Project structure

```text
artifacts/
├── dotfit/          # React + Vite frontend
└── api-server/      # Express API
lib/
├── api-spec/        # OpenAPI spec + codegen
├── api-zod/         # Generated validation schemas
├── api-client-react/# Generated React Query hooks
└── db/              # Drizzle schema + DB connection
```

---

## Quick start

```bash
pnpm install
pnpm --filter @workspace/db run push
pnpm --filter @workspace/api-server run dev
pnpm --filter @workspace/dotfit run dev
```

---

## API

Base path: `/api`

- `GET /api/healthz`
- `POST /api/contacts` — validated lead (name, 10–15 digit phone, email, known plan)
- `GET /api/contacts` — staff only. Requires `Authorization: Bearer $ADMIN_PASSWORD`. Returns 503 when that password is not configured.
- `PATCH /api/contacts/:id/status` — staff only. `:id` must be a positive integer. Status is `New`, `Contacted`, or `Converted`.
- `POST /api/openrouter/conversations` — returns `{ id, title, createdAt, accessToken }`
- `GET /api/openrouter/conversations` — staff only
- `GET /api/openrouter/conversations/:id` — requires header `X-Conversation-Token`
- `DELETE /api/openrouter/conversations/:id` — requires the same token
- `POST /api/openrouter/conversations/:id/messages` (SSE) — requires the same token

Coach sessions are signed with `CONVERSATION_SECRET`, or with `ADMIN_PASSWORD` when the dedicated secret is unset. Production refuses to create or read sessions when neither is set. The coach model is `meta-llama/llama-4-scout`.

## Tests

```bash
pnpm test
pnpm test:e2e
pnpm run lint
```

---

## CI / CD

GitHub Actions runs on push and pull request:

1. Install dependencies
2. Typecheck all packages
3. Lint
4. Unit and integration tests
5. Playwright end-to-end tests
6. Security audit (`pnpm audit --audit-level=high`)
7. Build frontend (`BASE_PATH=/Dotfit-Fitness/`)
8. Build API server
9. GitHub client check

On push to `main`, a separate **Deploy GitHub Pages** workflow builds the Vite app and publishes it to GitHub Pages.

---

## Live links

- Website: https://mangeshraut712.github.io/Dotfit-Fitness/
- GitHub: https://github.com/mangeshraut712/Dotfit-Fitness

`dotfitfitness.in` is not delegated in public DNS, and `https://dotfit-fitness--mbr63.replit.app/` returns 404. Neither is a live site.

---

<p align="center">Built with care for <strong>Dotfit Fitness</strong> — Baner, Pune.</p>

## Temporary page counts

From 6 December 2026 at 16:30 UTC until 5 January 2027 at 16:30 UTC, the GitHub Pages site counts visible page loads. It sends only a fixed site code to Supabase, without cookies, referrer, page URL or app content. The database keeps daily totals. Hosting providers may process standard network metadata. Do Not Track and Global Privacy Control opt out.

[Repository guide](REPOSITORY_GUIDE.md) · [Contributing](CONTRIBUTING.md) · [Agent instructions](AGENTS.md)
