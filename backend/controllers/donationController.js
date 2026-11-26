import Calamity from '../models/calamityModel.js';
import Donation from '../models/donationModel.js';
import User from '../models/userModel.js';

const allowedFields = new Set([
  'donor_id',
  'calamity_id',
  'pickup_house_number',
  'pickup_street',
  'pickup_barangay',
  'pickup_city_municipality',
  'pickup_province',
  'pickup_postal_code',
  'donation_date',
  'donation_status',
  'remarks',
]);

const populateDonation = (query) =>
  query
    .populate('donor_id', 'first_name last_name email')
    .populate('calamity_id', 'calamity_name');

function createRequestError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function getDonationFields(body, { requireDonor = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createRequestError('Request body must be a JSON object');
  }

  const invalidFields = Object.keys(body).filter(
    (field) => !allowedFields.has(field),
  );

  if (invalidFields.length > 0) {
    throw createRequestError(
      `Unsupported donation field: ${invalidFields.join(', ')}`,
    );
  }

  const fields = { ...body };

  if (requireDonor && !Object.hasOwn(fields, 'donor_id')) {
    throw createRequestError('donor_id is required');
  }

  if (Object.hasOwn(fields, 'donor_id')) {
    if (typeof fields.donor_id !== 'string' || !fields.donor_id.trim()) {
      throw createRequestError('donor_id must be a non-empty string');
    }

    fields.donor_id = fields.donor_id.trim();
  }

  if (Object.hasOwn(fields, 'calamity_id') && fields.calamity_id !== null) {
    if (
      typeof fields.calamity_id !== 'string' ||
      !fields.calamity_id.trim()
    ) {
      throw createRequestError(
        'calamity_id must be a non-empty string or null',
      );
    }

    fields.calamity_id = fields.calamity_id.trim();
  }

  return fields;
}

async function validateReferences(fields) {
  if (Object.hasOwn(fields, 'donor_id')) {
    const donor = await User.findOne({
      _id: fields.donor_id,
      role: 'Donor',
    }).select('_id');

    if (!donor) {
      throw createRequestError(
        'donor_id must reference an existing donor',
      );
    }
  }

  if (
    Object.hasOwn(fields, 'calamity_id') &&
    fields.calamity_id !== null
  ) {
    const calamity = await Calamity.exists({ _id: fields.calamity_id });

    if (!calamity) {
      throw createRequestError(
        'calamity_id must reference an existing calamity',
      );
    }
  }
}

export async function createDonation(req, res, next) {
  try {
    const fields = getDonationFields(req.body, { requireDonor: true });
    await validateReferences(fields);

    const donation = await Donation.create(fields);
    const populatedDonation = await populateDonation(
      Donation.findById(donation._id),
    );

    res.status(201).json({
      success: true,
      message: 'Donation created successfully',
      data: populatedDonation,
    });
  } catch (error) {
    next(error);
  }
}

export async function getDonations(_req, res, next) {
  try {
    const donations = await populateDonation(Donation.find());

    res.status(200).json({
      success: true,
      message: 'Donations retrieved successfully',
      data: donations,
    });
  } catch (error) {
    next(error);
  }
}

export async function getDonationById(req, res, next) {
  try {
    const donation = await populateDonation(
      Donation.findById(req.params.id),
    );

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: 'Donation not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Donation retrieved successfully',
      data: donation,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateDonation(req, res, next) {
  try {
    const fields = getDonationFields(req.body);

    if (Object.keys(fields).length === 0) {
      throw createRequestError('Provide at least one donation field to update');
    }

    await validateReferences(fields);

    const donation = await populateDonation(
      Donation.findByIdAndUpdate(
        req.params.id,
        { $set: fields },
        { new: true, runValidators: true },
      ),
    );

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: 'Donation not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Donation updated successfully',
      data: donation,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteDonation(req, res, next) {
  try {
    const donation = await Donation.findByIdAndDelete(req.params.id).select(
      '_id',
    );

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: 'Donation not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Donation deleted successfully',
      data: donation,
    });
  } catch (error) {
    next(error);
  }
}

export const getDonorDonationTotal = async (req, res) => {
  try {
    const donorId = req.user.id;

    const totalDonations = await Donation.countDocuments({
      donor_id: donorId,
    });

    res.status(200).json({
      totalDonations,
    });
  } catch (error) {
    console.error('Get donor donation total error:', error);

    res.status(500).json({
      message: 'Failed to count donation requests.',
    });
  }
};