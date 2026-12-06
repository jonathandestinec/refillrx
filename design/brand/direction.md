# RefillRx — direction brief (5 Dec 2026)

Agreed with the user at checkpoint 1. No project references sent; the brand-studio
moodboard is the craft background.

1. **World:** the routine at home. Morning window light on a kitchen table, a pill
   box, a cup, a calendar, a phone on the counter, a paper pharmacy bag by the door.
   The habit of staying on schedule, not the clinic.
2. **Photography:** about 60% people (hands, backs, partial figures, never faces
   endorsing anything), 40% quiet still lifes. One family: soft window daylight,
   morning, low contrast, close-to-mid lens, warm.
3. **Loudness:** calm. Zero expressive devices. Trust comes first; richness lives
   in the photo.
4. **Retired:** the hand-drawn doodles and the black + lime palette.
5. **Colour:** warm neutral ground, colour taken from the photographs, one small
   signal accent for state (due / ready).
6. **Type:** one soft, characterful display face plus a quiet text face and a mono
   for metadata (dates, order states). No spiky serifs for a care brand.
7. **Product UI:** one calm moment per section, floating on the photo: the next
   refill card, the "ready for pickup" state, the reminder. Real-sounding data,
   labelled as an example.
8. **Pages:** one idea per section (headline ≤ 5 words + one line + one object);
   app screens get one headline and one primary action. Grandmother test on copy.

## Checkpoint 2: shot list (images pending)

Source from the Unsplash API (`UNSPLASH_ACCESS_KEY`, header
`Authorization: Client-ID <key>`). Openverse was too low quality; Unsplash and
Pexels pages block scripted browsers. Show 2–3 candidates per shot on a contact
sheet and let the user pick before laying anything out.

| # | Shot | Why |
|---|---|---|
| 1 | Morning kitchen table in window light: cup, pill box, phone | Hero. Quiet left third for headline and the next-refill card |
| 2 | Hands opening a weekly pill organiser | The routine. Close, tactile |
| 3 | Person at a window from behind or in part, holding a mug | People as atmosphere. Sky space for the reminder chip |
| 4 | Wall or fridge calendar with a date circled | The three-day reminder as a still life |
| 5 | Paper pharmacy bag on a table by the door, keys beside it | "Ready for pickup", seen at home |
| 6 | Older hands holding a mug, soft light | Trust and care. Empty and offline states |

Family: soft window daylight, morning, low contrast, close-to-mid lens, warm.

## Next steps
1. Checkpoint 2: contact sheets per shot from Unsplash, user picks; show the
   grade + grain on one sample first. **Sheet ready, waiting on picks:** see
   `checkpoint-2.md`. Shot 5 (bag by the door) has no good stock match.
   Checkpoints 2–4 are laid out together on the Design canvas
   https://claude.ai/artifact/1DvuAvYesJ9DfPxGuw3L3p (photos, grade, four
   faces, two palettes, hero frame with face/palette tweaks).
   **Photos picked:** 1A, 2B, 3B, 4A, 5B, 6C (see `checkpoint-2.md`).
   Next: pick one face and one palette.
2. Checkpoint 3: 3–4 display faces on a real frame + 2 palettes over the photos.
3. Checkpoint 4: one hero frame.
4. Full Design canvas (cover, type, colour, photography, components, homepage +
   OG card, patient and pharmacist screens), then implement in the app.
