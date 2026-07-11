# React Native motion review

- Purpose: does motion communicate state or merely decorate?
- Trigger frequency: is intensity proportional to how often it occurs?
- Response: is press/gesture feedback immediate?
- Interruptibility: can users reverse or interrupt without snapping?
- Continuity: does the destination feel spatially related to the source?
- Reduced motion: is there a tested alternative path?
- Accessibility: focus, screen reader announcements and touch targets remain correct?
- Performance: UI-thread animation, limited layout work, no per-frame React state, no unbounded loops?
- Platform: Android back, iOS gesture expectations and keyboard/safe-area behavior remain correct?
