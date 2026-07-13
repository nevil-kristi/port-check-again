---
name: Vercel→Replit migration
description: Key decisions, pitfalls, and patterns from porting a Next.js/Vercel app to the Replit pnpm workspace (react-vite artifact).
---

# Vercel → Replit Migration Notes

## Tailwind v4 font utilities
Define `font-poppins` / `font-rubik` inside a bare `@theme {}` block (not `@theme inline`):
```css
@theme {
  --font-poppins: 'Poppins', sans-serif;
  --font-rubik: 'Rubik', sans-serif;
}
```
These map to `font-poppins` and `font-rubik` Tailwind class names. Load fonts via Google Fonts `<link>` in index.html.

**Why:** Tailwind v4 uses `@theme` for custom tokens; `@theme inline` is for aliasing CSS vars to Tailwind color tokens.

## OpenAPI `format: email` breaks Zod codegen
Orval generates `z.email()` (Zod v4 API) for `format: email`, but the workspace uses Zod v3. Remove `format: email` from the spec; leave field as `type: string`.

**Why:** Zod v3 uses `z.string().email()`, not the top-level `z.email()` shorthand added in v4.

## `next-themes` is not Next.js
`next-themes` is a standalone React package — not a Next.js runtime dep. Safe to keep in a Vite artifact.

## Public assets in Vite
Files in `public/` must be referenced by URL string (`/portfolioLogo.png`), not imported as JS modules. Importing causes a Vite build warning. Replace `import logo from "../../public/X.png"` with `src="/X.png"`.

## layout.tsx is unused after migration
Next.js `app/layout.tsx` must be neutralized (overwrite with `export {}`). The layout (Navbar + main wrapper) moves to `src/App.tsx`'s `Layout` component.

## Resend contact route pattern
api-server contact route at `POST /api/contact` should silently succeed (log + 200) when `RESEND_API_KEY` is unset, so the form works visually even without the secret configured.
