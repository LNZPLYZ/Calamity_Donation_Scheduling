import mongoose from "mongoose";
import generateDocumentId from "../utils/generateDocumentId.js";

// Store each donated item separately so one donation can contain multiple items.
const donationItemSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => generateDocumentId("DIT"),
    },
    donation_id: {
      type: String,
      required: true,
      ref: "Donation",
      index: true,
    },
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
    unit: {
      type: String,
      trim: true,
    },
    item_condition: {
      type: String,
      trim: true,
    },
  },
  {
    collection: "donation_items",
    timestamps: {
      createdAt: "created_at",
      updatedAt: false,
    },
  },
);

const DonationItem = mongoose.model(
  "DonationItem",
  donationItemSchema,
  "donation_items",
);

export default DonationItem;
