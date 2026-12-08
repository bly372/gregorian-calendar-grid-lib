import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildMonthGrid,
  buildMonthGridFlat,
  startOfWeek,
  addDays,
  isSameDay,
  WEEK_STARTS,
  DEFAULT_WEEK_START,
} from '../src/index.js';

// Helper: format a Date as YYYY-MM-DD in local time. Tests compare strings so
// that a failure message shows the actual day rather than a timestamp.
function ymd(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function gridYmd(grid) {
  return grid.map((week) => week.map(ymd));
}

test('DEFAULT_WEEK_START is Sunday and matches WEEK_STARTS', () => {
  assert.equal(DEFAULT_WEEK_START, 0);
  assert.equal(WEEK_STARTS.SUNDAY, 0);
  assert.equal(WEEK_STARTS.MONDAY, 1);
  assert.equal(WEEK_STARTS.SATURDAY, 6);
});

test('startOfWeek respects the configured week start', () => {
  // 2024-03-06 is a Wednesday.
  const wednesday = new Date(2024, 2, 6, 15, 30, 0);

  assert.equal(ymd(startOfWeek(wednesday, WEEK_STARTS.SUNDAY)), '2024-03-03');
  assert.equal(ymd(startOfWeek(wednesday, WEEK_STARTS.MONDAY)), '2024-03-04');
  assert.equal(ymd(startOfWeek(wednesday, WEEK_STARTS.WEDNESDAY)), '2024-03-06');
  assert.equal(ymd(startOfWeek(wednesday, WEEK_STARTS.SATURDAY)), '2024-03-02');
});

test('startOfWeek preserves local time of day', () => {
  const wednesday = new Date(2024, 2, 6, 15, 30, 0);
  const monday = startOfWeek(wednesday, WEEK_STARTS.MONDAY);
  assert.equal(monday.getHours(), 15);
  assert.equal(monday.getMinutes(), 30);
});

test('startOfWeek accepts a week-start name string', () => {
  const sunday = new Date(2024, 2, 10); // Sunday
  assert.equal(ymd(startOfWeek(sunday, 'MONDAY')), '2024-03-04');
});

test('startOfWeek rejects invalid week starts', () => {
  const date = new Date(2024, 2, 6);
  assert.throws(() => startOfWeek(date, 7), RangeError);
  assert.throws(() => startOfWeek(date, -1), RangeError);
  assert.throws(() => startOfWeek(date, 1.5), RangeError);
  assert.throws(() => startOfWeek(date, 'FUNDAY'), TypeError);
  assert.throws(() => startOfWeek(date, null), TypeError);
});

test('addDays crosses month and year boundaries', () => {
  assert.equal(ymd(addDays(new Date(2024, 0, 31), 1)), '2024-02-01');
  assert.equal(ymd(addDays(new Date(2024, 11, 31), 1)), '2025-01-01');
  assert.equal(ymd(addDays(new Date(2024, 0, 1), -1)), '2023-12-31');
  assert.equal(ymd(addDays(new Date(2024, 1, 28), 1)), '2024-02-29');
});

test('addDays survives a spring-forward DST transition', () => {
  // In US/Eastern 2024-03-10 is the spring-forward day. Adding one calendar
  // day must land on 2024-03-11, not 2024-03-10 23:00.
  const before = new Date(2024, 2, 10, 12, 0, 0);
  const after = addDays(before, 1);
  assert.equal(ymd(after), '2024-03-11');
  assert.equal(after.getHours(), 12);
});

test('isSameDay ignores time of day', () => {
  const a = new Date(2024, 2, 6, 0, 0, 0);
  const b = new Date(2024, 2, 6, 23, 59, 59);
  const c = new Date(2024, 2, 7, 0, 0, 0);
  assert.equal(isSameDay(a, b), true);
  assert.equal(isSameDay(a, c), false);
});

test('buildMonthGrid always returns 6 rows of 7 days', () => {
  const grid = buildMonthGrid(new Date(2024, 2, 15));
  assert.equal(grid.length, 6);
  for (const week of grid) {
    assert.equal(week.length, 7);
  }
});

test('buildMonthGrid pads before and after the target month', () => {
  // March 2024 starts on a Friday and ends on a Sunday. With a Sunday week
  // start the grid begins on 2024-02-25 and ends on 2024-04-06.
  const grid = buildMonthGrid(new Date(2024, 2, 15), {
    weekStart: WEEK_STARTS.SUNDAY,
  });
  const flat = grid.flat();
  assert.equal(ymd(flat[0]), '2024-02-25');
  assert.equal(ymd(flat[flat.length - 1]), '2024-04-06');

  // The first row is entirely outside March, and the last row is entirely
  // outside March too, which is the awkward case the fixed 6-row layout
  // creates.
  const firstRow = gridYmd(grid)[0];
  assert.deepEqual(firstRow, [
    '2024-02-25',
    '2024-02-26',
    '2024-02-27',
    '2024-02-28',
    '2024-02-29',
    '2024-03-01',
    '2024-03-02',
  ]);
});

test('buildMonthGrid with Monday start shifts the first cell', () => {
  const grid = buildMonthGrid(new Date(2024, 2, 15), {
    weekStart: WEEK_STARTS.MONDAY,
  });
  const flat = grid.flat();
  assert.equal(ymd(flat[0]), '2024-02-26');
  assert.equal(ymd(flat[41]), '2024-04-07');
  // Every row must begin on a Monday.
  for (const week of grid) {
    assert.equal(week[0].getDay(), 1);
  }
});

test('buildMonthGrid handles a February that starts on the week-start day', () => {
  // February 2015 starts on a Sunday. With a Sunday week start the first cell
  // is 2015-02-01 itself, so no leading padding is needed.
  const grid = buildMonthGrid(new Date(2015, 1, 10), {
    weekStart: WEEK_STARTS.SUNDAY,
  });
  assert.equal(ymd(grid[0][0]), '2015-02-01');
  assert.equal(ymd(grid[5][6]), '2015-03-14');
});

test('buildMonthGrid uses the anchor month, not the anchor day', () => {
  const early = buildMonthGrid(new Date(2024, 2, 1));
  const late = buildMonthGrid(new Date(2024, 2, 31));
  assert.deepEqual(gridYmd(early), gridYmd(late));
});

test('buildMonthGrid rejects invalid input', () => {
  assert.throws(() => buildMonthGrid(new Date('nope')), TypeError);
  assert.throws(() => buildMonthGrid('2024-03-15'), TypeError);
  assert.throws(
    () => buildMonthGrid(new Date(2024, 2, 15), { weekStart: 9 }),
    RangeError,
  );
});

test('buildMonthGrid defaults to Sunday start when no options are given', () => {
  const withDefault = buildMonthGrid(new Date(2024, 2, 15));
  const explicit = buildMonthGrid(new Date(2024, 2, 15), {
    weekStart: WEEK_STARTS.SUNDAY,
  });
  assert.deepEqual(gridYmd(withDefault), gridYmd(explicit));
});

test('buildMonthGridFlat matches buildMonthGrid in reading order', () => {
  const anchor = new Date(2024, 2, 15);
  const flat = buildMonthGridFlat(anchor, { weekStart: WEEK_STARTS.MONDAY });
  const nested = buildMonthGrid(anchor, { weekStart: WEEK_STARTS.MONDAY }).flat();
  assert.equal(flat.length, 42);
  assert.deepEqual(flat.map(ymd), nested.map(ymd));
});

test('grid cells are distinct Date instances, not aliases', () => {
  const grid = buildMonthGrid(new Date(2024, 2, 15));
  const first = grid[0][0];
  first.setFullYear(1999);
  assert.equal(ymd(grid[0][1]), '2024-02-26');
});

test('buildMonthGrid handles a leap year February correctly', () => {
  const grid = buildMonthGrid(new Date(2024, 1, 15), {
    weekStart: WEEK_STARTS.MONDAY,
  });
  const flat = grid.flat();
  const inMonth = flat.filter((d) => d.getMonth() === 1);
  assert.equal(inMonth.length, 29);
  assert.equal(ymd(inMonth[0]), '2024-02-01');
  assert.equal(ymd(inMonth[inMonth.length - 1]), '2024-02-29');
});
