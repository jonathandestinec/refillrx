# RefillRx — checkpoint 2: photo shortlist (5 Dec 2026)

Contact sheet (private artifact, picks are made there): https://claude.ai/artifact/2KVdZh7pURNNqFiU87PApZ

Sourced through the Unsplash API search endpoint (about 300 results across 13 queries),
cut to three candidates per shot. Unsplash License; credit the photographer wherever a photo ships.

**Status: picked by the user (5 Dec 2026).** The grade applies to all six.

| Shot | Pick | Unsplash | Photographer | Watch for |
|---|---|---|---|---|
| 1. Morning kitchen table | 1A | [u1QfqxhsrXQ](https://unsplash.com/photos/u1QfqxhsrXQ) | Aimee Giles | Mirrored in the hero so the left third stays quiet |
| 2. Hands opening a pill organiser | 2B | [updXQw_ftMA](https://unsplash.com/photos/updXQw_ftMA) | Nappy | — |
| 3. At the window with a mug | 3B | [tK5e204O1VE](https://unsplash.com/photos/tK5e204O1VE) | Toa Heftiba | Mug lettering: crop or keep it out of focus |
| 4. Calendar with a date circled | 4A | [P1kP-BfIelI](https://unsplash.com/photos/P1kP-BfIelI) | Glen Carrie | Plain white; relies on the grade for warmth |
| 5. Pharmacy bag by the door | 5B | [Dk7vG3MJ3hU](https://unsplash.com/photos/Dk7vG3MJ3hU) | Brando Makes Branding | Marble and flat light read as a mock-up; no keys or door |
| 6. Older hands holding a mug | 6C | [yTEpZZ4UoWE](https://unsplash.com/photos/yTEpZZ4UoWE) | Jonathan Hunt | Glass reflections and cooler light; crop tight |

## Grade (sample shown on 1A and 2A)

Plain CSS so the app can apply it to any photo:

```css
.graded img { filter: sepia(.16) saturate(.86) contrast(.88) brightness(1.04); }
.graded::before { /* warm wash */ background: #f2cf9c; mix-blend-mode: soft-light; opacity: .35; }
.graded::after { /* grain: SVG feTurbulence fractalNoise, baseFrequency .9 */ mix-blend-mode: overlay; opacity: .22; }
```

## 1. Morning kitchen table

Hero. Quiet left third for the headline and the next-refill card.

> Gap: No Unsplash frame has the full set (cup, pill box and phone together). Frame 1A is the strongest base for the hero.

| Frame | Unsplash | Photographer | Note |
|---|---|---|---|
| 1A | [u1QfqxhsrXQ](https://unsplash.com/photos/steaming-mug-on-wooden-table-u1QfqxhsrXQ) | Aimee Giles | Closest to the brief: window, steam, long shadow. Portrait original with the mug left of centre, so a landscape hero needs a wide crop or the headline set over the bright window. |
| 1B | [lYz_ak6rxwk](https://unsplash.com/photos/white-ipad-on-brown-and-white-stripe-textile-lYz_ak6rxwk) | montatip lilitsanong | Blind shadows give the morning feel, but contrast runs harder than the family. A tablet, not a phone. |
| 1C | [AIxYrWL0Rqg](https://unsplash.com/photos/white-medication-pill-on-brown-wooden-table-AIxYrWL0Rqg) | Yvette S | The only clean medication still life in soft window light. Loose capsules can read as spilled; best used tight on the bottle. |

## 2. Hands opening a pill organiser

The routine. Close, tactile.

| Frame | Unsplash | Photographer | Note |
|---|---|---|---|
| 2A | [_04ev82q-s0](https://unsplash.com/photos/person-holding-white-and-green-plastic-container-_04ev82q-s0) | Towfiqu barbhuiya | The exact gesture: lid open, pill going in. Light is cooler and flatter; the grade has to do more work here. |
| 2B | [updXQw_ftMA](https://unsplash.com/photos/a-person-holding-a-stack-of-money-updXQw_ftMA) | Nappy | Older hands on a weekly organiser, warm wood. Same photographer and set as the next frame. |
| 2C | [NRRlsyPC1fI](https://unsplash.com/photos/a-hand-holding-a-stack-of-paper-money-NRRlsyPC1fI) | Nappy | Organiser with the days readable. More of a product shot; hands are secondary. |

## 3. At the window with a mug

People as atmosphere. Sky space for the reminder chip.

| Frame | Unsplash | Photographer | Note |
|---|---|---|---|
| 3A | [N6gb7cIWl2A](https://unsplash.com/photos/person-holding-cup-on-window-N6gb7cIWl2A) | Inna Mikova | Hand and mug on the sill with open sky above: room for the reminder chip. Cool daylight. |
| 3B | [tK5e204O1VE](https://unsplash.com/photos/person-holding-white-ceramic-mug-tK5e204O1VE) | Toa Heftiba | Seen from behind, mug held at a snowy window. Strong sense of home; the mug has lettering that would need to stay soft. |
| 3C | [iSPMCYZ-v-A](https://unsplash.com/photos/a-woman-holding-a-cup-looking-out-a-window-iSPMCYZ-v-A) | Patrik László | Partial figure from behind with autumn outside. Warmest of the three, but less sky space. |

## 4. Calendar with a date circled

The three-day reminder as a still life.

> Gap: No fridge or wall calendar with a circled date in warm light turned up; these are desk calendars.

| Frame | Unsplash | Photographer | Note |
|---|---|---|---|
| 4A | [P1kP-BfIelI](https://unsplash.com/photos/a-close-up-of-a-calendar-with-a-red-marker-P1kP-BfIelI) | Glen Carrie | A date circled by hand, nothing else in frame. Plain white; no home context. |
| 4B | [XWTrHfOoMqw](https://unsplash.com/photos/a-calendar-with-the-word-jan-on-it-XWTrHfOoMqw) | Behnam Norouzi | Window-blind light across a calendar, which ties it to the family. No date is circled. |
| 4C | [tT2DSShVDTI](https://unsplash.com/photos/marker-on-calendar-tT2DSShVDTI) | Eliza Diamond | Marker resting on a desk calendar. Holiday labels (Christmas Eve, New Year's Eve) are legible. |

## 5. Pharmacy bag by the door

“Ready for pickup”, seen at home.

> Gap: Weakest shot. Nothing on Unsplash shows a pharmacy bag by the door with keys. Options: reshoot it, or accept a bag-only frame and drop the keys.

| Frame | Unsplash | Photographer | Note |
|---|---|---|---|
| 5A | [jjAVhJc8v08](https://unsplash.com/photos/a-wooden-table-with-a-white-sheet-on-it-jjAVhJc8v08) | Bree Anne | Paper edge in window light on a wooden table. Best light of the three, but it does not read as a bag at small sizes. |
| 5B | [Dk7vG3MJ3hU](https://unsplash.com/photos/a-brown-paper-bag-sitting-on-top-of-a-marble-counter-Dk7vG3MJ3hU) | Brando Makes Branding | Clearly a paper bag. Marble top and flat lighting feel like a product mock-up, not a hallway. |
| 5C | [oANfa-d9vr8](https://unsplash.com/photos/silver-key-on-tabletop-oANfa-d9vr8) | Zan Lazarevic | Keys on warm wood with shallow focus. Only half of the shot on its own. |

## 6. Older hands holding a mug

Trust and care. Empty and offline states.

| Frame | Unsplash | Photographer | Note |
|---|---|---|---|
| 6A | [KcXjKdhQ0lQ](https://unsplash.com/photos/woman-holding-white-cup-KcXjKdhQ0lQ) | Wonderlane | Older hands, pale mug, lace collar. Chin and mouth are in frame, which breaks the no-faces rule unless cropped. |
| 6B | [likziualEL4](https://unsplash.com/photos/a-person-holding-a-cup-of-coffee-on-a-plate-likziualEL4) | Enes Bayraktar | Older hand with a tea glass on a wooden sill, warm side light. Portrait; tight crops only. |
| 6C | [yTEpZZ4UoWE](https://unsplash.com/photos/a-close-up-of-a-persons-hand-on-a-plate-yTEpZZ4UoWE) | Jonathan Hunt | Older hand beside a cup, through glass. Reflections make it busy and cooler than the family. |
