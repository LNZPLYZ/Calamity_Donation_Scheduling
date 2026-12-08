import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPickupStatusFilter,
  validatePickupSchedulePayload,
  validatePickupStatusPayload,
} from "../controllers/transactionController.js";
import { USER_ROLES } from "../config/roles.js";

test("pickup scheduling requires a donation, volunteer, and future schedule", () => {
  assert.throws(
    () => validatePickupSchedulePayload({
      donation_id: "DON-1",
      volunteer_id: "USR-1",
      scheduled_date: "not-a-date",
    }),
    /scheduled_date must be a future date and time/,
  );
  assert.throws(
    () => validatePickupSchedulePayload({
      donation_id: "DON-1",
      volunteer_id: "USR-1",
      scheduled_date: new Date(Date.now() - 60000).toISOString(),
    }),
    /scheduled_date must be a future date and time/,
  );
});

test("pickup scheduling trims identifiers and remarks", () => {
  const fields = validatePickupSchedulePayload({
    donation_id: " DON-1 ",
    volunteer_id: " USR-1 ",
    scheduled_date: new Date(Date.now() + 3600000).toISOString(),
    remarks: "  Morning collection  ",
  });

  assert.equal(fields.donation_id, "DON-1");
  assert.equal(fields.volunteer_id, "USR-1");
  assert.equal(fields.remarks, "Morning collection");
  assert.ok(fields.scheduled_date instanceof Date);
});

test("volunteers can only request valid pickup progress states", () => {
  assert.equal(validatePickupStatusPayload({ status: "In Progress" }), "In Progress");
  assert.equal(validatePickupStatusPayload({ status: "Completed" }), "Completed");
  assert.throws(
    () => validatePickupStatusPayload({ status: "Cancelled" }),
    /Pickup status must be In Progress or Completed/,
  );
  assert.throws(
    () => validatePickupStatusPayload({ status: "Completed", user_id: "USR-1" }),
    /Provide only a status field/,
  );
});

test("administrator status updates do not replace volunteer assignment", () => {
  assert.deepEqual(
    buildPickupStatusFilter({
      transactionId: "TRX_1",
      userId: "USR_ADMIN",
      role: USER_ROLES.ADMINISTRATOR,
      expectedStatus: "Scheduled",
    }),
    {
      _id: "TRX_1",
      transaction_type: "Pickup",
      transaction_status: "Scheduled",
    },
  );
  assert.deepEqual(
    buildPickupStatusFilter({
      transactionId: "TRX_1",
      userId: "USR_VOLUNTEER",
      role: USER_ROLES.VOLUNTEER,
      expectedStatus: "Scheduled",
    }),
    {
      _id: "TRX_1",
      user_id: "USR_VOLUNTEER",
      transaction_type: "Pickup",
      transaction_status: "Scheduled",
    },
  );
});
