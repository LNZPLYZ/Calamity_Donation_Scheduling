
import AssistanceRequest from "../models/AssistanceRequest.js";
import Calamity from "../models/calamityModel.js";
import User from "../models/userModel.js";

const ALLOWED_CATEGORIES = [
  "Food",
  "Water",
  "Clothing",
  "Hygiene",
  "Medical Supplies",
  "Shelter Supplies",
  "Cleaning Supplies",
  "Baby Supplies",
  "Emergency Supplies",
  "Education Supplies",
  "Livelihood Supplies",
  "Financial Assistance",
  "Other",
];

function createRequestError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export async function createAssistanceRequest(req, res, next) {
  try {
    const receiverId = req.user?.id;

    if (!receiverId) {
      throw createRequestError("Authentication required", 401);
    }

    // Verify that the authenticated user is a Receiver.
    const receiver = await User.findOne({
      _id: receiverId,
      role: "Receiver",
    }).select("_id");

    if (!receiver) {
      throw createRequestError(
        "Only registered receivers can submit assistance requests",
        403
      );
    }

    const { calamity_id, request_reason, items } = req.body;

    // Validate request reason.
    if (
      typeof request_reason !== "string" ||
      !request_reason.trim()
    ) {
      throw createRequestError("Request reason is required");
    }

    // Validate requested items.
    if (!Array.isArray(items) || items.length === 0) {
      throw createRequestError(
        "At least one requested item is required"
      );
    }

    // Validate calamity reference if provided.
    if (calamity_id) {
      const calamity = await Calamity.exists({
        _id: calamity_id,
      });

      if (!calamity) {
        throw createRequestError("Calamity not found");
      }
    }

    // Validate each requested item.
    const validatedItems = items.map((item) => {
      if (
        !item ||
        typeof item !== "object" ||
        Array.isArray(item)
      ) {
        throw createRequestError(
          "Each requested item must be an object"
        );
      }

      const {
        item_name,
        category,
        quantity,
        unit,
        remarks,
      } = item;

      if (
        typeof item_name !== "string" ||
        !item_name.trim()
      ) {
        throw createRequestError("Item name is required");
      }

      if (
        typeof category !== "string" ||
        !ALLOWED_CATEGORIES.includes(category)
      ) {
        throw createRequestError("Invalid item category");
      }

      if (
        quantity === "" ||
        quantity === null ||
        quantity === undefined ||
        !Number.isFinite(Number(quantity)) ||
        Number(quantity) <= 0
      ) {
        throw createRequestError(
          "Item quantity must be greater than zero"
        );
      }

      if (
        typeof unit !== "string" ||
        !unit.trim()
      ) {
        throw createRequestError("Item unit is required");
      }

      return {
        item_name: item_name.trim(),
        category,
        quantity: Number(quantity),
        unit: unit.trim(),
        remarks:
          typeof remarks === "string" ? remarks.trim() : "",
      };
    });

    // Save the assistance request.
    const assistanceRequest = await AssistanceRequest.create({
      receiver_id: receiverId,
      calamity_id: calamity_id || null,
      request_reason: request_reason.trim(),
      items: validatedItems,
    });

    res.status(201).json({
      success: true,
      message: "Assistance request submitted successfully",
      data: assistanceRequest,
    });

  } catch (error) {
    next(error);
  }
}

export async function getMyAssistanceRequests(req, res, next) {
  try {
    const receiverId = req.user?.id;

    if (!receiverId) {
      throw createRequestError("Authentication required", 401);
    }

    const requests = await AssistanceRequest.find({
      receiver_id: receiverId,
    }).sort({ created_at: -1 });

    res.status(200).json({
      success: true,
      count: requests.length,
      data: requests,
    });
  } catch (error) {
    next(error);
  }
}
