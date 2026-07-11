---
name: drively-mobile-animation
description: Use to create or review animation, gestures, transitions, press feedback, shared-element-like continuity, or reduced-motion behavior in Drively Expo/React Native. Adapts motion principles to Reanimated without web APIs.
allowed-tools: Read, Grep, Glob
---
# Drively mobile animation

Use motion only to explain state, preserve spatial continuity, confirm interaction, or improve perceived responsiveness.

Implementation rules:
- Use React Native Reanimated and native gesture primitives already in the project.
- Prefer UI-thread worklets/shared values; avoid per-frame React state and heavy JS-thread work.
- Use `useReducedMotion` or React Native `AccessibilityInfo` and provide a low-motion or immediate-state path.
- Press feedback must begin immediately and remain interruptible.
- Frequent interactions should be subtle; reserve expressive springs/overshoot for rare, meaningful moments.
- Animate transform and opacity when possible; measure before animating layout-heavy properties.
- Never emit DOM, CSS keyframes, `window`, `document`, `matchMedia`, `prefers-reduced-motion`, Framer Motion, GSAP, hover-only behavior or `will-change` for native code.
- Verify on a device/emulator with reduced motion both enabled and disabled.

For review, assess purpose, timing, continuity, interruption, gesture velocity, reduced motion, accessibility, JS/UI thread cost, dropped frames and final-state correctness. See `references/review.md`.
