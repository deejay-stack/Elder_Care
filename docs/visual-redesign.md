# Complete visual redesign

Implemented against the existing Elder Care Direct application on 10 November 2026. The user's complete redesign attachment supersedes the earlier Phase 0.5 requirement for icons beside public navigation links: **public navigation now uses text; role sidebars retain Lucide icons**.

## Initial assessment and implementation decisions

The frontend contains 37 page modules, a shared public layout, authenticated role layout, authentication layout and settings layout. Existing reusable care components already handled forms, permission-aware navigation, appointment displays, availability selection, persistent chat, loading, confirmations and notifications. The initial family dashboard rendered in Microsoft Edge without captured page errors; a black-screen failure was not observed.

The old visual system used Segoe UI, small sidebar labels, uniform white cards, a text-only hero board and limited differentiation between dashboard sections. The redesign reuses working modules and existing Tailwind, shadcn/Radix, Lucide and Motion dependencies. Backend controllers, authentication, migrations, policies, SQL queries and scheduling services were not changed. No new direct npm dependency was needed.

## Design system

| Token                 | Value / use                                                                            |
| --------------------- | -------------------------------------------------------------------------------------- |
| Primary / hover       | `#256D65` / `#19574F`                                                                  |
| Background / surface  | `#F8FAF9` / `#FFFFFF`                                                                  |
| Text / secondary      | `#22333B` / `#566775`; secondary was selected for readable contrast                    |
| Sage / peach surfaces | `#E7F1EB` / `#F7E6DA`                                                                  |
| Headings              | Plus Jakarta Sans, variable weights 400–800                                            |
| Body / controls       | Inter, variable weights 400–800; 16 px base body                                       |
| Corners               | 18 px cards, 10–11 px controls, larger feature surfaces                                |
| Motion                | Existing 150–220 ms controls; 280 ms one-time section reveals; reduced-motion override |
| Responsive layout     | Four verified widths: 375, 768, 1024 and 1440 px                                       |

`resources/css/redesign.css` is the shared presentation layer after existing care/business-state and interaction CSS. It centralizes the new palette, typography, surfaces and responsive presentation while preserving existing status, focus and permission behavior. Dark-theme tokens are retained. Font assets are bundled through Vite so development and production resolve the same real files, without contacting an external font service at runtime. Both families use `font-display: swap`; the two Latin WOFF2 files total 75,604 bytes. SIL Open Font License files are included beside them under `resources/fonts`.

## Modified interface areas

| Component / file                                                          | Result                                                                                                                                                           |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `resources/js/layouts/public-layout.tsx`                                  | Text-only navigation, active underline, sticky scroll shadow, existing accessible mobile drawer, structured footer                                               |
| `resources/js/layouts/app-layout.tsx`                                     | Refined sidebar/topbar, desktop collapse/expand with accessible link labels, existing focus-managed mobile drawer                                                |
| `resources/js/components/care/navigation.tsx`                             | Requested public-link order and labels; existing role-specific icon mapping, titles for compact navigation                                                       |
| `resources/js/pages/welcome.tsx`                                          | Photography-led hero, coordinated entrance, steps, real services, functioning name/area discovery form, real caregiver previews, benefits, FAQs and final action |
| `resources/js/components/care/reveal.tsx`                                 | Short, once-per-mount viewport reveal that respects reduced motion                                                                                               |
| `resources/js/pages/dashboard.tsx`                                        | Separate family/caregiver language, real counts, upcoming care, role-relevant shortcuts, persisted notification updates and practical guidance                   |
| `resources/js/pages/admin/dashboard.tsx`                                  | Actual database statistics, labelled appointment-status meters, actionable review/report shortcuts and owned notifications                                       |
| `resources/js/components/care/dashboard-panels.tsx`                       | Shared quick actions and authorized recent-notification presentation                                                                                             |
| `resources/js/components/care/ui.tsx`                                     | Summary icons, caregiver initials fallback, actual reviewed qualification and listed-hours summary; existing photos preserved                                    |
| `resources/js/layouts/auth/auth-simple-layout.tsx`                        | Shared branded split layout for authentication, responsive mobile form experience, existing form behavior preserved                                              |
| `resources/css/app.css`, `resources/css/redesign.css`, `resources/fonts`  | Shared visual identity and locally bundled fonts; refined forms, tables, calendars, dialogs and public information surfaces                                      |
| `tests/Browser/redesign.spec.ts`, `tests/Browser/ui-enhancements.spec.ts` | New visual/data/navigation checks; previous public-icon assertion changed to the new explicit text-only requirement                                              |

## Imagery and truthful presentation

The built-in image generation tool produced the original hero photograph. The project asset is `public/images/care-at-home.webp` (1200 × 800, 131,344 bytes); its source is retained locally in ignored `.tools/care-at-home-source.png`. The photograph is labelled AI-generated illustrative imagery on both the landing and authentication layouts. It is not assigned to any caregiver account. Existing real uploaded profile photos, database-derived qualifications and fictional-profile disclosures remain intact. Initials are used where a profile has no photo.

Final generation prompt:

> Use case: photorealistic-natural. Asset type: editorial website hero photograph for Elder Care Direct, a nonmedical elderly care coordination platform in Bohol, Philippines. Create a premium, warm, natural lifestyle photograph: an older Filipino woman in a soft ivory blouse and a younger adult Filipina caregiver in sage casual work clothing sitting together at a wooden table in a bright, modest, comfortable tropical Filipino home. They are having a relaxed conversation with a small potted plant, gentle genuine smiles, natural skin texture, dignified older adult, respectful equal interaction. Soft morning window light, warm ivory and muted sage palette, lush garden softly blurred beyond a window, subtle film-like photographic richness. Balanced mid-shot, landscape 3:2 crop, subjects centered with breathing room, editorial photography, clean composition. No medical equipment, hospital uniform, stethoscope, distress, text, logos, badges, stars, watermarks, or UI. This is illustrative synthetic photography, not a portrait of a real registered caregiver.

## Verification and boundaries

The five new browser tests exercise real font loading, completed image delivery, public navigation without icons, actual caregiver search, each role's database-returned counts, accessible sidebar collapse/expand, four responsive widths, reduced motion, screenshots and axe checks. The full production-asset browser regression passed **29 tests**, and the MySQL backend suite passed **81 tests with 501 assertions**. Executed results and evidence paths are recorded in [testing.md](testing.md).

Initial browser checks exposed a development font URL problem and low-contrast step numbers. Bundling font files through Vite and increasing number contrast corrected those defects. Test helpers were updated to read actual Inertia responses rather than removed hydration attributes. No backend access rules were weakened to accommodate a test.

No physical-device, Safari/Firefox, manual screen-reader or older-adult usability evaluation was available. Automated viewport/axe checks do not certify complete WCAG compliance. Production hosting, external mail delivery and operator privacy decisions remain in [limitations.md](limitations.md).

Final CSS follow-ups passed four focused browser rechecks after the full regression: three public-page cases for the active indicator, disclosure, hover behavior and responsive/reduced-motion presentation, followed by the authentication case for the square checkbox and keyboard toggle. The production assets were rebuilt after each applicable refinement. No unresolved application failure was observed in the executed checks.
