import test from "node:test";
import assert from "node:assert/strict";
import { getDonationFields } from "../controllers/donationController.js";

test("donation create fields reject donor ownership and status overrides", () => {
  assert.throws(
    () => getDonationFields({ donor_id: "USR-OTHER" }),
    /Unsupported donation field: donor_id/,
  );

  assert.throws(
    () => getDonationFields({ donation_status: "Received" }),
    /Unsupported donation field: donation_status/,
  );
});

test("donation create fields are accepted and donate status is assigned internally", () => {
  const fields = getDonationFields({
    pickup_barangay: "San Miguel",
    remarks: "Handle with care",
  });

  assert.deepEqual(fields, {
    pickup_barangay: "San Miguel",
    remarks: "Handle with care",
  });
});

test("donation update fields reject status and donor overrides", () => {
  assert.throws(
    () =>
      getDonationFields(
        { donor_id: "USR-OTHER" },
        { operation: "update" },
      ),
    /Unsupported donation field: donor_id/,
  );

  assert.throws(
    () =>
      getDonationFields(
        { donation_status: "Collected" },
        { operation: "update" },
      ),
    /Unsupported donation field: donation_status/,
  );
});
