# Authentication API: Postman Guide

## Setup

1. Copy `backend/.env.example` to `backend/.env`.
2. Set `MONGODB_URI` to your private Atlas connection string.
3. Set `JWT_SECRET` to a long, random private value. Keep `.env` out of Git.
4. Start the backend with `npm run dev`.
5. In Postman, set `baseUrl` to `http://localhost:5000/api`, or use the port
   configured by `PORT`.

Signup and login use JSON bodies with `Content-Type: application/json`.
Public signup supports `Donor`, `Volunteer`, and `Receiver`. Administrator
accounts are not created by public signup.

## 1. Sign up

**Method:** `POST`  
**URL:** `{{baseUrl}}/auth/signup`  
**Headers:** `Content-Type: application/json`

```json
{
  "first_name": "Sample",
  "last_name": "User",
  "email": "sample.user@example.test",
  "password": "SamplePass123!",
  "role": "Donor"
}
```

The role is optional and defaults to `Donor`. The sample email is illustrative;
use an address you control when testing.

**Expected success:** `201 Created`

```json
{
  "success": true,
  "message": "Account created successfully",
  "data": {
    "id": "USR2026_GENERATED_ID",
    "first_name": "Sample",
    "last_name": "User",
    "email": "sample.user@example.test",
    "role": "Donor"
  }
}
```

The response does not contain a password or hash.

**Duplicate email:** `409 Conflict`

```json
{
  "success": false,
  "message": "Email is already registered"
}
```

**Attempt to sign up as Administrator:** `400 Bad Request`

```json
{
  "success": false,
  "message": "Role must be Donor, Volunteer, or Receiver"
}
```

## 2. Log in

**Method:** `POST`  
**URL:** `{{baseUrl}}/auth/login`  
**Headers:** `Content-Type: application/json`

```json
{
  "email": "sample.user@example.test",
  "password": "SamplePass123!"
}
```

**Expected success:** `200 OK`

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "id": "USR2026_GENERATED_ID",
    "first_name": "Sample",
    "last_name": "User",
    "email": "sample.user@example.test",
    "role": "Donor",
    "token": "JWT_TOKEN"
  }
}
```

Copy the token for the next request.

**Wrong email or password:** `401 Unauthorized`

```json
{
  "success": false,
  "message": "Invalid email or password"
}
```

## 3. Get the signed-in user

**Method:** `GET`  
**URL:** `{{baseUrl}}/auth/me`  
**Authorization:** select **Bearer Token** and paste the login token.

**Expected success:** `200 OK`

```json
{
  "success": true,
  "message": "Current user retrieved successfully",
  "data": {
    "id": "USR2026_GENERATED_ID",
    "first_name": "Sample",
    "last_name": "User",
    "email": "sample.user@example.test",
    "role": "Donor"
  }
}
```

**Missing, invalid, or expired token:** `401 Unauthorized`

```json
{
  "success": false,
  "message": "Authentication required"
}
```

For an invalid or expired token, the message is `"Invalid or expired token"`.

## Role authorization for future routes

The administrator-only role assignment route demonstrates the reusable
middleware.

**Method:** `PATCH`  
**URL:** `{{baseUrl}}/auth/users/USER_ID_HERE/role`  
**Authorization:** **Bearer Token** for an existing Administrator  
**Headers:** `Content-Type: application/json`

```json
{
  "role": "Volunteer"
}
```

**Expected success:** `200 OK`, returning the updated public user fields.
Invalid roles return `400`; a missing user returns `404`. An authenticated
non-administrator receives `403`, and a missing/invalid token receives `401`.

The first Administrator must be provisioned through a trusted, out-of-band
database setup. Public signup cannot create Administrator accounts. Once an
Administrator exists, only that role may use this route to assign any of the
supported roles.

Future routes can use the same middleware. For example:

```js
router.get(
  '/admin/example',
  authenticate,
  authorizeRoles(USER_ROLES.ADMINISTRATOR),
  exampleController,
);
```

An authenticated user with another role receives `403 Forbidden`. A request
without a valid token receives `401 Unauthorized`. The existing donation
routes are intentionally unchanged and are not protected by roles yet.
