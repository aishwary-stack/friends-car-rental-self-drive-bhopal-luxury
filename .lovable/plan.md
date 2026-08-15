# Hero section: match the mockup exactly

Rebuild the home hero so it looks like the attached reference: a full-bleed Bhopal skyline panel directly under the header, giant translucent car name behind the car, and the car sitting large and centred on the wet bridge.

## What changes visually

- The hero becomes an edge-to-edge panel that starts right below the header and ends where the skyline photo ends — no white padding around the image, no rounded card edges.
- The panel gets a fixed cinematic height (roughly 78vh on desktop, shorter on mobile) so the bridge and skyline are framed like the reference instead of being cropped by content height.
- The giant car name spans nearly the full width, translucent white, sitting behind the car. The brand line above it stays small, wide-tracked, and light grey.
- The car image is enlarged and positioned so its wheels sit on the bridge surface, overlapping the big name exactly like the reference.
- Spec line, price, Rent Now / Details buttons and the dots move over the darker lower part of the photo and switch to light text: white spec/price, solid white pill for Rent Now, translucent outlined white pill for Details.
- The social rail on the left becomes white icons over the photo.
- Below the hero the page continues on the existing light catalogue band — the photo does not extend past the hero.

## What does not change

Flow, copy, fonts, alignment, carousel behaviour, booking/details dialogs, admin price pencil, header, category grid, and footer all stay exactly as they are.

## Technical notes

- `src/styles.css`: rework `hero-bhopal` (full-bleed, min-height, `background-position: center bottom`, bottom fade into `--background`), retune `hero-title-light`, and replace the `hero-scrim` rules with dark-photo-appropriate light text shadows. Add a hero-specific title size ramp so the name fills the width.
- `src/components/HeroCarousel.tsx`: reuse the existing `onDark` styling path for the hero (spec, price, buttons, dots, social rail, pencil) alongside `titleLight`, and add a hero layout variant that overlaps the car with the title (negative margin tuned per breakpoint) and caps car width larger than today.
- `src/routes/index.tsx`: move the hero outside the `site-card` padding so it renders full-bleed, keeping the header above and catalogue band below.
- No data, backend, or business-logic changes.
