# YZ Race Coach — notes for future sessions
- Arabic RTL, Saudi-leaning simple wording, Western digits. Write tanween as `ًا`, never `اً`: WebKit draws the second form wrongly with Readex Pro.
- `src/domain` is pure and unit-tested. Invariant: the engine may shorten or soften a session, never add load. No readiness percentages.
- This repo is public. Never commit personal data. A private `profile.json` (name, heightCm, weightKg) may be added to `Payload/App.app/public/` of a downloaded unsigned IPA to pre-fill onboarding; it is git-ignored.
- `ios/` is generated in CI; native changes go in `scripts/ios-prepare.mjs` and `capacitor.config.ts`. Capacitor stays on 8 while CI uses Xcode 26.
- Playwright is pinned to 1.66.0 to match locally installed browsers. E2E tests use a fake clock; use `elapse()` for long waits.
- Lessons: do not use AnimatePresence `mode="wait"` for instructions (title stuck on the old exercise). Do not trust web `position.timestamp`.
