# Kursturnier: design

## World: the Turnhalle floor
German school halls have a linoleum floor covered in overlapping painted court lines, one colour per sport.
The site is that floor seen from above. Flat paint on a floor: no shadows, glass, gradients or glow.

## Tokens
- Floor `#0E5F48`, darker floor `#0A4A38` (fields, footer), line white `#F4F7F2`, line yellow `#FFD23F` (primary action, focus).
- Text on floor: line white; secondary text a green-tinted white with contrast >= 4.5:1. Never grey.
- Course colours are paint: a curated palette of about 10 that all stand out on the floor and carry dark ink `#0B1F18`.
  The admin picks from this palette.
- Type (next/font, self-hosted): Sofia Sans Extra Condensed 800 for painted letters, numbers and headings;
  Sofia Sans for text. Include latin-ext. Tabular numerals for points.
- Lines are 3-4px solid, corners square or true court arcs. No rounded cards.

## Rangliste (signature)
Lanes, not a table with cards. Each course is a full-width lane between white lines, ordered by rank.
The course name is painted big in the course colour above its strip and wraps when long. A solid strip in the course colour runs
from the start, its length proportional to points / leader's points. Points sit large at the lane end. Rank is explicit.
Lanes grow to fill a tall screen when there are few courses. Zero and negative totals show no strip.
Semantics: an ordered list that reads "1. Platz, NAME, 120 Punkte".
Below: the latest point entries (course, amount, reason, date) as a plain ruled list.
One motion moment: the strips are painted from the start line on load (ease-out expo, <= 900ms, slight stagger).
Visible without JS; off with prefers-reduced-motion.

## Abstimmung
A ruled list of games, large touch targets, whole row toggles. A chosen row is filled with yellow paint and has a check icon.
Sticky bottom bar: "2 von 3 gewählt" and the button "Stimme abgeben". At the limit, other rows are disabled and the bar says why.
After voting: strips show results, own choices are marked, "Stimme ändern" while the round is open.
Before voting, the link "Zwischenstand ansehen" next to the intro leads to the round's result page; no vote is needed.
The voting form lists games by title; result strips are ordered by votes.
Result page `/abstimmung/[id]`: back link, title, status sentence, number of voters, strips; while open it refreshes
itself and offers "Jetzt abstimmen" or "Stimme ändern".
"Frühere Abstimmungen" below: a ruled list of closed rounds, newest first, each whole row a link with title, close date
and number of voters. Omitted when empty; a round already shown in full is not repeated.
States: no open round (show last result), closed, error, saving. A search field appears above 12 games.

## Admin
Same tokens but calm: dark-floor panels, compact ruled tables, no motion. Must work on a phone:
giving points should take seconds (tap course, amount with +/- quick values, reason, save).

## Refuse
Eyebrow labels, gradient text, hard offset shadows, emoji as icons, card grids, one-sided accent bars,
modals (except confirmation of destructive actions, inline preferred), invented courses or results in production.
