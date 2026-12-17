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
const profileFields = new Set([
  'first_name',
  'middle_name',
  'last_name',
  'suffix',
  'birth_date',
  'gender',
  'email',
  'contact_number',
  'house_number',
  'street',
  'barangay',
  'city_municipality',
  'province',
  'postal_code',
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

function profileUser(user) {
  return {
    ...publicUser(user),
    middle_name: user.middle_name || '',
    suffix: user.suffix || '',
    birth_date: user.birth_date || null,
    gender: user.gender || '',
    contact_number: user.contact_number || '',
    house_number: user.house_number || '',
    street: user.street || '',
    barangay: user.barangay || '',
    city_municipality: user.city_municipality || '',
    province: user.province || '',
    postal_code: user.postal_code || '',
  };
}

export function validateProfileUpdate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw requestError('Request body must be a JSON object');
  }

  const unsupportedFields = Object.keys(body).filter(
    (field) => !profileFields.has(field),
  );
  if (unsupportedFields.length > 0) {
    throw requestError(`Unsupported profile field: ${unsupportedFields.join(', ')}`);
  }

  const fields = Object.keys(body);
  if (fields.length === 0) {
    throw requestError('Provide at least one profile field');
  }

  const updates = {};
  for (const field of fields) {
    const value = body[field];

    if (field === 'birth_date') {
      if (value === '') {
        updates.birth_date = null;
        continue;
      }

      if (
        typeof value !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
      ) {
        throw requestError('Enter a valid birth date');
      }

      const date = new Date(`${value}T00:00:00.000Z`);
      if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value
      ) {
        throw requestError('Enter a valid birth date');
      }

      updates.birth_date = date;
      continue;
    }

    if (typeof value !== 'string') {
      throw requestError(`${field} must be a string`);
    }

    const normalizedValue = value.trim();
    if (['first_name', 'last_name', 'email'].includes(field) && !normalizedValue) {
      throw requestError(`${field.replace('_', ' ')} is required`);
    }

    if (field === 'email') {
      const email = normalizedValue.toLowerCase();
      if (!emailPattern.test(email)) {
        throw requestError('Enter a valid email address');
      }
      updates.email = email;
    } else {
      updates[field] = normalizedValue;
    }
  }

  return updates;
}

/**
 * Normalize and validate public signup fields; privileged roles are reserved
 * for administrator-managed account changes.
 */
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

export function validateRoleUpdate({ targetUserId, currentUserId, role }) {
  if (!ALL_USER_ROLES.includes(role)) {
    throw requestError('Role must be Administrator, Donor, Volunteer, or Receiver');
  }

  if (targetUserId === currentUserId) {
    throw requestError("Administrators cannot change their own role", 409);
  }

  return role;
}

/**
 * Enforce account-status safeguards, including keeping at least one active
 * Administrator and preventing self-deactivation.
 */
export function validateAccountStatusChange({
  targetUserId,
  currentUserId,
  targetRole,
  targetStatus,
  activeAdministratorCount,
  requestedStatus,
}) {
  if (!targetUserId || typeof targetUserId !== 'string') {
    throw requestError('Valid user ID is required');
  }

  if (targetUserId === currentUserId && requestedStatus === 'Inactive') {
    throw requestError('Administrators cannot deactivate their own account', 409);
  }

  if (!['Active', 'Inactive'].includes(requestedStatus)) {
    throw requestError('Account status must be Active or Inactive');
  }

  if (
    requestedStatus === 'Inactive' &&
    targetRole === USER_ROLES.ADMINISTRATOR &&
    targetStatus === 'Active' &&
    activeAdministratorCount <= 1
  ) {
    throw requestError('The last active Administrator account cannot be deactivated', 409);
  }

  return requestedStatus;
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

export async function updateProfile(req, res, next) {
  try {
    const updates = validateProfileUpdate(req.body);
    if (
      updates.email &&
      await User.exists({ email: updates.email, _id: { $ne: req.user.id } })
    ) {
      throw requestError('Email is already registered', 409);
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      throw requestError('User not found', 404);
    }

    Object.assign(user, updates);
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: profileUser(user),
    });
  } catch (error) {
    next(error);
  }
}

export async function listUsers(_req, res, next) {
  try {
    const users = await User.find()
      .select("_id first_name last_name email role account_status created_at")
      .sort({ created_at: -1 });

    res.status(200).json({
      success: true,
      message: "Users retrieved successfully",
      data: users,
    });
  } catch (error) {
    next(error);
  }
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

    validateRoleUpdate({
      targetUserId: req.params.id,
      currentUserId: req.user.id,
      role: req.body.role,
    });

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

async function setAccountStatus(req, res, next, requestedStatus) {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const activeAdministratorCount = await User.countDocuments({
      role: USER_ROLES.ADMINISTRATOR,
      account_status: 'Active',
    });

    validateAccountStatusChange({
      targetUserId: req.params.id,
      currentUserId: req.user.id,
      targetRole: targetUser.role,
      targetStatus: targetUser.account_status,
      activeAdministratorCount,
      requestedStatus,
    });

    if (targetUser.account_status === requestedStatus) {
      return res.status(200).json({
        success: true,
        message: `Account is already ${requestedStatus.toLowerCase()}`,
        data: {
          id: targetUser._id,
          first_name: targetUser.first_name,
          last_name: targetUser.last_name,
          email: targetUser.email,
          role: targetUser.role,
          account_status: targetUser.account_status,
        },
      });
    }

    targetUser.account_status = requestedStatus;
    await targetUser.save();

    res.status(200).json({
      success: true,
      message: `Account ${requestedStatus === 'Active' ? 'activated' : 'deactivated'} successfully`,
      data: {
        id: targetUser._id,
        first_name: targetUser.first_name,
        last_name: targetUser.last_name,
        email: targetUser.email,
        role: targetUser.role,
        account_status: targetUser.account_status,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function activateUser(req, res, next) {
  return setAccountStatus(req, res, next, 'Active');
}

export async function deactivateUser(req, res, next) {
  return setAccountStatus(req, res, next, 'Inactive');
}
