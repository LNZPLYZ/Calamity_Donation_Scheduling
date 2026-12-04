import test from "node:test";
import assert from "node:assert/strict";
import { validateSignup } from "../controllers/authController.js";
import { createAuthToken, verifyAuthToken } from "../utils/authToken.js";
import { USER_ROLES } from "../config/roles.js";

test("signup trims names, normalizes email, and defaults the role to Donor", () => {
  const signupData = validateSignup({
    first_name: "  Taylor ",
    last_name: " Example ",
    email: " Taylor@example.test ",
    password: "SamplePass123!",
  });

  assert.equal(signupData.first_name, "Taylor");
  assert.equal(signupData.last_name, "Example");
  assert.equal(signupData.email, "taylor@example.test");
  assert.equal(signupData.role, USER_ROLES.DONOR);
});

test("public signup rejects Administrator and injected fields", () => {
  assert.throws(
    () =>
      validateSignup({
        first_name: "Taylor",
        last_name: "Example",
        email: "taylor@example.test",
        password: "SamplePass123!",
        role: USER_ROLES.ADMINISTRATOR,
      }),
    /Role must be Donor, Volunteer, or Receiver/,
  );

  assert.throws(
    () =>
      validateSignup({
        first_name: "Taylor",
        last_name: "Example",
        email: "taylor@example.test",
        password: "SamplePass123!",
        account_status: "Active",
      }),
    /Unsupported signup field/,
  );
});

test("public signup accepts Receiver accounts", () => {
  const signupData = validateSignup({
    first_name: "Taylor",
    last_name: "Example",
    email: "taylor@example.test",
    password: "SamplePass123!",
    role: USER_ROLES.RECEIVER,
  });

  assert.equal(signupData.role, USER_ROLES.RECEIVER);
});

test("signup rejects invalid email and short passwords", () => {
  assert.throws(
    () =>
      validateSignup({
        first_name: "Taylor",
        last_name: "Example",
        email: "not-an-email",
        password: "SamplePass123!",
      }),
    /valid email/,
  );

  assert.throws(
    () =>
      validateSignup({
        first_name: "Taylor",
        last_name: "Example",
        email: "taylor@example.test",
        password: "short",
      }),
    /Password must be/,
  );
});

test("JWT creation and verification preserve the user subject", () => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "test-secret-for-node-tests";

  try {
    const token = createAuthToken({ _id: "USR_TEST_ID" });
    const payload = verifyAuthToken(token);

    assert.equal(payload.sub, "USR_TEST_ID");
  } finally {
    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  }
});
