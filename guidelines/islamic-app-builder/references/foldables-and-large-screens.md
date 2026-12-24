# Foldables, tablets, desktops, and onboarding on all of them

`android-native.md` has the platform mechanics. This is how the design changes.

## 1. Decide by room, not by device

| Width | Shape | Layout |
|---|---|---|
| under 600 | phone, closed fold | one column, bottom bar |
| 600 to 999 | open fold, small tablet | mini rail, two balanced columns |
| 1000 and up | tablet sideways, desktop | rail with names, two or three columns, hero across |
| short side under 420, wide | phone sideways | hero beside the list, no tall header |

Switch live on `resize`, keep scroll and the open item. An opened fold is nearly **square**: a phone layout stretched to it
is the usual fault, and so is a tablet layout crammed in.

## 2. The bend

- `Fold.java` asks the maker's window library by reflection (no dependency): the seam's bounds and whether it is half open.
  Declare the library optional in the manifest. Tell the page only when it changes.
- **Half open like a laptop** (`fold-h`): what you look at above the bend, what you touch below. Reader: words above,
  counter below. Qibla: dial above, words below.
- **Half open like a book** (`fold-v`): two pages, one each side; a Muṣḥaf page each side is the natural use.
- Nothing crosses the seam: no button, no line of text, no face. Leave the hinge's own width empty.
- Folding and unfolding while counting, reciting or typing loses nothing.

## 3. Containers (the fault reported most)

- Inside padding 16 to 20 px on phones, 24 to 32 on large cards; the gap between text and any edge or neighbour ≥ 12 px.
- Pills hold their text with ≥ 12 px at each side and shrink the **content** first (shorter word, then smaller size),
  never the padding. Tight rows drop items by meaning: Friday's ribbon shows this and the next, not all five.
- Nested corners: inner radius = outer radius − padding.
- Optical centring: icons in circles by their visual weight; Arabic by its x-height, not its box.
- Two cards beside each other share a baseline and a height, or are clearly different sizes. No orphan card alone in a row.

## 4. Onboarding

- On large screens it is **one scene across the whole window** with a single glass panel over it. The user rejected half
  picture, half form: it looked "weird on desktop and tablets".
- The scene is the app's own (Adhkār: the living sky at your place). It moves on with each step: choose a city and the
  masjid, trees and hour change behind the panel. The setup itself shows what the app does.
- Order: welcome → language → name (optional) → place → prayer method checked against today's times → reminders → permissions
  → one practised gesture → done. One decision per step, Back always there, Skip where it is safe.
- **Permissions:** ask one by one, each on the step that needs it, with one line of reason, then show its true state
  (Allowed, Not allowed → opens the right system page). Notifications, exact alarms, battery, location, floating window.
  At the end, one page lists what is still off and what that costs. The same list lives in Settings and re-checks on resume.
- The panel's height never jumps between steps; the button stays in one place; the keyboard never covers the field.

## 5. Prove it

`tools/desk-sweep.js` with `SIZES="280x653 344x882 360x780 390x844 673x841 701x841 841x701 884x1104 800x1280 1280x800
1333x790 1600x1000 2560x1440"` in English and Arabic: no sideways scroll, no clipped text, no control under 40 px. Then look
at the sheet yourself: a sweep finds overflow, not ugliness.
