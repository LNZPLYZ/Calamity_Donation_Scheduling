
import mongoose from "mongoose";
import generateDocumentId from "../utils/generateDocumentId.js";

const assistanceRequestSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => generateDocumentId("ARQ"),
    },

    receiver_id: {
      type: String,
      required: true,
      ref: "User",
      index: true,
    },

    calamity_id: {
      type: String,
      ref: "Calamity",
      default: null,
      index: true,
    },

    request_reason: {
      type: String,
      required: true,
      trim: true,
    },

    items: [
      {
        item_name: {
          type: String,
          required: true,
          trim: true,
        },
        category: {
          type: String,
          required: true,
          enum: [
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
          ],
        },
        quantity: {
          type: Number,
          required: true,
          min: 0.000001,
        },
        fulfilled_quantity: {
          type: Number,
          default: 0,
          min: 0,
        },
        unit: {
          type: String,
          required: true,
          trim: true,
        },
        remarks: {
          type: String,
          trim: true,
        },
        distribution_revision: {
          type: Number,
          default: 0,
          select: false,
        },
      },
    ],

    request_status: {
      type: String,
      required: true,
      enum: [
        "Pending",
        "Approved",
        "Rejected",
        "Partially Fulfilled",
        "Fulfilled",
        "Cancelled",
      ],
      default: "Pending",
    },

    reviewed_by: {
      type: String,
      ref: "User",
      default: null,
    },

    reviewed_at: {
      type: Date,
      default: null,
    },

    assigned_volunteer_id: {
      type: String,
      ref: "User",
      default: null,
      index: true,
    },

    fulfilled_by: {
      type: String,
      ref: "User",
      default: null,
    },

    fulfilled_at: {
      type: Date,
      default: null,
    },

    fulfillment_remarks: {
      type: String,
      trim: true,
    },

    remarks: {
      type: String,
      trim: true,
    },
  },
  {
    collection: "assistance_requests",
    timestamps: {
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  }
);

const AssistanceRequest = mongoose.model(
  "AssistanceRequest",
  assistanceRequestSchema,
  "assistance_requests"
);

export default AssistanceRequest;
