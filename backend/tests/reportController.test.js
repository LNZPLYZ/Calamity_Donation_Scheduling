import test from "node:test";
import assert from "node:assert/strict";
import {
  buildDonatedVsReceivedRows,
  parseReportFilters,
} from "../controllers/reportController.js";

test("report filters validate date order and category values", () => {
  assert.throws(
    () =>
      parseReportFilters({
        dateFrom: "2026-12-10",
        dateTo: "2026-12-01",
      }),
    /dateFrom must not be later/,
  );
  assert.throws(
    () => parseReportFilters({ category: "Cash" }),
    /Unsupported report category/,
  );
  assert.throws(
    () => parseReportFilters({ category: "Financial Assistance" }),
    /Unsupported report category/,
  );
  assert.throws(
    () => parseReportFilters({ dateFrom: "not-a-date" }),
    /valid date/,
  );
});

test("date-only report filters include the full selected UTC day", () => {
  const filters = parseReportFilters({
    dateFrom: "2026-12-10",
    dateTo: "2026-12-10",
  });

  assert.equal(filters.dateFrom.toISOString(), "2026-12-10T00:00:00.000Z");
  assert.equal(filters.dateTo.toISOString(), "2026-12-10T23:59:59.999Z");
});

test("donated vs received matches original item IDs and reports partial quantities", () => {
  const rows = buildDonatedVsReceivedRows(
    [
      {
        _id: "DON-1",
        items: [
          {
            _id: "DIT-1",
            item_name: "Rice",
            category: "Food",
            quantity: 20,
            unit: "sacks",
          },
          {
            _id: "DIT-2",
            item_name: "Blankets",
            category: "Clothing",
            quantity: 10,
            unit: "pieces",
          },
        ],
      },
    ],
    [
      {
        donation_id: "DON-1",
        items: [
          {
            donation_item_id: "DIT-1",
            item_name: "Rice",
            category: "Food",
            quantity: 18,
            unit: "sacks",
          },
        ],
      },
    ],
  );

  assert.equal(rows.length, 2);
  assert.deepEqual(
    {
      donated: rows[0].donated_quantity,
      received: rows[0].received_quantity,
      difference: rows[0].difference,
      status: rows[0].status,
    },
    { donated: 20, received: 18, difference: 2, status: "Partially Received" },
  );
  assert.equal(rows[1].received_quantity, 0);
  assert.equal(rows[1].status, "Not Received");
});

test("donated vs received supports name-unit fallback for older receipt records", () => {
  const rows = buildDonatedVsReceivedRows(
    [
      {
        _id: "DON-2",
        items: [
          {
            _id: "DIT-OLD",
            item_name: "Water",
            category: "Water",
            quantity: 30,
            unit: "bottles",
          },
        ],
      },
    ],
    [
      {
        donation_id: "DON-2",
        items: [
          {
            donation_item_id: null,
            item_name: "Water",
            category: "Water",
            quantity: 30,
            unit: "bottles",
          },
        ],
      },
    ],
  );

  assert.equal(rows[0].received_quantity, 30);
  assert.equal(rows[0].difference, 0);
  assert.equal(rows[0].status, "Fully Received");
});

test("donated vs received includes unreceived donations as zero receipt quantities", () => {
  const rows = buildDonatedVsReceivedRows(
    [
      {
        _id: "DON-3",
        items: [
          {
            _id: "DIT-3",
            item_name: "Clothes",
            category: "Clothing",
            quantity: 5,
            unit: "bags",
          },
        ],
      },
    ],
    [],
  );

  assert.equal(rows[0].received_quantity, 0);
  assert.equal(rows[0].difference, 5);
  assert.equal(rows[0].status, "Not Received");
});
