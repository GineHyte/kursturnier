# Kursturnier: product

Website for a tournament between the courses (Kurse) of a Studienkolleg.
Audience: international students, mostly on phones, sometimes on a projector in a hall.
UI language: German, simple (B1/B2), informal "ihr/du".

## Pages
- `/` Rangliste: every course and its points. The home page.
- `/abstimmung`: the whole Studienkolleg votes on the next games. Lists earlier rounds.
- `/abstimmung/[id]`: standing of the open round or result of a closed one.
- `/admin`: password-protected. Courses, points, games, votes.
More pages will follow, so navigation is driven by one list in `src/lib/nav.ts`.

## Rules
- Courses: name (unique, at most 40 characters), colour. Created by the admin; never hardcoded.
- Points are a ledger, never an editable total. Entry = course, amount (integer, may be negative, not 0),
  reason, optional game, timestamp. Total = SUM. Wrong entries can be deleted.
- Equal totals share a rank (1, 2, 2, 4).
- Games: title, short description, status `idea` | `selected` | `played`. The catalogue is large and reusable.
- Voting round: title, max_choices (set by admin), status `draft` | `open` | `closed`, options = chosen games.
  At most one round is open at a time.
- One ballot per browser per round (signed httpOnly cookie, no login; accepted trade-off: can be cheated).
  A ballot holds 1..max_choices games and can be changed while the round is open.
- Everyone can see the current standing of the open round and the results of closed rounds, also without voting.
  Drafts are never visible to the public. Voter hashes never leave the server.
- The admin can delete any round (draft, open or closed) together with its ballots. Games stay as they are.
- After closing, the admin marks winning games as `selected`; nothing is selected automatically (ties are possible).
- No personal data: no names, emails or IP addresses stored in the database.
