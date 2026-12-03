import Calamity from "../models/calamityModel.js";
import Donation from "../models/donationModel.js";
import AssistanceRequest from "../models/AssistanceRequest.js";

const allowedFields = new Set([
  "calamity_name",
  "calamity_type",
  "description",
  "province",
  "city_municipality",
  "barangay",
  "street",
  "specific_address",
  "start_date",
  "status",
]);

const allowedStatuses = ["Active", "Monitoring", "Resolved"];

function requestError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export function validateCalamity(body, { partial = false } = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw requestError("Request body must be a JSON object");
  }

  const unsupported = Object.keys(body).filter((field) => !allowedFields.has(field));
  if (unsupported.length) {
    throw requestError(`Unsupported calamity field: ${unsupported.join(", ")}`);
  }

  if (!partial) {
    for (const field of ["calamity_name", "calamity_type"]) {
      if (typeof body[field] !== "string" || !body[field].trim()) {
        throw requestError(`${field.replace("_", " ")} is required`);
      }
    }
  }

  if (Object.hasOwn(body, "status") && !allowedStatuses.includes(body.status)) {
    throw requestError("Status must be Active, Monitoring, or Resolved");
  }

  const fields = { ...body };
  for (const field of ["calamity_name", "calamity_type", "description", "province",
    "city_municipality", "barangay", "street", "specific_address"]) {
    if (Object.hasOwn(fields, field)) {
      if (typeof fields[field] !== "string") {
        throw requestError(`${field.replace("_", " ")} must be a string`);
      }
      fields[field] = fields[field].trim();
    }
  }

  if (Object.hasOwn(fields, "start_date") && fields.start_date !== null) {
    if (typeof fields.start_date !== "string" || Number.isNaN(Date.parse(fields.start_date))) {
      throw requestError("start_date must be a valid date");
    }
  }

  return fields;
}

export async function listCalamities(req, res, next) {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      const search = req.query.search.trim();
      if (search) {
        filter.$or = [
          { calamity_name: { $regex: search, $options: "i" } },
          { calamity_type: { $regex: search, $options: "i" } },
          { province: { $regex: search, $options: "i" } },
          { city_municipality: { $regex: search, $options: "i" } },
        ];
      }
    }

    const calamities = await Calamity.find(filter).sort({ created_at: -1 });
    res.status(200).json({
      success: true,
      message: "Calamities retrieved successfully",
      data: calamities,
    });
  } catch (error) {
    next(error);
  }
}

export async function getCalamity(req, res, next) {
  try {
    const calamity = await Calamity.findById(req.params.id);
    if (!calamity) {
      return res.status(404).json({ success: false, message: "Calamity not found" });
    }
    res.status(200).json({
      success: true,
      message: "Calamity retrieved successfully",
      data: calamity,
    });
  } catch (error) {
    next(error);
  }
}

export async function createCalamity(req, res, next) {
  try {
    const fields = validateCalamity(req.body);
    const calamity = await Calamity.create(fields);
    res.status(201).json({
      success: true,
      message: "Calamity created successfully",
      data: calamity,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateCalamity(req, res, next) {
  try {
    const fields = validateCalamity(req.body, { partial: true });
    if (!Object.keys(fields).length) {
      throw requestError("Provide calamity information to update");
    }

    const calamity = await Calamity.findByIdAndUpdate(
      req.params.id,
      { $set: fields },
      { new: true, runValidators: true },
    );
    if (!calamity) {
      return res.status(404).json({ success: false, message: "Calamity not found" });
    }

    res.status(200).json({
      success: true,
      message: "Calamity updated successfully",
      data: calamity,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteCalamity(req, res, next) {
  try {
    const [donation, request] = await Promise.all([
      Donation.exists({ calamity_id: req.params.id }),
      AssistanceRequest.exists({ calamity_id: req.params.id }),
    ]);
    if (donation || request) {
      throw requestError("Calamity cannot be deleted because records reference it", 409);
    }

    const calamity = await Calamity.findByIdAndDelete(req.params.id);
    if (!calamity) {
      return res.status(404).json({ success: false, message: "Calamity not found" });
    }
    res.status(200).json({ success: true, message: "Calamity deleted successfully" });
  } catch (error) {
    next(error);
  }
}
