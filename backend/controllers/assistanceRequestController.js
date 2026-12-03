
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
    })
      .populate("reviewed_by", "first_name last_name")
      .populate("assigned_volunteer_id", "first_name last_name")
      .sort({ created_at: -1 });

    res.status(200).json({
      success: true,
      count: requests.length,
      data: requests,
    });
  } catch (error) {
    next(error);
  }
}

export function validateReviewPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw createRequestError("Request body must be a JSON object");
  }

  const unsupported = Object.keys(body).filter(
    (field) => !["status", "remarks", "assigned_volunteer_id"].includes(field),
  );
  if (unsupported.length) {
    throw createRequestError(`Unsupported review field: ${unsupported.join(", ")}`);
  }

  if (!["Approved", "Rejected"].includes(body.status)) {
    throw createRequestError("Review status must be Approved or Rejected");
  }

  if (body.remarks !== undefined && typeof body.remarks !== "string") {
    throw createRequestError("Review remarks must be a string");
  }

  if (body.status === "Approved" &&
      (typeof body.assigned_volunteer_id !== "string" ||
       !body.assigned_volunteer_id.trim())) {
    throw createRequestError("A volunteer must be assigned when approving a request");
  }

  if (body.status === "Rejected" && body.assigned_volunteer_id !== undefined) {
    throw createRequestError("A volunteer cannot be assigned to a rejected request");
  }

  return {
    status: body.status,
    remarks: body.remarks?.trim() || "",
    assigned_volunteer_id: body.assigned_volunteer_id?.trim() || null,
  };
}

export async function listWorkflowRequests(req, res, next) {
  try {
    const filter = req.user.role === "Volunteer"
      ? { assigned_volunteer_id: req.user.id }
      : {};
    const requests = await AssistanceRequest.find(filter)
      .populate("receiver_id", "first_name last_name")
      .populate("assigned_volunteer_id", "first_name last_name")
      .sort({ created_at: -1 });

    res.status(200).json({
      success: true,
      count: requests.length,
      data: requests,
    });
  } catch (error) {
    next(error);
  }
}

export async function listVolunteers(_req, res, next) {
  try {
    const volunteers = await User.find({
      role: "Volunteer",
      account_status: "Active",
    }).select("_id first_name last_name email").sort({ first_name: 1 });
    res.status(200).json({
      success: true,
      data: volunteers,
    });
  } catch (error) {
    next(error);
  }
}

export async function reviewAssistanceRequest(req, res, next) {
  try {
    const fields = validateReviewPayload(req.body);
    if (fields.status === "Approved") {
      const volunteer = await User.findOne({
        _id: fields.assigned_volunteer_id,
        role: "Volunteer",
        account_status: "Active",
      }).select("_id");
      if (!volunteer) {
        throw createRequestError("assigned_volunteer_id must reference an active volunteer");
      }
    }

    const request = await AssistanceRequest.findOneAndUpdate(
      { _id: req.params.id, request_status: "Pending" },
      {
        $set: {
          request_status: fields.status,
          remarks: fields.remarks,
          reviewed_by: req.user.id,
          reviewed_at: new Date(),
          assigned_volunteer_id: fields.assigned_volunteer_id,
        },
      },
      { new: true, runValidators: true },
    )
      .populate("reviewed_by", "first_name last_name")
      .populate("assigned_volunteer_id", "first_name last_name");

    if (!request) {
      const existing = await AssistanceRequest.exists({ _id: req.params.id });
      if (!existing) {
        return res.status(404).json({
          success: false,
          message: "Assistance request not found",
        });
      }
      throw createRequestError("Only pending requests can be reviewed", 409);
    }

    res.status(200).json({
      success: true,
      message: `Assistance request ${fields.status.toLowerCase()} successfully`,
      data: request,
    });
  } catch (error) {
    next(error);
  }
}
