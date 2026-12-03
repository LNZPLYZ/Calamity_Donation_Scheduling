import test from "node:test";
import assert from "node:assert/strict";
import { validateDistributionPayload } from "../controllers/transactionController.js";

test("distribution validation requires a request, volunteer, schedule, and item line", () => {
  assert.throws(
    () => validateDistributionPayload({}),
    /donation id is required/,
  );
  assert.throws(
    () => validateDistributionPayload({
      donation_id: "DON-1",
      assistance_request_id: "ARQ-1",
      volunteer_id: "USR-1",
      scheduled_date: new Date(Date.now() + 3600000).toISOString(),
      items: [],
    }),
    /At least one distribution item is required/,
  );
});

test("distribution validation normalizes item allocations and rejects injected fields", () => {
  const fields = validateDistributionPayload({
    donation_id: " DON-1 ",
    assistance_request_id: " ARQ-1 ",
    volunteer_id: " USR-1 ",
    scheduled_date: new Date(Date.now() + 3600000).toISOString(),
    items: [{
      donation_item_id: " DIT-1 ",
      assistance_item_id: " ITEM-1 ",
      quantity: "2.5",
    }],
    remarks: "  Deliver carefully  ",
  });

  assert.equal(fields.donation_id, "DON-1");
  assert.equal(fields.assistance_request_id, "ARQ-1");
  assert.equal(fields.volunteer_id, "USR-1");
  assert.equal(fields.items[0].quantity, 2.5);
  assert.equal(fields.remarks, "Deliver carefully");

  assert.throws(
    () => validateDistributionPayload({
      donation_id: "DON-1",
      assistance_request_id: "ARQ-1",
      volunteer_id: "USR-1",
      scheduled_date: new Date(Date.now() + 3600000).toISOString(),
      items: [{
        donation_item_id: "DIT-1",
        assistance_item_id: "ITEM-1",
        quantity: 1,
        fulfilled_quantity: 1,
      }],
    }),
    /Unsupported distribution item field/,
  );
});

test("distribution validation rejects duplicate allocations for the same item pair", () => {
  const line = {
    donation_item_id: "DIT-1",
    assistance_item_id: "ITEM-1",
    quantity: 1,
  };
  assert.throws(
    () => validateDistributionPayload({
      donation_id: "DON-1",
      assistance_request_id: "ARQ-1",
      volunteer_id: "USR-1",
      scheduled_date: new Date(Date.now() + 3600000).toISOString(),
      items: [line, line],
    }),
    /can appear only once/,
  );
});
