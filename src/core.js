// Core grid-building logic for gregorian-calendar-grid-lib.
//
// The library deliberately works with local-time Date objects and never calls
// Date.now() or new Date() with no arguments. Every entry point that needs a
// "today" takes it as an argument, which keeps the whole module deterministic
// and testable without mocking the global clock.

/**
 * Week-start identifiers mapped to the JavaScript day index (0 = Sunday).
 *
 * Exposing a frozen plain object rather than a TypeScript enum keeps the
 * runtime output free of generated helper code and lets plain JS consumers use
 * the same names.
 */
export const WEEK_STARTS = Object.freeze({
  SUNDAY: 0,
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
});

/**
 * Default week start. Sunday (0) is the default because it matches the
 * `Date.prototype.getDay()` convention, so the common case needs no
 * translation step.
 */
export const DEFAULT_WEEK_START = 0;

/**
 * Normalise a week-start value to an integer in [0, 6].
 *
 * Accepts either a number or one of the WEEK_STARTS string keys. Throws a
 * TypeError for anything else so callers get a clear failure instead of a
 * silently wrong grid.
 *
 * @param {number|string} value
 * @returns {number}
 */
function normaliseWeekStart(value) {
  let index;
  if (typeof value === 'string') {
    if (!Object.prototype.hasOwnProperty.call(WEEK_STARTS, value)) {
      throw new TypeError(`Unknown week start name: ${value}`);
    }
    index = WEEK_STARTS[value];
  } else if (typeof value === 'number') {
    index = value;
  } else {
    throw new TypeError('Week start must be a number or a WEEK_STARTS name');
  }

  if (!Number.isInteger(index) || index < 0 || index > 6) {
    throw new RangeError(`Week start index out of range: ${index}`);
  }
  return index;
}

/**
 * Return a new Date shifted by `days` calendar days, preserving local time.
 *
 * We set the date component rather than adding milliseconds so that daylight
 * saving transitions do not shift the result by an hour.
 *
 * @param {Date} date
 * @param {number} days
 * @returns {Date}
 */
export function addDays(date, days) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError('addDays expects a valid Date');
  }
  if (!Number.isInteger(days)) {
    throw new TypeError('addDays expects an integer day count');
  }
  const result = new Date(date.getTime());
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Start of the week containing `date`, using `weekStart` as the first day.
 *
 * @param {Date} date
 * @param {number|string} [weekStart=DEFAULT_WEEK_START]
 * @returns {Date}
 */
export function startOfWeek(date, weekStart = DEFAULT_WEEK_START) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError('startOfWeek expects a valid Date');
  }
  const start = normaliseWeekStart(weekStart);
  const day = date.getDay();
  // Modulo keeps the offset non-negative when the target week start is later
  // in the week than the current day (e.g. Monday start, Sunday date).
  const offset = (day - start + 7) % 7;
  return addDays(date, -offset);
}

/**
 * Compare two Dates by local calendar day, ignoring time of day.
 *
 * @param {Date} a
 * @param {Date} b
 * @returns {boolean}
 */
export function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Build a 6-row grid of Dates covering the month that contains `anchor`.
 *
 * Six rows are always produced, even for months that would fit in five, so
 * that the grid height never changes as the user pages through months. The
 * first cell is the start of the week containing the first day of the month;
 * the last cell is 41 days later, which is always the end of the final row.
 *
 * @param {Date} anchor any Date inside the target month
 * @param {{weekStart?: number|string}} [options]
 * @returns {Date[][]} 6 rows of 7 Dates
 */
export function buildMonthGrid(anchor, options = {}) {
  if (!(anchor instanceof Date) || Number.isNaN(anchor.getTime())) {
    throw new TypeError('buildMonthGrid expects a valid Date');
  }
  const weekStart = normaliseWeekStart(
    options.weekStart === undefined ? DEFAULT_WEEK_START : options.weekStart,
  );

  const firstOfMonth = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const gridStart = startOfWeek(firstOfMonth, weekStart);

  const rows = [];
  for (let row = 0; row < 6; row += 1) {
    const week = [];
    for (let col = 0; col < 7; col += 1) {
      week.push(addDays(gridStart, row * 7 + col));
    }
    rows.push(week);
  }
  return rows;
}

/**
 * Same as buildMonthGrid but returns a flat array of 42 Dates in reading order.
 *
 * Provided because most rendering code iterates a flat list and re-chunks it,
 * and doing that in the caller duplicates the row/column arithmetic.
 *
 * @param {Date} anchor
 * @param {{weekStart?: number|string}} [options]
 * @returns {Date[]}
 */
export function buildMonthGridFlat(anchor, options = {}) {
  const rows = buildMonthGrid(anchor, options);
  const flat = [];
  for (const week of rows) {
    for (const day of week) {
      flat.push(day);
    }
  }
  return flat;
}
