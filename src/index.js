// Public entry point for gregorian-calendar-grid-lib.
//
// Keeping the barrel file separate from the implementation means consumers can
// import from the package root without pulling in anything they did not ask for,
// and it gives us a single place to document the public surface.

export {
  buildMonthGrid,
  buildMonthGridFlat,
  startOfWeek,
  addDays,
  isSameDay,
  WEEK_STARTS,
  DEFAULT_WEEK_START,
} from './core.js';
