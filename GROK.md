# GROK.md — isaacperera.com

Agent orientation for this repository. Read this before changing code.

`isaacperera.com` is a personal static site for Isaac Perera (age 10): swimming, violin/strings, science, and school projects. Built on [AstroPaper](https://github.com/satnaing/astro-paper), customized into a **Mission Log / deep-space console** UI (neon aqua/violet/lime on a dark starfield). Live at https://isaacperera.com.

Astro emits static HTML into `dist/`. Hosting is **AWS Amplify** (static). **All videos, posters, PDFs, and large images live in S3** and are embedded by URL. Never commit media.

There is **one content collection** (`blog`). “Projects” is a **tag** (`project`), not a second collection or `/projects/` route.

## Do / don't

- **Do** add posts as `.md` in `src/content/blog/`. Filename (minus extension) **is** the URL slug.
- **Do** put media in `s3://isaacperera-media` (`eu-west-2`) under a month prefix (`sep-2026/`, `feb-2026/`, …).
- **Do** transcode iPhone `.MOV` (HEVC 10-bit HDR) to **H.264 High + AAC LC**, `yuv420p`, BT.709, `-tag:v avc1`, `+faststart` **`.mp4`** before upload. Raw HEVC does not play on most Android browsers.
- **Do** set S3 `Content-Type` (`video/mp4`, `image/jpeg`, `image/png`, `application/pdf`). PDFs should be `Content-Disposition: inline`.
- **Do** change post visibility/ordering only in `src/utils/postFilter.ts` and `getSortedPosts.ts`.
- **Do** import via path aliases (`@config`, `@components/*`, `@layouts/*`, `@utils/*`, …).
- **Don't** commit video/image/PDF files. `temp/` is local scratch; keep it untracked and delete after upload.
- **Don't** reintroduce a light/dark toggle. Theme is dark-only (`SITE.lightAndDarkMode: false`, `html[data-theme="dark"]`).
- **Don't** treat `tailwind.config.cjs` as live config. Tailwind 4 is wired through `@tailwindcss/vite` + `@theme` in `src/styles/base.css`.
- **Don't** put a `slug` field in the Zod schema and expect it to drive routes. Frontmatter `slug` is ignored; `getPostSlug()` uses `post.id` (the filename).
- **Don't** add one comma-separated tag string (`- swimming, fly, back`). Use one array item per tag.
- **Don't** initialize Video.js. `video.js` is in `package.json` but unused; playback is native `<video>`.

## Commands

`.nvmrc` says **21.1**, but **Astro 7.0.3 requires Node ≥ 22.12**. Local preview has been run on Node 24. Prefer a current Node 22/24 for `dev`/`build`. There is no test suite. Verification is `npm run build` succeeding and `npm run preview` looking right.

```bash
npm run dev          # http://localhost:4321
npm run build        # astro build + jampack over ./dist
npm run preview      # production build locally
npm run sync         # regenerate content-collection types after schema changes
npm run lint         # ESLint
npm run format       # Prettier (prettier-plugin-astro)
npm run format:check
```

`npm run deploy` is a stub that prints Amplify instructions. A release is: push to the Git repo connected in the Amplify Console (`amplify.yml`). Always `npm run build` first if deploying `dist/` by hand.

Husky + lint-staged run Prettier on staged files. Recent commits use `feat: add … post` (conventional). `npm run cz` is available.

Docker Compose exists (`node:18`, port 4321) and is stale — prefer local nvm.

## Stack

| Piece | Detail |
|---|---|
| Framework | **Astro 7** static site |
| UI islands | **React 19** via `@astrojs/react` (`Search`, `Card`, `Datetime`) |
| CSS | **Tailwind CSS 4** (`@tailwindcss/vite`) + `@tailwindcss/typography` |
| Content | Astro Content Collections, glob loader, Zod schema — collection name `blog` only |
| Search | Fuse.js, client-side, syncs `?q=` |
| OG images | Satori + `@resvg/resvg-js` in-process (keep `@resvg/resvg-js` in Vite `optimizeDeps.exclude`) |
| Markdown | `remark-toc` + `remark-collapse` via `@astrojs/markdown-remark` |
| RSS / sitemap | `@astrojs/rss`, `@astrojs/sitemap` |
| Video | Native HTML5 `<video>` + themed spinner in `PostDetails.astro` |

## Layout

```
src/
  config.ts              # SITE, SOCIALS, LOCALE, LOGO_IMAGE
  content.config.ts      # glob loader + Zod schema (not src/content/config.ts)
  content/blog/          # posts (.md + raw HTML embeds)
  components/            # Header, Footer, Card, Tag, Search, ShareLinks, …
  layouts/               # Layout (HTML shell + FX bg), Main, PostDetails, Posts, TagPosts, AboutLayout
  pages/                 # file-based routes
  styles/base.css        # mission-control tokens, HUD, prose, video glow, spinner, FX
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

Site-wide `og:image` (homepage, about, posts, tags, `/og.png`) is the **latest visible post** thumb from `getPostThumbUrl` + `getSortedPosts`. Individual posts keep their own image.

`SITE.postPerPage` is **3**. Future posts are hidden in production until `pubDatetime - 15min`.

### Current posts

- **Swimming**: time trials (Maidstone SC), Bromley, Medway/ASA, Kent County Relay Championships (4×50 mixed medley + mixed free; two bronze medals).
- **Strings / violin**: school concert and workshop.
- **Science**: states of matter poster (`matter_project.md`).
- **School project**: English villain poster Tim Tom (`english-project-villain.md`, tags `project` + `english`).
- **Travel**: Finland (Lapland) 2026 (`finland-lapland-2026.md`) — `MediaShowcase` mosaic + lightbox; media under `dec-2026/lapland/` with content-hash filenames.

## Routes

| Route | Source |
|---|---|
| `/` | `pages/index.astro` — hero + HUD stats (Pool / Strings / Lab) + Featured + Latest |
| `/posts/` | paginated archive |
| `/posts/[slug]/` | post detail **or** archive page number (`getStaticPaths` emits both) |
| `/tags/`, `/tags/[tag]/`, `/tags/[tag]/[page]` | tag index + filtered lists (`/tags/project/` is how school projects group) |
| `/search/` | Fuse.js |
| `/about/` | `pages/about.md` |
| `/rss.xml`, `/robots.txt`, `/og.png` | endpoints |
| `/posts/[slug]/index.png` | per-post OG |

## Theme / UI

Dark-only deep-space console. Tokens and effects live in `src/styles/base.css` and the FX layer in `Layout.astro` (grid + three drifting orbs + grain).

- Fonts: Orbitron (display), Outfit (body), IBM Plex Mono (data) — Google Fonts in `Layout.astro`
- Header: glassy `.header-bar`, callsign logo (`isaac` + `perera`), uppercase nav, mobile slide-in. No theme toggle.
- Copy/voice: "mission log", "priority signal", "incoming transmissions", "Launch adventures", "end of transmission"
- Card/tag accent from tags: swim/time → aqua (`brand`); violin/string/concert → violet (`jam`); science/matter/**project** → lime (`explore` / LAB)
- Videos: 16:9 `.media-frame`, glowing frame, themed `.media-spinner` until `loadeddata` / `canplay` / `playing`. `PostDetails.astro` injects the wrapper and sets `playsinline` for iOS. Re-runs on `astro:page-load`.

Keep the playful HUD tone. Do not flatten it back to stock AstroPaper.

`SOCIALS` in `src/config.ts` still has leftover AstroPaper entries (Facebook/Instagram/LinkedIn `active: true` with placeholder hrefs). `Socials.astro` is **unused**. Footer has no social icons. Share buttons on posts are `ShareLinks.astro`.

## Media (S3)

Bucket: **`isaacperera-media`**, region **`eu-west-2`**. Public `GetObject` via bucket policy. CORS allows `GET`/`HEAD` from `https://isaacperera.com`, `https://www.isaacperera.com`, `http://localhost:4321`. Range requests work (needed for mobile progressive playback).

Public URL shape:

`https://isaacperera-media.s3.eu-west-2.amazonaws.com/<mon-yyyy>/<file>`

Prefixes in use include `apr-2024/`, `feb-2024/`, `may-2024/`, `oct-2025/`, `nov-2025/`, `dec-2025/`, `feb-2026/`, `sep-2026/`, `dec-2026/lapland/`.

Cache-bust by putting an 8-char content hash in the **S3 key** (`IMG_1416.e297a5bd.jpg`) plus `Cache-Control: public, max-age=31536000, immutable`. Do not rely on query strings. Convert iPhone **HEIC** to JPEG with `-auto-orient`; bake video rotation into pixels (`1080×1920` portrait, no `rotate` tag). Gallery posts can use `src/components/MediaShowcase.tsx` instead of a stack of `<video>` tags.

### Video (new posts)

1. Drop source clips in `temp/` (untracked).
2. Transcode to H.264 MP4 + a JPEG poster. VideoToolbox on macOS is fine (`h264_videotoolbox`, ~5 Mbps, `colorspace=all=bt709:iall=bt2020` for iPhone HDR).
3. Upload with `--content-type video/mp4` / `image/jpeg` and long cache-control.
4. Embed:

```html
<video id="1" class="video-js vjs-default-skin" controls playsinline webkit-playsinline preload="metadata" width="1920" height="1080" poster="https://isaacperera-media.s3.eu-west-2.amazonaws.com/sep-2026/IMG_1094.jpg">
<source src="https://isaacperera-media.s3.eu-west-2.amazonaws.com/sep-2026/IMG_1094.mp4" type="video/mp4" />
</video>
```

Older posts still point at `.MOV` with `type="video/mp4"` (QuickTime). Do not copy that for new uploads.

### Images / PDFs

Rasterize PDFs with ImageMagick + Ghostscript (`magick -density 150 file.pdf[0] …`). Cap web PNG width (~1600px), 8-bit. Show the PNG in the post; wrap it in a link to the PDF (`Content-Type: application/pdf`, `Content-Disposition: inline`).

## Authoring a post

1. Upload media to S3 (month folder). Delete `temp/` copies after upload.
2. Add `src/content/blog/<slug>.md`. The filename **is** the `/posts/<slug>/` path.
3. Frontmatter pattern:

```md
---
author: Isaac Perera
pubDatetime: 2026-09-22 10:00:00
modDatetime: 2026-09-22 10:00:00
title: English Project - Villain
featured: true
draft: false
tags:
  - project
  - english
description: I was tasked with creating a fictional villain.
---

Body in Markdown. Raw HTML is fine.
```

A `slug:` key in frontmatter is leftover and unused. Prefer matching the filename.

## Hosting

`amplify.yml`: `npm ci` → `npm run build` → artifacts from `dist/`. Push to `main` auto-deploys.

- Custom domain: Amplify → Domain management. ACM certs for some flows need `us-east-1`; otherwise let Amplify manage the cert.
- DNS: apex A/ALIAS to Amplify; `www` CNAME to the Amplify domain.

Old S3 + CloudFront hosting (`s3://isaacperera-client`, distro `E1T5SR7CSIVJHT`) is retired.

## Related files

`CLAUDE.md` is the Claude Code companion (Grok also auto-loads it as a project rule). Prefer this file when the two disagree — `CLAUDE.md` still mentions a light/dark toggle and an AWS-CLI `deploy` path that no longer exist.
