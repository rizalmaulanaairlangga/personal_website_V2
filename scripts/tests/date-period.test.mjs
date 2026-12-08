import assert from "node:assert/strict";
import test from "node:test";
import {
  formatDisplayDate,
  formatPeriod,
  parsePeriod,
} from "../../src/lib/date-period.mjs";

test("parses ISO period pairs", () => {
  assert.deepEqual(parsePeriod("2025-04-21 - 2026-06-09"), {
    start: "2025-04-21",
    end: "2026-06-09",
  });
});

test("parses long month names in English and Indonesian", () => {
  assert.deepEqual(parsePeriod("21 April 2025 - 9 Juni 2026"), {
    start: "2025-04-21",
    end: "2026-06-09",
  });
  assert.deepEqual(parsePeriod("21 April 2025 - 9 June 2026"), {
    start: "2025-04-21",
    end: "2026-06-09",
  });
  assert.deepEqual(parsePeriod("April 21, 2025 to June 9, 2026"), {
    start: "2025-04-21",
    end: "2026-06-09",
  });
});

test("parses month-only and single dates", () => {
  assert.deepEqual(parsePeriod("Jan 2024 - Mar 2024"), {
    start: "2024-01-01",
    end: "2024-03-01",
  });
  assert.deepEqual(parsePeriod("21 April 2025"), { start: "2025-04-21", end: "" });
});

test("returns null for free text and impossible dates", () => {
  assert.equal(parsePeriod("2 weeks"), null);
  assert.equal(parsePeriod("2025-02-30 - 2026-06-09"), null);
  assert.equal(parsePeriod(""), null);
  assert.equal(parsePeriod("21 April 2025 - soon"), null);
});

test("formats a period the same way the public site displays it", () => {
  assert.equal(formatPeriod("2025-04-21", "2026-06-09"), "21 April 2025 - 9 June 2026");
  assert.equal(formatPeriod("2025-04-21", ""), "21 April 2025");
  assert.equal(formatPeriod("", ""), "");
  assert.equal(formatDisplayDate("2026-06-09"), "9 June 2026");
  assert.equal(formatDisplayDate("9 June 2026"), "");
});
