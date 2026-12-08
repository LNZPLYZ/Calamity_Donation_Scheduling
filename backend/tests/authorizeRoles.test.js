import test from "node:test";
import assert from "node:assert/strict";
import { authorizeRoles } from "../middleware/authorizeRoles.js";
import { USER_ROLES } from "../config/roles.js";

function mockResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test("authorizeRoles rejects a request without an authenticated user", () => {
  const response = mockResponse();
  let continued = false;

  authorizeRoles(USER_ROLES.ADMINISTRATOR)({ user: null }, response, () => {
    continued = true;
  });

  assert.equal(response.statusCode, 401);
  assert.equal(continued, false);
});

test("authorizeRoles forbids a user whose role is not permitted", () => {
  const response = mockResponse();
  let continued = false;

  authorizeRoles(USER_ROLES.ADMINISTRATOR)(
    { user: { role: USER_ROLES.DONOR } },
    response,
    () => {
      continued = true;
    },
  );

  assert.equal(response.statusCode, 403);
  assert.equal(continued, false);
});

test("authorizeRoles continues for a permitted role", () => {
  const response = mockResponse();
  let continued = false;

  authorizeRoles(USER_ROLES.DONOR)(
    { user: { role: USER_ROLES.DONOR } },
    response,
    () => {
      continued = true;
    },
  );

  assert.equal(continued, true);
  assert.equal(response.body, null);
});

test("Administrator is permitted when shared role access is granted", () => {
  const response = mockResponse();
  let continued = false;

  authorizeRoles(
    USER_ROLES.DONOR,
    USER_ROLES.VOLUNTEER,
    USER_ROLES.RECEIVER,
    USER_ROLES.ADMINISTRATOR,
  )(
    { user: { role: USER_ROLES.ADMINISTRATOR } },
    response,
    () => {
      continued = true;
    },
  );

  assert.equal(continued, true);
  assert.equal(response.statusCode, 200);
});
