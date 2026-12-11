import 'dotenv/config';
import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import app from '../app.js';
import User from '../models/userModel.js';
import { connectDB } from '../config/db.js';
import { createAuthToken } from '../utils/authToken.js';

const enabled = process.env.RUN_AUTH_INTEGRATION === 'true';

test(
  'signup, profile updates, login, and /me work with MongoDB',
  { skip: !enabled },
  async () => {
    assert.ok(process.env.MONGODB_URI, 'MONGODB_URI must be configured');
    assert.ok(process.env.JWT_SECRET, 'JWT_SECRET must be configured');

    await connectDB();
    const server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));

    const address = server.address();
    const baseUrl = `http://127.0.0.1:${address.port}/api`;
    const email = `auth.integration.${randomUUID()}@example.test`;
    const password = 'IntegrationTestPass123!';

    try {
      const signupResponse = await fetch(`${baseUrl}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: 'Integration',
          last_name: 'Test',
          email,
          password,
          role: 'Receiver',
        }),
      });
      const signupBody = await signupResponse.json();

      assert.equal(signupResponse.status, 201);
      assert.equal(signupBody.data.role, 'Receiver');
      assert.equal('password_hash' in signupBody.data, false);

      const storedUser = await User.findOne({ email }).select('+password_hash');
      assert.ok(storedUser);
      assert.notEqual(storedUser.password_hash, password);

      const duplicateResponse = await fetch(`${baseUrl}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: 'Integration',
          last_name: 'Test',
          email,
          password,
        }),
      });
      assert.equal(duplicateResponse.status, 409);

      const adminSignupResponse = await fetch(`${baseUrl}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: 'Admin',
          last_name: 'Test',
          email: `admin.${email}`,
          password,
          role: 'Administrator',
        }),
      });
      assert.equal(adminSignupResponse.status, 400);

      const badLoginResponse = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'WrongPassword123!' }),
      });
      assert.equal(badLoginResponse.status, 401);

      const loginResponse = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const loginBody = await loginResponse.json();

      assert.equal(loginResponse.status, 200);
      assert.equal(typeof loginBody.data.token, 'string');
      assert.equal('password_hash' in loginBody.data, false);

      const meResponse = await fetch(`${baseUrl}/auth/me`, {
        headers: { Authorization: `Bearer ${loginBody.data.token}` },
      });
      const meBody = await meResponse.json();
      assert.equal(meResponse.status, 200);
      assert.equal(meBody.data.email, email);

      const profileResponse = await fetch(`${baseUrl}/auth/profile`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${loginBody.data.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          first_name: 'Updated',
          middle_name: 'Profile',
          contact_number: '555-0100',
          birth_date: '1990-04-15',
        }),
      });
      const profileBody = await profileResponse.json();
      assert.equal(profileResponse.status, 200);
      assert.equal(profileBody.data.first_name, 'Updated');
      assert.equal(profileBody.data.middle_name, 'Profile');
      assert.equal(profileBody.data.contact_number, '555-0100');
      assert.equal('password_hash' in profileBody.data, false);

      const updatedMeResponse = await fetch(`${baseUrl}/auth/me`, {
        headers: { Authorization: `Bearer ${loginBody.data.token}` },
      });
      const updatedMeBody = await updatedMeResponse.json();
      assert.equal(updatedMeBody.data.first_name, 'Updated');
      assert.equal(updatedMeBody.data.birth_date.slice(0, 10), '1990-04-15');

      const protectedProfileFieldResponse = await fetch(`${baseUrl}/auth/profile`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${loginBody.data.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ role: 'Administrator' }),
      });
      assert.equal(protectedProfileFieldResponse.status, 400);

      const forbiddenRoleUpdate = await fetch(
        `${baseUrl}/auth/users/${signupBody.data.id}/role`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${loginBody.data.token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ role: 'Administrator' }),
        },
      );
      assert.equal(forbiddenRoleUpdate.status, 403);

      const missingTokenResponse = await fetch(`${baseUrl}/auth/me`);
      assert.equal(missingTokenResponse.status, 401);

      const invalidTokenResponse = await fetch(`${baseUrl}/auth/me`, {
        headers: { Authorization: 'Bearer invalid-token' },
      });
      assert.equal(invalidTokenResponse.status, 401);

      const previousExpiration = process.env.JWT_EXPIRES_IN;
      process.env.JWT_EXPIRES_IN = '-1s';
      const expiredToken = createAuthToken({ _id: storedUser._id });
      if (previousExpiration === undefined) {
        delete process.env.JWT_EXPIRES_IN;
      } else {
        process.env.JWT_EXPIRES_IN = previousExpiration;
      }

      const expiredTokenResponse = await fetch(`${baseUrl}/auth/me`, {
        headers: { Authorization: `Bearer ${expiredToken}` },
      });
      assert.equal(expiredTokenResponse.status, 401);
    } finally {
      const cleanup = await User.deleteOne({ email });
      assert.equal(cleanup.deletedCount, 1);
      await new Promise((resolve) => server.close(resolve));
      await mongoose.disconnect();
    }
  },
);
