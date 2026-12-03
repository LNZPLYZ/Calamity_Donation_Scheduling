import mongoose from "mongoose";
import AssistanceRequest from "../models/AssistanceRequest.js";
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

export function validateDistributionPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw requestError("Request body must be a JSON object");
  }
  const allowedFields = new Set([
    "donation_id",
    "assistance_request_id",
    "volunteer_id",
    "scheduled_date",
    "items",
    "remarks",
  ]);
  const unsupported = Object.keys(body).filter((field) => !allowedFields.has(field));
  if (unsupported.length) {
    throw requestError(`Unsupported distribution field: ${unsupported.join(", ")}`);
  }
  for (const field of ["donation_id", "assistance_request_id", "volunteer_id"]) {
    if (typeof body[field] !== "string" || !body[field].trim()) {
      throw requestError(`${field.replaceAll("_", " ")} is required`);
    }
  }
  if (
    typeof body.scheduled_date !== "string" ||
    Number.isNaN(Date.parse(body.scheduled_date)) ||
    new Date(body.scheduled_date) <= new Date()
  ) {
    throw requestError("scheduled_date must be a future date and time");
  }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    throw requestError("At least one distribution item is required");
  }
  if (body.remarks !== undefined && typeof body.remarks !== "string") {
    throw requestError("Distribution remarks must be a string");
  }

  const seen = new Set();
  const items = body.items.map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw requestError("Each distribution item must be an object");
    }
    const unsupportedItemFields = Object.keys(item).filter(
      (field) => !["donation_item_id", "assistance_item_id", "quantity"].includes(field),
    );
    if (unsupportedItemFields.length) {
      throw requestError(`Unsupported distribution item field: ${unsupportedItemFields.join(", ")}`);
    }
    if (
      typeof item.donation_item_id !== "string" ||
      !item.donation_item_id.trim() ||
      typeof item.assistance_item_id !== "string" ||
      !item.assistance_item_id.trim()
    ) {
      throw requestError("Each distribution line must select a donated item and requested item");
    }
    if (
      item.quantity === "" ||
      item.quantity === null ||
      item.quantity === undefined ||
      !Number.isFinite(Number(item.quantity)) ||
      Number(item.quantity) <= 0
    ) {
      throw requestError("Distribution quantity must be greater than zero");
    }
    const key = `${item.donation_item_id.trim()}:${item.assistance_item_id.trim()}`;
    if (seen.has(key)) {
      throw requestError("A donated item and requested item pair can appear only once");
    }
    seen.add(key);
    return {
      donation_item_id: item.donation_item_id.trim(),
      assistance_item_id: item.assistance_item_id.trim(),
      quantity: Number(item.quantity),
    };
  });

  return {
    donation_id: body.donation_id.trim(),
    assistance_request_id: body.assistance_request_id.trim(),
    volunteer_id: body.volunteer_id.trim(),
    scheduled_date: new Date(body.scheduled_date),
    items,
    remarks: body.remarks?.trim() || "",
  };
}

async function loadTransaction(transactionId) {
  return Transaction.findById(transactionId)
    .populate({
      path: "donation_id",
      select: "donor_id donation_status pickup_house_number pickup_street pickup_barangay pickup_city_municipality pickup_province pickup_postal_code",
      populate: { path: "donor_id", select: "first_name last_name" },
    })
    .populate({
      path: "assistance_request_id",
      select: "receiver_id request_reason request_status",
      populate: {
        path: "receiver_id",
        select: "first_name last_name house_number street barangay city_municipality province postal_code",
      },
    })
    .populate("user_id", "first_name last_name");
}

async function attachDonationItems(donations) {
  const donationIds = donations.map((donation) => donation._id);
  const items = await DonationItem.find({ donation_id: { $in: donationIds } });
  const itemsByDonation = new Map();
  for (const item of items) {
    const list = itemsByDonation.get(item.donation_id) || [];
    list.push(item);
    itemsByDonation.set(item.donation_id, list);
  }
  return donations.map((donation) => ({
    ...donation.toObject(),
    items: itemsByDonation.get(donation._id) || [],
  }));
}

export async function listTransactions(req, res, next) {
  try {
    const filter = {};
    if (req.user.role === "Volunteer") {
      filter.user_id = req.user.id;
      filter.transaction_type = { $in: ["Pickup", "Distribution"] };
    }

    const transactions = await Transaction.find(filter)
      .sort({ scheduled_date: 1, created_at: -1 })
      .populate({
        path: "donation_id",
        select: "donor_id donation_status pickup_house_number pickup_street pickup_barangay pickup_city_municipality pickup_province pickup_postal_code",
        populate: { path: "donor_id", select: "first_name last_name" },
      })
      .populate({
        path: "assistance_request_id",
        select: "receiver_id request_reason request_status",
        populate: {
          path: "receiver_id",
          select: "first_name last_name house_number street barangay city_municipality province postal_code",
        },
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
        assistance_request_id: transaction.assistance_request_id || null,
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

export async function listMyDistributions(req, res, next) {
  try {
    const requests = await AssistanceRequest.find({
      receiver_id: req.user.id,
    }).select("_id");
    const transactions = await Transaction.find({
      assistance_request_id: { $in: requests.map((request) => request._id) },
      transaction_type: "Distribution",
    })
      .sort({ scheduled_date: -1, created_at: -1 })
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

export async function listDistributionOptions(_req, res, next) {
  try {
    const [collected, received, requests, volunteers, distributions] =
      await Promise.all([
        Donation.find({ donation_status: "Collected" })
          .populate("donor_id", "first_name last_name")
          .sort({ created_at: 1 }),
        Donation.find({ donation_status: "Received" })
          .populate("donor_id", "first_name last_name")
          .sort({ created_at: 1 }),
        AssistanceRequest.find({
          request_status: { $in: ["Approved", "Partially Fulfilled"] },
        })
          .populate("receiver_id", "first_name last_name")
          .sort({ created_at: 1 }),
        User.find({ role: "Volunteer", account_status: "Active" })
          .select("_id first_name last_name")
          .sort({ first_name: 1 }),
        Transaction.find({
          transaction_type: "Distribution",
          transaction_status: { $ne: "Cancelled" },
        }).select("donation_id assistance_request_id items"),
      ]);

    const [collectedWithItems, receivedWithItems] = await Promise.all([
      attachDonationItems(collected),
      attachDonationItems(received),
    ]);

    const donatedQuantities = new Map();
    const requestedQuantities = new Map();
    for (const transaction of distributions) {
      for (const item of transaction.items || []) {
        const donationKey = item.donation_item_id;
        const requestKey = `${transaction.assistance_request_id}:${item.assistance_item_id}`;
        donatedQuantities.set(
          donationKey,
          (donatedQuantities.get(donationKey) || 0) + item.quantity,
        );
        requestedQuantities.set(
          requestKey,
          (requestedQuantities.get(requestKey) || 0) + item.quantity,
        );
      }
    }

    const availableDonations = receivedWithItems.map((donation) => ({
      ...donation,
      items: donation.items.map((item) => ({
        ...item.toObject(),
        available_quantity: Math.max(
          0,
          item.quantity - (donatedQuantities.get(item._id) || 0),
        ),
      })),
    }));
    const requestOptions = requests.map((request) => ({
      ...request.toObject(),
      items: request.items.map((item) => ({
        ...item.toObject(),
        remaining_quantity: Math.max(
          0,
          item.quantity -
            (requestedQuantities.get(`${request._id}:${item._id}`) || 0),
        ),
      })),
    }));

    res.status(200).json({
      success: true,
      data: {
        collected_donations: collectedWithItems,
        received_donations: availableDonations,
        assistance_requests: requestOptions,
        volunteers,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function confirmDonationReceived(req, res, next) {
  const session = await mongoose.startSession();
  try {
    if (
      req.body &&
      (typeof req.body !== "object" ||
        Array.isArray(req.body) ||
        Object.keys(req.body).some((field) => field !== "remarks"))
    ) {
      throw requestError("Provide only an optional remarks field");
    }
    if (req.body?.remarks !== undefined && typeof req.body.remarks !== "string") {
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

export async function createDistribution(req, res, next) {
  const session = await mongoose.startSession();
  try {
    const fields = validateDistributionPayload(req.body);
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
      const donation = await Donation.findOne({
        _id: fields.donation_id,
        donation_status: "Received",
      }).session(session);
      if (!donation) {
        const exists = await Donation.exists({ _id: fields.donation_id }).session(session);
        if (!exists) throw requestError("Donation not found", 404);
        throw requestError("Only received donations can be distributed", 409);
      }

      const request = await AssistanceRequest.findOne({
        _id: fields.assistance_request_id,
        request_status: { $in: ["Approved", "Partially Fulfilled"] },
      }).session(session);
      if (!request) {
        const exists = await AssistanceRequest.exists({
          _id: fields.assistance_request_id,
        }).session(session);
        if (!exists) throw requestError("Assistance request not found", 404);
        throw requestError("Only approved requests can receive distributions", 409);
      }

      await Donation.updateOne(
        { _id: donation._id },
        { $inc: { distribution_revision: 1 } },
        { session },
      );
      await AssistanceRequest.updateOne(
        { _id: request._id },
        { $inc: { distribution_revision: 1 } },
        { session },
      );

      const donationItems = await DonationItem.find({
        donation_id: donation._id,
      }).session(session);
      const reservations = await Transaction.find({
        transaction_type: "Distribution",
        transaction_status: { $ne: "Cancelled" },
        $or: [
          { donation_id: donation._id },
          { assistance_request_id: request._id },
        ],
      }).session(session);
      const donatedById = new Map(
        donationItems.map((item) => [item._id, item]),
      );
      const requestedById = new Map(
        request.items.map((item) => [item._id.toString(), item]),
      );
      const donatedAllocated = new Map();
      const requestedAllocated = new Map();
      for (const reservation of reservations) {
        for (const line of reservation.items) {
          if (reservation.donation_id === donation._id) {
            donatedAllocated.set(
              line.donation_item_id,
              (donatedAllocated.get(line.donation_item_id) || 0) + line.quantity,
            );
          }
          if (reservation.assistance_request_id === request._id) {
            requestedAllocated.set(
              line.assistance_item_id,
              (requestedAllocated.get(line.assistance_item_id) || 0) + line.quantity,
            );
          }
        }
      }

      const distributionItems = fields.items.map((line) => {
        const donatedItem = donatedById.get(line.donation_item_id);
        const requestedItem = requestedById.get(line.assistance_item_id);
        if (!donatedItem || !requestedItem) {
          throw requestError("A distribution item does not belong to the selected donation or request");
        }
        if (
          donatedItem.category !== requestedItem.category ||
          String(donatedItem.unit || "").trim().toLowerCase() !==
            String(requestedItem.unit || "").trim().toLowerCase()
        ) {
          throw requestError("Donated and requested items must have matching categories and units");
        }
        const donatedRemaining =
          donatedItem.quantity - (donatedAllocated.get(donatedItem._id) || 0);
        const requestedRemaining =
          requestedItem.quantity -
          (requestedAllocated.get(requestedItem._id.toString()) || 0);
        if (line.quantity > donatedRemaining + 1e-9) {
          throw requestError(`Distribution exceeds available stock for ${donatedItem.item_name}`);
        }
        if (line.quantity > requestedRemaining + 1e-9) {
          throw requestError(`Distribution exceeds remaining requested quantity for ${requestedItem.item_name}`);
        }
        donatedAllocated.set(
          donatedItem._id,
          (donatedAllocated.get(donatedItem._id) || 0) + line.quantity,
        );
        requestedAllocated.set(
          requestedItem._id.toString(),
          (requestedAllocated.get(requestedItem._id.toString()) || 0) +
            line.quantity,
        );
        return {
          donation_item_id: donatedItem._id,
          assistance_item_id: requestedItem._id.toString(),
          item_name: donatedItem.item_name,
          category: donatedItem.category,
          quantity: line.quantity,
          unit: donatedItem.unit,
        };
      });

      [created] = await Transaction.create(
        [{
          donation_id: donation._id,
          assistance_request_id: request._id,
          user_id: fields.volunteer_id,
          transaction_type: "Distribution",
          transaction_status: "Scheduled",
          requested_date: new Date(),
          scheduled_date: fields.scheduled_date,
          remarks: fields.remarks,
          items: distributionItems,
        }],
        { session },
      );
    });

    res.status(201).json({
      success: true,
      message: "Distribution scheduled successfully",
      data: await loadTransaction(created._id),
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
        transaction_type: { $in: ["Pickup", "Distribution"] },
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
        transaction_type: { $in: ["Pickup", "Distribution"] },
      });
      if (!existing) {
        return res.status(404).json({
          success: false,
          message: "Pickup transaction not found",
        });
      }
      throw requestError("Only scheduled transactions can be changed", 409);
    }

    res.status(200).json({
      success: true,
      message: `${transaction.transaction_type} schedule updated successfully`,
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
      cancelled = await Transaction.findOneAndUpdate(
        {
          _id: req.params.id,
          transaction_type: { $in: ["Pickup", "Distribution"] },
          transaction_status: "Scheduled",
        },
        { $set: { transaction_status: "Cancelled" } },
        { new: true, session },
      );
      if (!cancelled) {
        const existing = await Transaction.exists({
          _id: req.params.id,
          transaction_type: { $in: ["Pickup", "Distribution"] },
        }).session(session);
        if (!existing) throw requestError("Transaction not found", 404);
        throw requestError("Only scheduled pickups or distributions can be cancelled", 409);
      }

      if (cancelled.transaction_type === "Pickup") {
        const donation = await Donation.findOneAndUpdate(
          { _id: cancelled.donation_id, donation_status: "Pickup Requested" },
          { $set: { donation_status: "Pending" } },
          { new: true, session },
        );
        if (!donation) {
          throw requestError("Donation status could not be restored after cancellation", 409);
        }
      } else {
        await Donation.updateOne(
          { _id: cancelled.donation_id },
          { $inc: { distribution_revision: 1 } },
          { session },
        );
        await AssistanceRequest.updateOne(
          { _id: cancelled.assistance_request_id },
          { $inc: { distribution_revision: 1 } },
          { session },
        );
      }
    });

    res.status(200).json({
      success: true,
      message: `${cancelled.transaction_type} cancelled successfully`,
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
      const expectedStatus = status === "In Progress" ? "Scheduled" : "In Progress";
      updated = await Transaction.findOneAndUpdate(
        {
          _id: req.params.id,
          user_id: req.user.id,
          transaction_type: { $in: ["Pickup", "Distribution"] },
          transaction_status: expectedStatus,
        },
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
          !["Pickup", "Distribution"].includes(existing.transaction_type)
        ) {
          throw requestError("Transaction not found", 404);
        }
        if (existing.user_id !== req.user.id) {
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
        if (updated.transaction_type === "Pickup") {
          const donation = await Donation.findOneAndUpdate(
            { _id: updated.donation_id, donation_status: "Pickup Requested" },
            { $set: { donation_status: "Collected" } },
            { new: true, session },
          );
          if (!donation) {
            throw requestError("Donation status could not be updated after pickup", 409);
          }
        } else {
          await AssistanceRequest.updateOne(
            { _id: updated.assistance_request_id },
            { $inc: { distribution_revision: 1 } },
            { session },
          );
          const request = await AssistanceRequest.findById(
            updated.assistance_request_id,
          ).session(session);
          if (!request) {
            throw requestError("Assistance request not found", 404);
          }
          const completedDistributions = await Transaction.find({
            assistance_request_id: request._id,
            transaction_type: "Distribution",
            transaction_status: "Completed",
          }).session(session);
          const fulfilledQuantities = new Map();
          for (const distribution of completedDistributions) {
            for (const item of distribution.items) {
              const key = item.assistance_item_id;
              fulfilledQuantities.set(
                key,
                (fulfilledQuantities.get(key) || 0) + item.quantity,
              );
            }
          }

          let fullyFulfilled = true;
          for (const item of request.items) {
            item.fulfilled_quantity =
              fulfilledQuantities.get(item._id.toString()) || 0;
            if (item.fulfilled_quantity + 1e-9 < item.quantity) {
              fullyFulfilled = false;
            }
          }
          request.request_status = fullyFulfilled
            ? "Fulfilled"
            : "Partially Fulfilled";
          request.fulfilled_by = req.user.id;
          request.fulfilled_at = new Date();
          request.fulfillment_remarks = updated.remarks || "";
          await request.save({ session });
        }
      }
    });

    res.status(200).json({
      success: true,
      message: `${updated.transaction_type} marked ${status.toLowerCase()} successfully`,
      data: await loadTransaction(updated._id),
    });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
}
