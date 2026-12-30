# Content author guide

Content lives in `src/content/`. The schemas in `schema.ts` are binding; `npm run validate:content` enforces them. Never edit a published ID. Correct a flawed exercise by raising its `version`.

- `sources/<academy>.ts` exports `sources: Source[]`.
- `bank/<academy>.ts` exports `bank: BankItem[]` (diagnostic only; never reuse a diagnostic item in a lesson).
- `units/<academy>.ts` exports `unit: Unit` and `lessons: Lesson[]`.
- `clips.ts` exports verified clips. Only use a clip ID listed there and only claim what its `observed` field says.

## Rules
1. Open and read a source before citing it. Store the URL you actually read, a paraphrase in your own words, confidence and limitations. Never cite from memory. No quotations longer than a short phrase.
2. Mark `verified` only when the claim, keys and explanations were checked. Otherwise use `draft`; drafts are excluded from release.
3. Items need one clearly best answer (credit 1). Use 0.5 for a defensible but incomplete answer and say why. Every distractor needs specific corrective feedback in `why`. Do not make the correct option the longest by habit; keep option lengths similar.
4. Tiers: 1 recognition, 2 basic application, 3 applied reasoning with a cue, 4 competing evidence, 5 independent evaluation of unfamiliar or conflicting evidence. No trivial rules questions above tier 1.
5. A changed number or name is not a new item. Each item needs a distinct reasoning demand.
6. Separate observation, inference and coaching cue. Film cannot reveal force, injury risk or exact 3D angles.
7. Recovery and youth training: general education only. No diagnosis, treatment, supplement advice, calorie targets, weight goals or velocity promises. Direct pain and illness to a trusted adult and qualified clinician.
8. Write for a competitive 12-17 year old: concrete, respectful, plain. No real names, schools, clubs or locations of players. No shame.
9. Do not use em dashes. Use straight quotes in code.
10. `equivalent` lists same-concept, same-tier or adjacent-tier items that can replace an item with unavailable media. It stays in the same academy. Between two items without film it must be symmetric. A film item must list at least one item without film.

## Film
- Every clip in `clips.ts` streams from a freely licensed file on Wikimedia Commons. Check the licence on the file page, credit the creator and never copy, cover or cache the video.
- Look at the actual frames before writing `marks`, `observed` or a `frame` exercise. A thumbnail, title or transcript is not enough.
- All times are seconds in the original file. Slowed clips must set `slowMotion: true`, and no exercise may use them to judge real time.
- Do not use footage of identifiable young players.
- `build.ts` has short helpers for writing exercises and steps.
