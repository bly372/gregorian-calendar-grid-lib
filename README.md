# gregorian-calendar-grid-lib

Builds a fixed 6x7 grid of `Date` objects for any Gregorian month, with a
configurable week start day.

```js
import { buildMonthGrid, WEEK_STARTS } from 'gregorian-calendar-grid-lib';

const grid = buildMonthGrid(new Date(2024, 2, 15), {
  weekStart: WEEK_STARTS.MONDAY,
});

// grid is 6 rows of 7 Dates. grid[0][0] is Monday 2024-02-26,
// and grid[5][6] is Sunday 2024-04-07.
for (const week of grid) {
  console.log(week.map((d) => d.getDate()).join('\t'));
}
```

## Exports

- `buildMonthGrid(anchor, options?)` — returns `Date[6][7]`.
- `buildMonthGridFlat(anchor, options?)` — returns the same 42 `Date` objects
  as a flat array in reading order.
- `startOfWeek(date, weekStart?)` — the first day of the week containing `date`.
- `addDays(date, days)` — a new `Date` shifted by whole calendar days.
- `isSameDay(a, b)` — compares two `Date`s by local calendar day.
- `WEEK_STARTS` — frozen map of week-start names to day indices, e.g.
  `WEEK_STARTS.MONDAY === 1`.
- `DEFAULT_WEEK_START` — `0` (Sunday).

`options.weekStart` accepts either a number in `[0, 6]` or one of the names in
`WEEK_STARTS`. Anything else throws.

## Why this exists

Calendar UIs need a rectangular grid whose height never changes, otherwise the
page jumps as the user pages from a 4-row month to a 6-row one. Many date
libraries return only the days of the month and leave the padding to the caller,
which means every consumer re-implements the same off-by-one week arithmetic.
This library does that arithmetic once and always returns six rows.

The trade-off is that the grid is wider than the month for short months: for
February 2015 starting on a Sunday, the first row contains February 1 through
February 7, but for a month like March 2024 the first row is entirely February.
The library does not mark which cells fall inside the anchor month, because
callers disagree about whether they want that flag, a CSS class, or nothing at
all. Use `isSameDay(cell, anchor)` if you need to distinguish them.

## Edge to know about

The grid is built from local-time `Date` objects, and `addDays` shifts the date
component rather than adding milliseconds. This is deliberate: adding
`86_400_000` ms across a daylight-saving transition lands on the wrong calendar
day. As a consequence, the `Date` objects carry the local time of the anchor
when the anchor is the first of the month, and `00:00:00` otherwise. Compare
cells with `isSameDay` rather than `getTime()` unless you control the clock.

No function in this library reads the current time. If you need "this month",
pass `new Date()` yourself.
