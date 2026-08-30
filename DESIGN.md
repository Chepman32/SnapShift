<!-- Hallmark · pre-emit critique: P5 H5 E4 S5 R5 V5 -->

# Design — SnapShift

A locked native design system for SnapShift. App screens share one visual and
interaction language; new UI extends this system instead of inventing local
colors, spacing, or motion.

## Product

- Audience: everyday mobile users reducing one image or a batch.
- Primary job: select images, choose a reduction preset, and save trustworthy results quickly.
- Tone: soft-utilitarian — calm, direct, friendly, and exact.

## Genre and structure

- Genre: modern-minimal.
- App macrostructure: Workbench. The image batch and its result are the primary content.
- Navigation: native three-tab bar with equal-width targets and one restrained selection indicator.
- Enrichment: none. Function carries the interface.

## Color

- Keep SnapShift indigo as the single brand accent.
- Use tinted semantic surfaces rather than pure black/white extremes.
- Status colors appear in icons, rules, and small badges—not as full-card floods.
- Light, dark, and system appearance modes must resolve every background, text,
  border, overlay, navigation, modal, and status-bar color.

## Typography

- Display and body: the platform system family (SF Pro on iOS, system sans on Android).
- Headings use sentence case. Uppercase is reserved for short metadata only.
- Text may scale to 1.8× without clipping; containers use `minHeight` and wrapping.
- Interactive labels stay concise and should remain on one line at supported widths.

## Spacing and shape

- Four-point spacing scale.
- Cards: 12–16 px radius, subtle border, restrained elevation.
- Controls: minimum 48 px touch target; compact icons may use `hitSlop`.
- Validate at 320, 375, 414, and 768 px widths and at 1.0×, 1.3×, and 1.8× font scales.

## Motion

- Ordinary press feedback: 120–180 ms timing, transform and opacity only.
- Springs are reserved for navigation settling, direct manipulation, and meaningful selection changes.
- Modal entrances: quiet scale/fade; exits are shorter than entrances.
- Reduced motion collapses spatial movement to a short opacity transition.
- No decorative per-card entrance choreography.

## Interaction stance

- One clear primary action per state.
- Destructive single-item actions are optimistic and offer Undo.
- Delete-all remains confirmed.
- Success is quiet and metric-led; partial failure clearly names retry scope.
- Empty, loading, partial, error, and success states are explicit.

## Content and trust

- Use verified Feather icon names through the central icon map.
- Never ship placeholder external URLs.
- Use i18next plural forms for every visible count.
- Use the typographic ellipsis (`…`) for loading and truncation labels.

## Hallmark stamp

Hallmark · genre: modern-minimal · macrostructure: Workbench · theme: Cobalt-adjacent SnapShift indigo · designed-as-app
