# GROK.md — isaacperera.com

Agent orientation for this repository. Read this before changing code.

`isaacperera.com` is a personal static site for Isaac Perera (age 10): swimming, violin/strings, and science. Built on [AstroPaper](https://github.com/satnaing/astro-paper), heavily customized into a **Mission Log / deep-space console** UI (neon aqua/violet/lime on a dark starfield). Live at https://isaacperera.com.

Astro emits static HTML into `dist/`. Hosting is **AWS Amplify** (static). **All videos and large images live in a separate S3 bucket** and are embedded by URL. Never commit media.

## Do / don't

- **Do** add posts as `.md` in `src/content/blog/`. Filename (minus extension) **is** the URL slug.
- **Do** embed media with `<video>` / `<img>` pointing at `https://isaacperera-media.s3.eu-west-2.amazonaws.com/…`.
- **Do** change post visibility/ordering only in `src/utils/postFilter.ts` and `getSortedPosts.ts`.
- **Do** import via path aliases (`@config`, `@components/*`, `@layouts/*`, `@utils/*`, …).
- **Don't** commit video/image files. `temp/` is local scratch; keep it untracked.
- **Don't** reintroduce a light/dark toggle. Theme is dark-only (`SITE.lightAndDarkMode: false`, `html[data-theme="dark"]`).
- **Don't** treat `tailwind.config.cjs` as live config. Tailwind 4 is wired through `@tailwindcss/vite` + `@theme` in `src/styles/base.css`.
- **Don't** put a `slug` field in the Zod schema and expect it to drive routes. Frontmatter `slug` is currently ignored; `getPostSlug()` uses `post.id` (the filename).
- **Don't** add one comma-separated tag string (`- swimming, fly, back`). Use one array item per tag.

## Commands

Node **21.1** (`.nvmrc`). There is no test suite. Verification is `npm run build` succeeding and `npm run preview` looking right.

```bash
npm run dev          # http://localhost:4321
npm run build        # astro build + jampack over ./dist
npm run preview      # production build locally
npm run sync         # regenerate content-collection types after schema changes
npm run lint         # ESLint
npm run format       # Prettier (prettier-plugin-astro)
npm run format:check
```

`npm run deploy` is a stub that prints Amplify instructions. A release is: push to the Git repo connected in the Amplify Console (uses `amplify.yml`), or upload `dist/` manually. Always `npm run build` first.

Husky + lint-staged run Prettier on staged files. Commits use Commitizen (`npm run cz`).

Docker Compose exists (`node:18`, port 4321) but is stale vs `.nvmrc` 21.1 — prefer local nvm.

## Stack

| Piece | Detail |
|---|---|
| Framework | **Astro 7** static site |
| UI islands | **React 19** via `@astrojs/react` (`Search`, `Card`, `Datetime`) |
| CSS | **Tailwind CSS 4** (`@tailwindcss/vite`) + `@tailwindcss/typography` |
| Content | Astro Content Collections, glob loader, Zod schema |
| Search | Fuse.js, client-side, syncs `?q=` |
| OG images | Satori + `@resvg/resvg-js` in-process (keep `@resvg/resvg-js` in Vite `optimizeDeps.exclude`) |
| Markdown | `remark-toc` + `remark-collapse` via `@astrojs/markdown-remark` |
| RSS / sitemap | `@astrojs/rss`, `@astrojs/sitemap` |

## Layout

```
src/
  config.ts              # SITE, SOCIALS, LOCALE, LOGO_IMAGE
  content.config.ts      # glob loader + Zod schema (not src/content/config.ts)
  content/blog/          # posts (.md + raw HTML embeds)
  components/            # Header, Footer, Card, Tag, Search, ShareLinks, …
  layouts/               # Layout (HTML shell + FX bg), Main, PostDetails, Posts, TagPosts, AboutLayout
  pages/                 # file-based routes
  styles/base.css        # mission-control tokens, HUD, prose, video glow, FX
  utils/
    postFilter.ts        # hide draft + future (beyond SITE.scheduledPostMargin)
    getSortedPosts.ts    # filter + sort by modDatetime ?? pubDatetime
    getPostSlug.ts       # canonical route slug from post.id
    getPagination.ts / getPageNumbers.ts
    getPostsByTag.ts / getUniqueTags.ts
    generateOgImages.tsx + og-templates/{post,site}.tsx
    slugify.ts           # github-slugger; used for tags and OG PNG paths
```

`public/` is static assets (favicons, default OG jpg, logo leftovers).

## Content flow

Markdown in `src/content/blog/` → Zod in `src/content.config.ts` → `postFilter` / `getSortedPosts` → layouts → static pages.

**Frontmatter schema** (`src/content.config.ts`):

| Field | Required | Notes |
|---|---|---|
| `title` | yes | |
| `description` | yes | |
| `pubDatetime` | yes | Date |
| `author` | no | defaults to `SITE.author` |
| `modDatetime` | no | used for sort + "Updated:" |
| `featured` | no | homepage "priority signal" section |
| `draft` | no | hidden by `postFilter` |
| `tags` | no | defaults `["others"]`; one string per array item |
| `ogImage` | no | image or URL; custom images must be ≥ 1200×630 |
| `canonicalURL` | no | |

Posts without `ogImage` get a generated PNG at build via `src/pages/posts/[slug]/index.png.ts`. That route slugs by **title** (`slugifyStr(title)`), not `getPostSlug()`. Post pages use `getPostSlug()`. Do not "fix" one without checking the other.

`SITE.postPerPage` is **3**. Future posts are hidden in production until `pubDatetime - 15min`.

## Routes

| Route | Source |
|---|---|
| `/` | `pages/index.astro` — hero + HUD stats (Pool / Strings / Lab) + Featured + Latest |
| `/posts/` | paginated archive |
| `/posts/[slug]/` | post detail **or** archive page number (`getStaticPaths` emits both) |
| `/tags/`, `/tags/[tag]/`, `/tags/[tag]/[page]` | tag index + filtered lists |
| `/search/` | Fuse.js |
| `/about/` | `pages/about.md` |
| `/rss.xml`, `/robots.txt`, `/og.png` | endpoints |
| `/posts/[slug]/index.png` | per-post OG |

## Theme / UI

Dark-only deep-space console. Tokens and effects live in `src/styles/base.css` and the FX layer in `Layout.astro` (grid + three drifting orbs + grain).

- Fonts: Orbitron (display), Outfit (body), IBM Plex Mono (data) — Google Fonts in `Layout.astro`
- Header: glassy `.header-bar`, callsign logo (`isaac` + `perera`), uppercase nav, mobile slide-in. No theme toggle.
- Copy/voice: "mission log", "priority signal", "incoming transmissions", "Launch adventures", "end of transmission"
- Card accent from tags: swim/time → aqua (`brand`); violin/string/concert → violet (`jam`); science/matter/project → lime (`explore`)
- Videos in `.prose` get a glowing frame

Keep the playful HUD tone. Do not flatten it back to stock AstroPaper.

`SOCIALS` in `src/config.ts` still has leftover AstroPaper entries (Facebook/Instagram/LinkedIn `active: true` with placeholder hrefs). `Socials.astro` is **unused**. Footer has no social icons. Share buttons on posts are `ShareLinks.astro` (WhatsApp/Facebook/Twitter/Telegram/Pinterest/Mail).

## Authoring a post

1. Put media in the S3 bucket (`isaacperera-media`, `eu-west-2`), typically under a month folder (`feb-2026/`, `dec-2025/`, …).
2. Add `src/content/blog/<slug>.md`. The filename **is** the `/posts/<slug>/` path.
3. Frontmatter pattern (from current posts):

```md
---
author: Isaac Perera
pubDatetime: 2026-02-28 20:44:58
modDatetime: 2026-02-28 20:44:58
title: ASA Medway Championship Gala 50m butterfly
featured: true
draft: false
tags:
  - swimming
  - butterfly
  - medway
  - asa
description: I just missed the first place.
---

Body in Markdown. Raw HTML is fine.

<video id="1" class="video-js vjs-default-skin" controls preload="auto" width="1600" height="900">
<source src="https://isaacperera-media.s3.eu-west-2.amazonaws.com/feb-2026/IMG_0414.MOV" type="video/mp4" />
</video>
```

A `slug:` key in frontmatter is leftover and unused. Prefer matching the filename.

Current posts: swimming time trials and championships (Maidstone SC, Bromley, Medway/ASA), string concert + workshop, states-of-matter science project.

## Hosting

`amplify.yml`: `npm ci` → `npm run build` → artifacts from `dist/`.

- Connect the Git repo in Amplify Console (auto-deploys on push).
- Custom domain: Amplify → Domain management. ACM certs for some flows need `us-east-1`; otherwise let Amplify manage the cert.
- DNS: apex A/ALIAS to Amplify; `www` CNAME to the Amplify domain.

Old S3 + CloudFront hosting (`s3://isaacperera-client`, distro `E1T5SR7CSIVJHT`) is retired.

## Related files

`CLAUDE.md` is the Claude Code companion (Grok also auto-loads it as a project rule). Prefer this file when the two disagree — `CLAUDE.md` still mentions a light/dark toggle and an AWS-CLI `deploy` path that no longer exist.
