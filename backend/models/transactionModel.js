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
    user_id: {
      type: String,
      required: true,
      ref: "User",
      index: true,
    },
    transaction_type: {
      type: String,
      required: true,
      enum: ["Pickup", "Collection", "Receiving"],
    },
    transaction_status: {
      type: String,
      required: true,
      enum: ["Pending", "Scheduled", "In Progress", "Completed", "Cancelled"],
      default: "Pending",
    },
    requested_date: { type: Date },
    scheduled_date: { type: Date },
    transaction_date: { type: Date },
    remarks: { type: String, trim: true },
    // Receipt lines snapshot actual received quantities independently of the donated item records.
    items: [
      {
        donation_item_id: {
          type: String,
          ref: "DonationItem",
          required: true,
        },
        item_name: { type: String, required: true, trim: true },
        category: { type: String, required: true, trim: true },
        quantity: { type: Number, required: true, min: 0 },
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
