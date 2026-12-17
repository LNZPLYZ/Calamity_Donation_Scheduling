import mongoose from "mongoose";
import Calamity from "../models/calamityModel.js";
import Donation from "../models/donationModel.js";
import DonationItem from "../models/donationItemModel.js";
import User from "../models/userModel.js";
import Transaction from "../models/transactionModel.js";

const createAllowedFields = new Set([
  "calamity_id",
  "pickup_house_number",
  "pickup_street",
  "pickup_barangay",
  "pickup_city_municipality",
  "pickup_province",
  "pickup_postal_code",
  "donation_date",
  "remarks",
]);

const updateAllowedFields = new Set([
  "calamity_id",
  "pickup_house_number",
  "pickup_street",
  "pickup_barangay",
  "pickup_city_municipality",
  "pickup_province",
  "pickup_postal_code",
  "donation_date",
  "remarks",
]);

const populateDonation = (query) =>
  query
    .populate("donor_id", "first_name last_name email")
    .populate("calamity_id", "calamity_name");

function createRequestError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export function getDonationFields(
  body,
  { operation = "create" } = {},
) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw createRequestError("Request body must be a JSON object");
  }

  const allowedFields =
    operation === "update" ? updateAllowedFields : createAllowedFields;

  const invalidFields = Object.keys(body).filter(
    (field) => !allowedFields.has(field),
  );

  if (invalidFields.length > 0) {
    throw createRequestError(
      `Unsupported donation field: ${invalidFields.join(", ")}`,
    );
  }

  const fields = { ...body };

  if (Object.hasOwn(fields, "calamity_id") && fields.calamity_id !== null) {
    if (typeof fields.calamity_id !== "string" || !fields.calamity_id.trim()) {
      throw createRequestError(
        "calamity_id must be a non-empty string or null",
      );
    }

    fields.calamity_id = fields.calamity_id.trim();
  }

  return fields;
}

async function validateReferences(fields, { donorRoles = ["Donor"] } = {}) {
  if (Object.hasOwn(fields, "donor_id")) {
    const donor = await User.findOne({
      _id: fields.donor_id,
      role: { $in: donorRoles },
    }).select("_id");

    if (!donor) {
      throw createRequestError("donor_id must reference an eligible account");
    }
  }

  if (Object.hasOwn(fields, "calamity_id") && fields.calamity_id !== null) {
    const calamity = await Calamity.exists({ _id: fields.calamity_id });

    if (!calamity) {
      throw createRequestError(
        "calamity_id must reference an existing calamity",
      );
    }
  }
}

async function attachDonationItems(donations) {
  // Fetch all related items in one query, then group them for the response.
  const donationIds = donations.map((donation) => donation._id);
  const items = await DonationItem.find({
    donation_id: { $in: donationIds },
  });
  const itemsByDonation = new Map();

  for (const item of items) {
    const donationId = item.donation_id.toString();
    const donationItems = itemsByDonation.get(donationId) || [];
    donationItems.push(item);
    itemsByDonation.set(donationId, donationItems);
  }

  return donations.map((donation) => ({
    ...donation.toObject(),
    items: itemsByDonation.get(donation._id.toString()) || [],
  }));
}

export function donationAccessFilter(user, donationId) {
  // Administrators can access any donation; other callers are scoped to their own.
  return user.role === "Administrator"
    ? { _id: donationId }
    : { _id: donationId, donor_id: user.id };
}

export async function createDonation(req, res, next) {
  const session = await mongoose.startSession();

  try {
    const { items, ...donationBody } = req.body;

    // Donor ID must come from the authenticated user, not the request.
    if (!req.user?.id) {
      throw createRequestError("Authentication required", 401);
    }

    // Reject requests without donation items.
    if (!Array.isArray(items) || items.length === 0) {
      throw createRequestError("At least one donation item is required");
    }

    // Validate donation fields and assign the authenticated donor.
    const fields = getDonationFields(donationBody);
    fields.donor_id = req.user.id;
    fields.donation_status = "Pending";

    await validateReferences(fields, { donorRoles: [req.user.role] });

    // Validate each donation item before saving.
    const validatedItems = items.map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        throw createRequestError("Each donation item must be an object");
      }

      const { item_name, category, quantity, unit, item_condition } = item;

      if (typeof item_name !== "string" || !item_name.trim()) {
        throw createRequestError("Item name is required");
      }

      if (typeof category !== "string" || !category.trim()) {
        throw createRequestError("Item category is required");
      }

      if (
        quantity === "" ||
        quantity === null ||
        quantity === undefined ||
        !Number.isFinite(Number(quantity)) ||
        Number(quantity) <= 0
      ) {
        throw createRequestError("Item quantity must be greater than zero");
      }

      return {
        item_name: item_name.trim(),
        category: category.trim(),
        quantity: Number(quantity),
        unit: unit?.trim() || "",
        item_condition: item_condition?.trim() || "",
      };
    });

    let createdDonation;

    // Save donation and its items as one transaction.
    await session.withTransaction(async () => {
      const [donation] = await Donation.create([fields], { session });

      const donationItems = validatedItems.map((item) => ({
        ...item,
        donation_id: donation._id,
      }));

      await DonationItem.insertMany(donationItems, { session });

      createdDonation = donation;
    });

    const populatedDonation = await populateDonation(
      Donation.findById(createdDonation._id),
    );

    const savedItems = await DonationItem.find({
      donation_id: createdDonation._id,
    });

    res.status(201).json({
      success: true,
      message: "Donation and items created successfully",
      data: {
        donation: populatedDonation,
        items: savedItems,
      },
    });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
}

export async function getDonations(_req, res, next) {
  try {
    const donations = await populateDonation(
      Donation.find().sort({ created_at: -1 }),
    );
    const data = await attachDonationItems(donations);

    res.status(200).json({
      success: true,
      message: "Donations retrieved successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMyDonations(req, res, next) {
  try {
    const donations = await populateDonation(
      Donation.find({ donor_id: req.user.id }).sort({ created_at: -1 }),
    );

    const donationData = await attachDonationItems(donations);

    res.status(200).json({
      success: true,
      message: "Your donations retrieved successfully",
      data: donationData,
    });
  } catch (error) {
    next(error);
  }
}

export async function getDonationById(req, res, next) {
  try {
    const donation = await populateDonation(Donation.findById(req.params.id));

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: "Donation not found",
      });
    }

    const [donationWithItems] = await attachDonationItems([donation]);

    res.status(200).json({
      success: true,
      message: "Donation retrieved successfully",
      data: donationWithItems,
    });
  } catch (error) {
    next(error);
  }
}


export async function updateDonation(req, res, next) {
  const session = await mongoose.startSession();

  try {
    const { items, ...donationBody } = req.body;

    // Items must be included when editing a donation.
    if (!Array.isArray(items) || items.length === 0) {
      throw createRequestError("At least one donation item is required");
    }

    // Validate donation information.
    const fields = getDonationFields(donationBody, {
      operation: "update",
    });

    if (Object.keys(fields).length === 0) {
      throw createRequestError("Provide donation information to update");
    }

    await validateReferences(fields);

    // Validate updated donation items.
    const validatedItems = items.map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        throw createRequestError("Each donation item must be an object");
      }

      const {
        item_name,
        category,
        quantity,
        unit,
        item_condition,
      } = item;

      if (typeof item_name !== "string" || !item_name.trim()) {
        throw createRequestError("Item name is required");
      }

      if (typeof category !== "string" || !category.trim()) {
        throw createRequestError("Item category is required");
      }

      if (
        quantity === "" ||
        quantity === null ||
        quantity === undefined ||
        !Number.isFinite(Number(quantity)) ||
        Number(quantity) <= 0
      ) {
        throw createRequestError(
          "Item quantity must be greater than zero",
        );
      }

      return {
        item_name: item_name.trim(),
        category: category.trim(),
        quantity: Number(quantity),
        unit: typeof unit === "string" ? unit.trim() : "",
        item_condition:
          typeof item_condition === "string"
            ? item_condition.trim()
            : "",
      };
    });

    let updatedDonation;

    // Update donation and items in one transaction.
    await session.withTransaction(async () => {
      const donation = await Donation.findOne({
        ...donationAccessFilter(req.user, req.params.id),
      }).session(session);

      if (!donation) {
        throw createRequestError("Donation not found", 404);
      }

      if (donation.donation_status !== "Pending") {
        throw createRequestError(
          "Only pending donations can be updated",
        );
      }

      // Update donation information.
      Object.assign(donation, fields);
      await donation.save({ session });

      // Remove previous donation items.
      await DonationItem.deleteMany(
        { donation_id: donation._id },
        { session },
      );

      // Insert updated donation items.
      const newItems = validatedItems.map((item) => ({
        ...item,
        donation_id: donation._id,
      }));

      await DonationItem.insertMany(newItems, { session });

      updatedDonation = donation;
    });

    // Retrieve updated donation and items.
    const populatedDonation = await populateDonation(
      Donation.findById(updatedDonation._id),
    );

    const savedItems = await DonationItem.find({
      donation_id: updatedDonation._id,
    });

    res.status(200).json({
      success: true,
      message: "Donation and items updated successfully",
      data: {
        donation: populatedDonation,
        items: savedItems,
      },
    });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
}


export async function deleteDonation(req, res, next) {
  try {
    const donation = await Donation.findOne({
      ...donationAccessFilter(req.user, req.params.id),
    });

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: "Donation not found",
      });
    }

    if (donation.donation_status !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending donations can be deleted",
      });
    }

    const hasPickupHistory = await Transaction.exists({
      donation_id: donation._id,
      transaction_type: "Pickup",
    });
    if (hasPickupHistory) {
      throw createRequestError(
        "Donations with pickup history cannot be deleted",
        409,
      );
    }

    const deletedDonation = await Donation.findOneAndDelete({
      ...donationAccessFilter(req.user, donation._id),
      donation_status: "Pending",
    });
    if (!deletedDonation) {
      throw createRequestError(
        "Donation status changed before it could be deleted",
        409,
      );
    }

    await DonationItem.deleteMany({
      donation_id: deletedDonation._id,
    });

    res.status(200).json({
      success: true,
      message: "Donation deleted successfully",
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
    console.error("Get donor donation total error:", error);

    res.status(500).json({
      message: "Failed to count donation requests.",
    });
  }
};
