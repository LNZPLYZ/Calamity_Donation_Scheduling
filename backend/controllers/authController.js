import bcrypt from 'bcryptjs';
import User from '../models/userModel.js';
import {
  ALL_USER_ROLES,
  PUBLIC_SIGNUP_ROLES,
  USER_ROLES,
} from '../config/roles.js';
import { createAuthToken } from '../utils/authToken.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const signupFields = new Set([
  'first_name',
  'last_name',
  'email',
  'password',
  'role',
]);

function requestError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function publicUser(user) {
  // Build responses explicitly so password hashes and private fields never leave the API.
  return {
    id: user._id,
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
    role: user.role,
  };
}

export function validateSignup(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw requestError('Request body must be a JSON object');
  }

  // Reject unexpected fields, including client attempts to set IDs or account status.
  const unsupportedFields = Object.keys(body).filter(
    (field) => !signupFields.has(field),
  );

  if (unsupportedFields.length > 0) {
    throw requestError(`Unsupported signup field: ${unsupportedFields.join(', ')}`);
  }

  const firstName = typeof body.first_name === 'string' ? body.first_name.trim() : '';
  const lastName = typeof body.last_name === 'string' ? body.last_name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = body.password;
  // Public signup defaults to Donor; privileged roles are assigned separately.
  const role = body.role === undefined ? USER_ROLES.DONOR : body.role;

  if (!firstName || !lastName || !email || typeof password !== 'string') {
    throw requestError('First name, last name, email, and password are required');
  }

  if (!emailPattern.test(email)) {
    throw requestError('Enter a valid email address');
  }

  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    throw requestError('Password must be at least 8 characters and no more than 72 bytes');
  }

  if (!PUBLIC_SIGNUP_ROLES.includes(role)) {
    throw requestError('Role must be Donor, Volunteer, or Receiver');
  }

  return { first_name: firstName, last_name: lastName, email, password, role };
}

export async function signup(req, res, next) {
  try {
    const signupData = validateSignup(req.body);
    const existingUser = await User.exists({ email: signupData.email });

    if (existingUser) {
      throw requestError('Email is already registered', 409);
    }

    const passwordHash = await bcrypt.hash(signupData.password, 12);
    // Store only the hash; the original password is never written to MongoDB.
    const user = await User.create({
      first_name: signupData.first_name,
      last_name: signupData.last_name,
      email: signupData.email,
      password_hash: passwordHash,
      role: signupData.role,
    });

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const email = typeof req.body?.email === 'string'
      ? req.body.email.trim().toLowerCase()
      : '';
    const password = req.body?.password;

    if (!email || typeof password !== 'string') {
      throw requestError('Email and password are required');
    }

    if (Buffer.byteLength(password, 'utf8') > 72) {
      throw requestError('Invalid email or password', 401);
    }

    // The schema hides password_hash by default, so request it only for comparison.
    const user = await User.findOne({ email }).select('+password_hash');
    const passwordMatches = user && typeof user.password_hash === 'string'
      ? await bcrypt.compare(password, user.password_hash)
      : false;

    if (!user || !passwordMatches || user.account_status !== 'Active') {
      throw requestError('Invalid email or password', 401);
    }

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        ...publicUser(user),
        token: createAuthToken(user),
      },
    });
  } catch (error) {
    next(error);
  }
}

export function getCurrentUser(req, res) {
  res.status(200).json({
    success: true,
    message: 'Current user retrieved successfully',
    data: req.user,
  });
}

export async function updateUserRole(req, res, next) {
  try {
    if (
      !req.body ||
      typeof req.body !== 'object' ||
      Array.isArray(req.body) ||
      Object.keys(req.body).some((field) => field !== 'role')
    ) {
      throw requestError('Provide only a role field');
    }

    if (!ALL_USER_ROLES.includes(req.body.role)) {
      throw requestError('Role must be Administrator, Donor, Volunteer, or Receiver');
    }

    // The route restricts this operation to Administrators before it reaches this controller.
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { role: req.body.role } },
      { new: true, runValidators: true },
    ).select('_id first_name last_name email role');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'User role updated successfully',
      data: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
}
