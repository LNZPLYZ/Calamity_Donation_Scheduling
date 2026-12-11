import test from "node:test";
import assert from "node:assert/strict";
import {
  validateAccountStatusChange,
  validateProfileUpdate,
  validateRoleUpdate,
  validateSignup,
} from "../controllers/authController.js";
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

test("profile updates normalize editable fields and reject protected fields", () => {
  const updates = validateProfileUpdate({
    first_name: " Taylor ",
    email: " TAYLOR@example.test ",
    middle_name: " Q ",
    birth_date: "1990-04-15",
  });

  assert.equal(updates.first_name, "Taylor");
  assert.equal(updates.email, "taylor@example.test");
  assert.equal(updates.middle_name, "Q");
  assert.equal(updates.birth_date.toISOString(), "1990-04-15T00:00:00.000Z");
  assert.throws(
    () => validateProfileUpdate({ role: USER_ROLES.ADMINISTRATOR }),
    /Unsupported profile field/,
  );
  assert.throws(
    () => validateProfileUpdate({ birth_date: "2025-02-31" }),
    /valid birth date/,
  );
  assert.throws(
    () => validateProfileUpdate({ first_name: " " }),
    /first name is required/,
  );
});

test("role updates accept another account but prevent self-demotion", () => {
  assert.equal(
    validateRoleUpdate({
      targetUserId: "USR_DONOR",
      currentUserId: "USR_ADMIN",
      role: USER_ROLES.DONOR,
    }),
    USER_ROLES.DONOR,
  );
  assert.throws(
    () => validateRoleUpdate({
      targetUserId: "USR_ADMIN",
      currentUserId: "USR_ADMIN",
      role: USER_ROLES.DONOR,
    }),
    /cannot change their own role/,
  );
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

test("account status changes prevent self-deactivation and last active Administrator deactivation", () => {
  assert.throws(
    () =>
      validateAccountStatusChange({
        targetUserId: "USR_ADMIN",
        currentUserId: "USR_ADMIN",
        targetRole: USER_ROLES.ADMINISTRATOR,
        targetStatus: "Active",
        activeAdministratorCount: 1,
        requestedStatus: "Inactive",
      }),
    /cannot deactivate their own account/,
  );

  assert.throws(
    () =>
      validateAccountStatusChange({
        targetUserId: "USR_ADMIN_2",
        currentUserId: "USR_ADMIN",
        targetRole: USER_ROLES.ADMINISTRATOR,
        targetStatus: "Active",
        activeAdministratorCount: 1,
        requestedStatus: "Inactive",
      }),
    /last active Administrator/,
  );

  assert.equal(
    validateAccountStatusChange({
      targetUserId: "USR_DONOR",
      currentUserId: "USR_ADMIN",
      targetRole: USER_ROLES.DONOR,
      targetStatus: "Inactive",
      activeAdministratorCount: 2,
      requestedStatus: "Active",
    }),
    "Active",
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
