---
name: react-bits
description: React Bits (DavidHDev/react-bits, MIT + Commons Clause) — 221 animated React components in TypeScript + Tailwind, the stack this store uses. Text animations (split/blur/count-up/rotating words), animations (hover, cursor, image effects, borders), components (carousels, galleries, cards, docks), micro-interactions (buttons, toggles, loaders) and backgrounds. Use when the user names React Bits or one of its components, or asks for an animated effect, text animation, gallery or background for the store and a ready-made component fits. Read catalog.md to pick, then copy only that one component.
---

# React Bits for JS Fragances

Source: https://github.com/DavidHDev/react-bits (copied from `src/ts-tailwind`, the TypeScript + Tailwind variant). Licence in `LICENSE.md`: free to use inside this website; the components themselves may not be resold.

## Files

- `catalog.md` — every free component with a one-line description and its CLI name (sections: Text Animations, Animations, Components, Micro, Backgrounds). Pick from here first.
- `components/<Category>/<Name>/<Name>.tsx` — the source of each component (categories: `TextAnimations`, `Animations`, `Components`, `Micro`, `Backgrounds`).

## How to add one to the store

1. Pick in `catalog.md`, then read only that component's `.tsx`.
2. Check its imports. This project already has React 19, Tailwind v4 and `lucide-react`. Anything else (`motion`, `gsap`, `three`, `ogl`, `matter-js`, `@hugeicons/*`) must be added with npm — tell the user which package and why before adding it.
3. Copy it to `src/views/shared/bits/<Name>.tsx`, add `'use client'` at the top, keep the credit comment `// React Bits (MIT + Commons Clause) — reactbits.dev`, and adapt colours to the palette tokens (`var(--color-cream)`, `var(--color-ember)`, the Vidrio `--g-*` vars) instead of hard-coded hex.
4. Respect `prefers-reduced-motion` (render the final state), keep hover effects behind `(hover: hover) and (pointer: fine)`, and test on a phone width (390px).

## Taste for this store (the owner's feedback)

- The owner rejected 3D and busy effects ("se ve chafa", "estorba"). Prefer light, elegant motion: `BlurText`, `SplitText`, `CountUp`, `FadeContent`, `AnimatedContent`, `GlareHover`, galleries and carousels, small micro-interactions.
- Avoid WebGL backgrounds and 3D (`three`, `ogl`, shader backgrounds) on the store: heavy on cheap phones and against the design direction (see the `design-taste-frontend` skill: shops lead with photographs, no shader effects).
- One effect per section at most. Show a boceto first; publish only after the user says "sí, publícalo".
