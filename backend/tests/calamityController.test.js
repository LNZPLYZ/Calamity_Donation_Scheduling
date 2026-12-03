import test from "node:test";
import assert from "node:assert/strict";
import { validateCalamity } from "../controllers/calamityController.js";

test("calamity validation requires name and type", () => {
  assert.throws(
    () => validateCalamity({ calamity_name: "Typhoon" }),
    /calamity type is required/,
  );
});

test("calamity validation rejects unsupported fields and invalid status", () => {
  assert.throws(
    () => validateCalamity({
      calamity_name: "Flood",
      calamity_type: "Flood",
      donor_id: "USR-1",
    }),
    /Unsupported calamity field: donor_id/,
  );

  assert.throws(
    () => validateCalamity({
      calamity_name: "Flood",
      calamity_type: "Flood",
      status: "Unknown",
    }),
    /Status must be Active, Monitoring, or Resolved/,
  );
});

test("calamity validation trims text fields", () => {
  const fields = validateCalamity({
    calamity_name: "  Typhoon  ",
    calamity_type: "  Storm  ",
    province: "  Cebu  ",
  });

  assert.equal(fields.calamity_name, "Typhoon");
  assert.equal(fields.calamity_type, "Storm");
  assert.equal(fields.province, "Cebu");
});
