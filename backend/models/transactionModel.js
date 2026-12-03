import mongoose from "mongoose";
import generateDocumentId from "../utils/generateDocumentId.js";

const transactionSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => generateDocumentId("TRX"),
    },
    donation_id: {
      type: String,
      required: true,
      ref: "Donation",
      index: true,
    },
    assistance_request_id: {
      type: String,
      ref: "AssistanceRequest",
      default: null,
      index: true,
    },
    user_id: {
      type: String,
      required: true,
      ref: "User",
      index: true,
    },
    transaction_type: {
      type: String,
      required: true,
      enum: ["Pickup", "Collection", "Receiving", "Distribution"],
    },
    transaction_status: {
      type: String,
      required: true,
      enum: ["Pending", "Scheduled", "In Progress", "Completed", "Cancelled"],
      default: "Pending",
    },
    destination_house_number: { type: String, trim: true },
    destination_street: { type: String, trim: true },
    destination_barangay: { type: String, trim: true },
    destination_city_municipality: { type: String, trim: true },
    destination_province: { type: String, trim: true },
    destination_postal_code: { type: String, trim: true },
    requested_date: { type: Date },
    scheduled_date: { type: Date },
    transaction_date: { type: Date },
    remarks: { type: String, trim: true },
    items: [
      {
        donation_item_id: {
          type: String,
          ref: "DonationItem",
          required: true,
        },
        assistance_item_id: {
          type: String,
          required: true,
        },
        item_name: { type: String, required: true, trim: true },
        category: { type: String, required: true, trim: true },
        quantity: { type: Number, required: true, min: 0.000001 },
        unit: { type: String, required: true, trim: true },
      },
    ],
  },
  {
    collection: "transactions",
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  },
);

const Transaction = mongoose.model("Transaction", transactionSchema, "transactions");

export default Transaction;
