# Design tokens

Source: `app/globals.css`, `app/manifest.ts`, `public/icon.svg`, and all `app/` and `components/` TypeScript/CSS files. Tailwind 4.3.5 is resolved from `node_modules/tailwindcss/theme.css`; OKLCH converted to clipped sRGB. Counts are occurrences in source, not pixels; opacity is shown separately.

| Color | Classes | Roles | Source files | Occurrences |
| --- | --- | --- | --- | ---: |
| `#000000/60%` | black | bg | `components/TeacherDrawer.tsx` | 1 |
| `#008236` | green-700 | bg | `components/StudentExperience.tsx` | 1 |
| `#016630` | green-800 | bg | `components/StudentExperience.tsx` | 1 |
| `#020618` | slate-950 | text | `components/AppBoundary.tsx`, `components/LanguageSwitcher.tsx`, `components/NetworkBadge.tsx`, `components/Presenter.tsx`, `components/StudentExperience.tsx`, `components/TeacherExperience.tsx` | 7 |
| `#0f172b` | slate-900 | bg, border | `components/LanguageSwitcher.tsx`, `components/Presenter.tsx`, `components/StudentExperience.tsx`, `components/TeacherDrawer.tsx`, `components/TeacherExperience.tsx` | 11 |
| `#1447e6` | blue-700 | bg, outline | `app/page.tsx`, `components/LanguageSwitcher.tsx`, `components/StudentExperience.tsx`, `components/TeacherDrawer.tsx`, `components/TeacherExperience.tsx` | 6 |
| `#155dfc` | blue-600 | outline | `components/Presenter.tsx` | 1 |
| `#193cb8` | blue-800 | bg | `components/AppBoundary.tsx`, `components/StudentExperience.tsx` | 7 |
| `#1c398e` | blue-900 | bg, border, ring | `components/TeacherDrawer.tsx`, `components/TeacherExperience.tsx` | 12 |
| `#1d293d` | slate-800 | bg, border | `app/page.tsx`, `components/StudentExperience.tsx`, `components/TeacherDrawer.tsx`, `components/TeacherExperience.tsx` | 6 |
| `#1d4ed8` | literal | literal | `app/globals.css` | 1 |
| `#1e40af` | literal | literal | `app/manifest.ts`, `public/icon.svg` | 2 |
| `#314158` | slate-700 | bg, border, text | `components/Presenter.tsx`, `components/StudentExperience.tsx`, `components/TeacherDrawer.tsx`, `components/TeacherExperience.tsx` | 9 |
| `#461901` | amber-950 | text | `components/TeacherExperience.tsx` | 1 |
| `#62748e` | slate-500 | bg, border | `components/Presenter.tsx`, `components/TeacherExperience.tsx` | 2 |
| `#7b3306` | amber-900 | text | `components/TeacherDrawer.tsx`, `components/TeacherExperience.tsx` | 2 |
| `#82181a` | red-900 | text | `components/TeacherExperience.tsx` | 1 |
| `#973c00` | amber-800 | border | `components/TeacherExperience.tsx` | 1 |
| `#9f0712` | red-800 | bg, border, text | `components/StudentExperience.tsx`, `components/TeacherExperience.tsx` | 4 |
| `#bb4d00` | amber-700 | text | `components/StudentExperience.tsx` | 1 |
| `#cad5e2` | slate-300 | bg, border | `components/StudentExperience.tsx`, `components/TeacherExperience.tsx` | 2 |
| `#e2e8f0` | slate-200 | bg | `components/StudentExperience.tsx` | 1 |
| `#eff6ff` | blue-50 | bg | `components/TeacherDrawer.tsx`, `components/TeacherExperience.tsx` | 2 |
| `#f1f5f9` | slate-100 | bg | `components/Presenter.tsx`, `components/TeacherDrawer.tsx`, `components/TeacherExperience.tsx` | 3 |
| `#fbbf24` | literal | literal | `public/icon.svg` | 1 |
| `#fe9a00` | amber-500 | ring | `components/TeacherExperience.tsx` | 1 |
| `#fee685` | amber-200 | bg | `components/NetworkBadge.tsx` | 1 |
| `#fef2f2` | red-50 | bg | `components/TeacherExperience.tsx` | 1 |
| `#fef3c6` | amber-100 | bg | `components/TeacherExperience.tsx` | 1 |
| `#fffbeb` | amber-50, literal | bg, literal | `app/manifest.ts`, `components/AppBoundary.tsx`, `components/StudentExperience.tsx`, `components/TeacherDrawer.tsx`, `components/TeacherExperience.tsx` | 7 |
| `#ffffff` | literal, white | bg, literal, text | `app/page.tsx`, `components/AppBoundary.tsx`, `components/LanguageSwitcher.tsx`, `components/Presenter.tsx`, `components/StudentExperience.tsx`, `components/TeacherDrawer.tsx`, `components/TeacherExperience.tsx`, `public/icon.svg` | 40 |

## Core palette and slide roles

| Role | Color | Tailwind source |
| --- | --- | --- |
| Page / slide background | `#fffbeb` | `amber-50` |
| Title and body | `#020618` | `slate-950` |
| Primary / accent | `#193cb8` | `blue-800` |
| Card | `#ffffff` | `white` |
| Highlight | `#fe9a00` | `amber-500` |
| Muted text | `#314158` | `slate-700` |

## Contrast

WCAG relative luminance: linearize sRGB at 0.04045, then L = 0.2126R + 0.7152G + 0.0722B; contrast = (lighter L + 0.05)/(darker L + 0.05). Calculated from the sRGB approximations above.

| Foreground | Background | Ratio |
| --- | --- | ---: |
| `slate-950` #020618 | `amber-50` #fffbeb | 19.44:1 |
| `slate-700` #314158 | `amber-50` #fffbeb | 9.99:1 |
| `white` #ffffff | `blue-800` #193cb8 | 8.82:1 |
| `slate-950` #020618 | `white` #ffffff | 20.16:1 |
| `slate-950` #020618 | `amber-500` #fe9a00 | 9.44:1 |

## Typography and components

- Body: `Arial, Helvetica, sans-serif`; PowerPoint fallback Arial; base 18px (`app/globals.css`).
- Primary button: `min-h-16 rounded-2xl px-6 py-4 text-xl font-bold focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-blue-700` plus `w-full bg-blue-800 text-2xl text-white shadow-lg` (`components/StudentExperience.tsx`).
- Teacher card: `min-h-32 rounded-2xl border-2 border-slate-800 bg-white p-5 text-left shadow-sm hover:bg-blue-50 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700` (`components/TeacherExperience.tsx`).
- Mic idle: `grid min-h-28 min-w-28 place-items-center rounded-full bg-blue-800 text-5xl text-white shadow-lg disabled:bg-slate-700`; listening uses `motion-safe:animate-pulse`, thinking uses `motion-safe:animate-spin` (`components/StudentExperience.tsx`). Buttons and selects have a 64px minimum (`app/globals.css`).
- Icons use emoji in student controls; app SVG uses blue, white and amber (`public/icon.svg`). Manifest specifies `#fffbeb` background and `#1e40af` theme (`app/manifest.ts`); raster icon pixel palettes were not independently extracted.
