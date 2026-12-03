import test from "node:test";
import assert from "node:assert/strict";
import { validateReviewPayload } from "../controllers/assistanceRequestController.js";

test("approval requires a volunteer assignment and validates review fields", () => {
  assert.throws(
    () => validateReviewPayload({ status: "Approved" }),
    /A volunteer must be assigned/,
  );

  assert.deepEqual(
    validateReviewPayload({
      status: "Approved",
      assigned_volunteer_id: " USR-VOL-1 ",
      remarks: "  Prioritize this request  ",
    }),
    {
      status: "Approved",
      assigned_volunteer_id: "USR-VOL-1",
      remarks: "Prioritize this request",
    },
  );
});

test("review rejects invalid statuses and unexpected fields", () => {
  assert.throws(
    () => validateReviewPayload({ status: "Fulfilled" }),
    /Review status must be Approved or Rejected/,
  );
  assert.throws(
    () => validateReviewPayload({ status: "Rejected", request_status: "Approved" }),
    /Unsupported review field/,
  );
});

