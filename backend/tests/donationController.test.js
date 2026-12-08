import test from "node:test";
import assert from "node:assert/strict";
import {
  donationAccessFilter,
  getDonationFields,
} from "../controllers/donationController.js";
import DonationItem from "../models/donationItemModel.js";
import { USER_ROLES } from "../config/roles.js";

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

test("administrators can manage any donation while donors remain owner-scoped", () => {
  assert.deepEqual(
    donationAccessFilter(
      { id: "USR_ADMIN", role: USER_ROLES.ADMINISTRATOR },
      "DON_1",
    ),
    { _id: "DON_1" },
  );
  assert.deepEqual(
    donationAccessFilter(
      { id: "USR_DONOR", role: USER_ROLES.DONOR },
      "DON_1",
    ),
    { _id: "DON_1", donor_id: "USR_DONOR" },
  );
});

test("Financial Assistance is not an allowed category for new donation items", () => {
  const categories = DonationItem.schema.path("category").enumValues;
  assert.equal(categories.includes("Financial Assistance"), false);
  assert.ok(categories.includes("Food"));
});
