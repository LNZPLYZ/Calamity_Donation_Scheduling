import mongoose from "mongoose";
import Donation from "../models/donationModel.js";
import DonationItem from "../models/donationItemModel.js";
import Transaction from "../models/transactionModel.js";
import User from "../models/userModel.js";

function requestError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export function validatePickupSchedulePayload(body, { requireDonation = true } = {}) {
  // Rescheduling reuses this validator but keeps the donation ID from the existing transaction.
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw requestError("Request body must be a JSON object");
  }

  const allowedFields = new Set([
    ...(requireDonation ? ["donation_id"] : []),
    "volunteer_id",
    "scheduled_date",
    "remarks",
  ]);
  const unsupported = Object.keys(body).filter((field) => !allowedFields.has(field));
  if (unsupported.length) {
    throw requestError(`Unsupported pickup field: ${unsupported.join(", ")}`);
  }
  const requiredFields = requireDonation
    ? ["donation_id", "volunteer_id"]
    : ["volunteer_id"];
  for (const field of requiredFields) {
    if (typeof body[field] !== "string" || !body[field].trim()) {
      throw requestError(`${field.replace("_", " ")} is required`);
    }
  }
  if (
    typeof body.scheduled_date !== "string" ||
    Number.isNaN(Date.parse(body.scheduled_date)) ||
    new Date(body.scheduled_date) <= new Date()
  ) {
    throw requestError("scheduled_date must be a future date and time");
  }
  if (body.remarks !== undefined && typeof body.remarks !== "string") {
    throw requestError("Pickup remarks must be a string");
  }

  return {
    donation_id: body.donation_id?.trim() || null,
    volunteer_id: body.volunteer_id.trim(),
    scheduled_date: new Date(body.scheduled_date),
    remarks: body.remarks?.trim() || "",
  };
}

export function validatePickupStatusPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw requestError("Request body must be a JSON object");
  }
  const fields = Object.keys(body);
  if (fields.some((field) => field !== "status") || fields.length !== 1) {
    throw requestError("Provide only a status field");
  }
  if (!["In Progress", "Completed"].includes(body.status)) {
    throw requestError("Pickup status must be In Progress or Completed");
  }
  return body.status;
}

// Include the expected current state in the update filter to prevent invalid or concurrent transitions.
export function buildPickupStatusFilter({
  transactionId,
  userId,
  role,
  expectedStatus,
}) {
  return {
    _id: transactionId,
    ...(role === "Administrator" ? {} : { user_id: userId }),
    transaction_type: "Pickup",
    transaction_status: expectedStatus,
  };
}

async function loadTransaction(transactionId) {
  return Transaction.findById(transactionId)
    .populate({
      path: "donation_id",
      select: "donor_id donation_status pickup_house_number pickup_street pickup_barangay pickup_city_municipality pickup_province pickup_postal_code",
      populate: { path: "donor_id", select: "first_name last_name" },
    })
    .populate("user_id", "first_name last_name");
}

async function attachDonationItems(donations) {
  const donationIds = donations.map((donation) => donation._id);
  const items = await DonationItem.find({ donation_id: { $in: donationIds } });
  const itemsByDonation = new Map();
  for (const item of items) {
    const donationId = item.donation_id.toString();
    const list = itemsByDonation.get(donationId) || [];
    list.push(item);
    itemsByDonation.set(donationId, list);
  }
  return donations.map((donation) => ({
    ...donation.toObject(),
    items: itemsByDonation.get(donation._id.toString()) || [],
  }));
}

export async function listTransactions(req, res, next) {
  try {
    const filter = req.user.role === "Volunteer"
      ? { user_id: req.user.id, transaction_type: "Pickup" }
      : { transaction_type: { $in: ["Pickup", "Receiving"] } };

    const transactions = await Transaction.find(filter)
      .sort({ scheduled_date: 1, created_at: -1 })
      .populate({
        path: "donation_id",
        select: "donor_id donation_status pickup_house_number pickup_street pickup_barangay pickup_city_municipality pickup_province pickup_postal_code",
        populate: { path: "donor_id", select: "first_name last_name" },
      })
      .populate("user_id", "first_name last_name");

    const donations = transactions
      .map((transaction) => transaction.donation_id)
      .filter(Boolean);
    const donationsWithItems = await attachDonationItems(donations);
    const itemsByDonation = new Map(
      donationsWithItems.map((donation) => [donation._id, donation.items]),
    );

    res.status(200).json({
      success: true,
      count: transactions.length,
      data: transactions.map((transaction) => ({
        ...transaction.toObject(),
        donation_id: transaction.donation_id
          ? {
              ...transaction.donation_id.toObject(),
              items: itemsByDonation.get(transaction.donation_id._id) || [],
            }
          : null,
      })),
    });
  } catch (error) {
    next(error);
  }
}

export async function listMyPickupTransactions(req, res, next) {
  try {
    const donations = await Donation.find({ donor_id: req.user.id }).select("_id");
    const transactions = await Transaction.find({
      donation_id: { $in: donations.map((donation) => donation._id) },
      transaction_type: "Pickup",
    })
      .sort({ created_at: -1 })
      .populate("user_id", "first_name last_name");

    res.status(200).json({
      success: true,
      count: transactions.length,
      data: transactions,
    });
  } catch (error) {
    next(error);
  }
}

export async function listEligibleDonations(_req, res, next) {
  try {
    const donations = await Donation.find({ donation_status: "Pending" })
      .populate("donor_id", "first_name last_name email")
      .sort({ created_at: 1 });
    const data = await attachDonationItems(donations);
    res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
}

export async function listActiveVolunteers(_req, res, next) {
  try {
    const volunteers = await User.find({
      role: "Volunteer",
      account_status: "Active",
    })
      .select("_id first_name last_name email")
      .sort({ first_name: 1 });
    res.status(200).json({ success: true, data: volunteers });
  } catch (error) {
    next(error);
  }
}

export async function listReceivingQueue(_req, res, next) {
  try {
    const donations = await Donation.find({ donation_status: "Collected" })
      .populate("donor_id", "first_name last_name")
      .populate("calamity_id", "calamity_name city_municipality")
      .sort({ created_at: 1 });
    const data = await attachDonationItems(donations);

    res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    next(error);
  }
}

export async function listReceiptHistory(_req, res, next) {
  try {
    const receipts = await Transaction.find({
      transaction_type: "Receiving",
      transaction_status: "Completed",
    })
      .sort({ transaction_date: -1, created_at: -1 })
      .populate({
        path: "donation_id",
        populate: { path: "calamity_id", select: "calamity_name city_municipality" },
      })
      .populate("user_id", "first_name last_name");

    res.status(200).json({
      success: true,
      count: receipts.length,
      data: receipts,
    });
  } catch (error) {
    next(error);
  }
}

export async function confirmDonationReceived(req, res, next) {
  const session = await mongoose.startSession();
  try {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      throw requestError("Request body must be a JSON object");
    }
    const unsupported = Object.keys(req.body).filter(
      (field) => !["remarks", "items"].includes(field),
    );
    if (unsupported.length) {
      throw requestError(`Unsupported receiving field: ${unsupported.join(", ")}`);
    }
    if (req.body.remarks !== undefined && typeof req.body.remarks !== "string") {
      throw requestError("Receiving remarks must be a string");
    }

    let transaction;
    await session.withTransaction(async () => {
      const donation = await Donation.findOneAndUpdate(
        { _id: req.params.donationId, donation_status: "Collected" },
        { $set: { donation_status: "Received" } },
        { new: true, session },
      );
      if (!donation) {
        const exists = await Donation.exists({ _id: req.params.donationId }).session(session);
        if (!exists) throw requestError("Donation not found", 404);
        throw requestError("Only collected donations can be confirmed as received", 409);
      }

      const declaredItems = await DonationItem.find({
        donation_id: donation._id,
      }).session(session);

      const receivedItems = req.body.items;
      let receiptLines = [];
      // Match each submitted quantity to exactly one item from this donation before recording it.
      if (receivedItems !== undefined) {
        if (!Array.isArray(receivedItems) || receivedItems.length !== declaredItems.length) {
          throw requestError("Provide an actual quantity for every donated item");
        }

        const declaredById = new Map(declaredItems.map((item) => [item._id, item]));
        const seen = new Set();
        receiptLines = receivedItems.map((line) => {
          if (!line || typeof line !== "object" || Array.isArray(line)) {
            throw requestError("Each receiving item must be an object");
          }
          if (typeof line.donation_item_id !== "string") {
            throw requestError("Each receiving item must include a donation_item_id");
          }
          if (seen.has(line.donation_item_id)) {
            throw requestError("A donated item can appear only once");
          }
          seen.add(line.donation_item_id);
          const declared = declaredById.get(line.donation_item_id);
          if (!declared) {
            throw requestError("Receiving item does not belong to this donation");
          }
          if (
            line.received_quantity === "" ||
            line.received_quantity === null ||
            line.received_quantity === undefined ||
            !Number.isFinite(Number(line.received_quantity)) ||
            Number(line.received_quantity) < 0
          ) {
            throw requestError("Received quantity must be zero or greater");
          }
          return {
            donation_item_id: declared._id,
            item_name: declared.item_name,
            category: declared.category,
            quantity: Number(line.received_quantity),
            unit: declared.unit,
          };
        });

        if (seen.size !== declaredItems.length) {
          throw requestError("Provide an actual quantity for every donated item");
        }
      } else {
        // Keep compatibility with clients that confirm a receipt without sending counted quantities.
        receiptLines = declaredItems.map((item) => ({
          donation_item_id: item._id,
          item_name: item.item_name,
          category: item.category,
          quantity: item.quantity,
          unit: item.unit,
        }));
      }

      [transaction] = await Transaction.create(
        [{
          donation_id: donation._id,
          user_id: req.user.id,
          transaction_type: "Receiving",
          transaction_status: "Completed",
          transaction_date: new Date(),
          remarks:
            typeof req.body?.remarks === "string"
              ? req.body.remarks.trim()
              : "",
          items: receiptLines,
        }],
        { session },
      );
    });

    res.status(201).json({
      success: true,
      message: "Donation receipt confirmed",
      data: await loadTransaction(transaction._id),
    });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
}

export async function schedulePickup(req, res, next) {
  const session = await mongoose.startSession();
  try {
    const fields = validatePickupSchedulePayload(req.body);
    const volunteer = await User.findOne({
      _id: fields.volunteer_id,
      role: "Volunteer",
      account_status: "Active",
    }).select("_id");
    if (!volunteer) {
      throw requestError("volunteer_id must reference an active volunteer");
    }

    let created;
    await session.withTransaction(async () => {
      // Claim the donation and create its pickup record atomically so it cannot be scheduled twice.
      const donation = await Donation.findOneAndUpdate(
        { _id: fields.donation_id, donation_status: "Pending" },
        { $set: { donation_status: "Pickup Requested" } },
        { new: true, session },
      );
      if (!donation) {
        const existing = await Donation.exists({ _id: fields.donation_id }).session(session);
        if (!existing) throw requestError("Donation not found", 404);
        throw requestError("Only pending donations can be scheduled for pickup", 409);
      }

      [created] = await Transaction.create(
        [{
          donation_id: donation._id,
          user_id: fields.volunteer_id,
          transaction_type: "Pickup",
          transaction_status: "Scheduled",
          requested_date: new Date(),
          scheduled_date: fields.scheduled_date,
          remarks: fields.remarks,
        }],
        { session },
      );
    });

    res.status(201).json({
      success: true,
      message: "Donation pickup scheduled successfully",
      data: await loadTransaction(created._id),
    });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
}

export async function reschedulePickup(req, res, next) {
  try {
    const fields = validatePickupSchedulePayload(req.body, {
      requireDonation: false,
    });
    const volunteer = await User.findOne({
      _id: fields.volunteer_id,
      role: "Volunteer",
      account_status: "Active",
    }).select("_id");
    if (!volunteer) {
      throw requestError("volunteer_id must reference an active volunteer");
    }

    const transaction = await Transaction.findOneAndUpdate(
      {
        _id: req.params.id,
        transaction_type: "Pickup",
        transaction_status: "Scheduled",
      },
      {
        $set: {
          user_id: fields.volunteer_id,
          scheduled_date: fields.scheduled_date,
          remarks: fields.remarks,
        },
      },
      { new: true, runValidators: true },
    );
    if (!transaction) {
      const existing = await Transaction.exists({
        _id: req.params.id,
        transaction_type: "Pickup",
      });
      if (!existing) {
        return res.status(404).json({
          success: false,
          message: "Pickup transaction not found",
        });
      }
      throw requestError("Only scheduled pickups can be changed", 409);
    }

    res.status(200).json({
      success: true,
      message: "Pickup schedule updated successfully",
      data: await loadTransaction(transaction._id),
    });
  } catch (error) {
    next(error);
  }
}

export async function cancelPickup(req, res, next) {
  const session = await mongoose.startSession();
  try {
    let cancelled;
    await session.withTransaction(async () => {
      // Keep cancellation and restoring the donation to Pending as one atomic state change.
      cancelled = await Transaction.findOneAndUpdate(
        {
          _id: req.params.id,
          transaction_type: "Pickup",
          transaction_status: "Scheduled",
        },
        { $set: { transaction_status: "Cancelled" } },
        { new: true, session },
      );
      if (!cancelled) {
        const existing = await Transaction.exists({
          _id: req.params.id,
          transaction_type: "Pickup",
        }).session(session);
        if (!existing) throw requestError("Pickup transaction not found", 404);
        throw requestError("Only scheduled pickups can be cancelled", 409);
      }

      const donation = await Donation.findOneAndUpdate(
        { _id: cancelled.donation_id, donation_status: "Pickup Requested" },
        { $set: { donation_status: "Pending" } },
        { new: true, session },
      );
      if (!donation) {
        throw requestError("Donation status could not be restored after cancellation", 409);
      }
    });

    res.status(200).json({
      success: true,
      message: "Pickup cancelled successfully",
      data: await loadTransaction(cancelled._id),
    });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
}

export async function updatePickupStatus(req, res, next) {
  const session = await mongoose.startSession();
  try {
    const status = validatePickupStatusPayload(req.body);
    let updated;
    await session.withTransaction(async () => {
      // A volunteer may update only their own pickup; administrators can update any assignment.
      const expectedStatus = status === "In Progress" ? "Scheduled" : "In Progress";
      updated = await Transaction.findOneAndUpdate(
        buildPickupStatusFilter({
          transactionId: req.params.id,
          userId: req.user.id,
          role: req.user.role,
          expectedStatus,
        }),
        {
          $set: {
            transaction_status: status,
            ...(status === "Completed" ? { transaction_date: new Date() } : {}),
          },
        },
        { new: true, session },
      );

      if (!updated) {
        const existing = await Transaction.findById(req.params.id)
          .select("user_id transaction_type transaction_status")
          .session(session);
        if (
          !existing ||
          existing.transaction_type !== "Pickup"
        ) {
          throw requestError("Pickup transaction not found", 404);
        }
        if (
          req.user.role !== "Administrator" &&
          existing.user_id.toString() !== req.user.id
        ) {
          throw requestError("This pickup is not assigned to you", 403);
        }
        throw requestError(
          status === "In Progress"
            ? "Only scheduled pickups can be started"
            : "Only in-progress pickups can be completed",
          409,
        );
      }

      if (status === "Completed") {
        const donation = await Donation.findOneAndUpdate(
          { _id: updated.donation_id, donation_status: "Pickup Requested" },
          { $set: { donation_status: "Collected" } },
          { new: true, session },
        );
        if (!donation) {
          throw requestError("Donation status could not be updated after pickup", 409);
        }
      }
    });

    res.status(200).json({
      success: true,
      message: `Pickup marked ${status.toLowerCase()} successfully`,
      data: await loadTransaction(updated._id),
    });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
}
