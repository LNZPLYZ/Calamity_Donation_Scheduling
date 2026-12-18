import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import mongoose from "mongoose";
import Calamity from "../models/calamityModel.js";
import Donation from "../models/donationModel.js";
import DonationItem from "../models/donationItemModel.js";
import Transaction from "../models/transactionModel.js";
import User from "../models/userModel.js";
import { connectDB } from "../config/db.js";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

const SEED_NAMESPACE = "davao-demo-v1";
const SEED_YEAR = "2026";
const SEED_PASSWORD_ENV = "DEMO_SEED_PASSWORD";
const CATEGORIES = [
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
  "Other",
];
const COLLECTIONS = {
  users: User,
  calamities: Calamity,
  donations: Donation,
  donation_items: DonationItem,
  transactions: Transaction,
};

function documentId(prefix, key) {
  const hash = createHash("sha256")
    .update(`${SEED_NAMESPACE}:${key}`)
    .digest("hex")
    .slice(0, 32)
    .toUpperCase();
  return `${prefix}${SEED_YEAR}${hash}`;
}

function dateMonthsAgo(monthsAgo, day) {
  const date = new Date();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() - monthsAgo);
  date.setUTCDate(day);
  date.setUTCHours(9, 0, 0, 0);
  return date;
}

function dateDaysFromNow(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(9, 0, 0, 0);
  return date;
}

const userSpecs = [
  {
    key: "admin",
    first_name: "Mara",
    last_name: "Santos",
    email: "demo.admin@calamity.example",
    role: "Administrator",
    account_status: "Active",
  },
  {
    key: "donor-amihan",
    first_name: "Amihan",
    last_name: "Dela Cruz",
    email: "demo.donor.amihan@calamity.example",
    role: "Donor",
    account_status: "Active",
  },
  {
    key: "donor-ramon",
    first_name: "Ramon",
    last_name: "Villanueva",
    email: "demo.donor.ramon@calamity.example",
    role: "Donor",
    account_status: "Active",
  },
  {
    key: "donor-liza",
    first_name: "Liza",
    last_name: "Sarmiento",
    email: "demo.donor.liza@calamity.example",
    role: "Donor",
    account_status: "Active",
  },
  {
    key: "donor-inactive",
    first_name: "Inactive",
    last_name: "Demonstration",
    email: "demo.donor.inactive@calamity.example",
    role: "Donor",
    account_status: "Inactive",
  },
  {
    key: "volunteer-jose",
    first_name: "Jose",
    last_name: "Mendoza",
    email: "demo.volunteer.jose@calamity.example",
    role: "Volunteer",
    account_status: "Active",
  },
  {
    key: "volunteer-ella",
    first_name: "Ella",
    last_name: "Rosales",
    email: "demo.volunteer.ella@calamity.example",
    role: "Volunteer",
    account_status: "Active",
  },
  {
    key: "volunteer-noel",
    first_name: "Noel",
    last_name: "Garcia",
    email: "demo.volunteer.noel@calamity.example",
    role: "Volunteer",
    account_status: "Active",
  },
  {
    key: "receiver-celia",
    first_name: "Celia",
    last_name: "Bautista",
    email: "demo.receiver.celia@calamity.example",
    role: "Receiver",
    account_status: "Active",
  },
  {
    key: "receiver-andres",
    first_name: "Andres",
    last_name: "Lim",
    email: "demo.receiver.andres@calamity.example",
    role: "Receiver",
    account_status: "Active",
  },
];

const calamitySpecs = [
  {
    key: "davao-river-flood",
    calamity_name: "Demo: Davao River Flood Response",
    calamity_type: "Flood",
    description: "Fictional demonstration scenario for Davao City.",
    province: "Davao del Sur",
    city_municipality: "Davao City",
    barangay: "Matina",
    street: "Demo Riverside Road",
    specific_address: "Demonstration site",
    start_date: dateMonthsAgo(1, 8),
    status: "Active",
  },
  {
    key: "davao-coastal-storm",
    calamity_name: "Demo: Coastal Storm Relief",
    calamity_type: "Tropical Storm",
    description: "Fictional demonstration scenario for coastal barangays.",
    province: "Davao del Sur",
    city_municipality: "Davao City",
    barangay: "Bunawan",
    street: "Demo Coastal Road",
    specific_address: "Demonstration site",
    start_date: dateMonthsAgo(5, 12),
    status: "Monitoring",
  },
  {
    key: "davao-landslide",
    calamity_name: "Demo: Upland Landslide Recovery",
    calamity_type: "Landslide",
    description: "Fictional, resolved demonstration scenario.",
    province: "Davao del Sur",
    city_municipality: "Davao City",
    barangay: "Calinan",
    street: "Demo Upland Road",
    specific_address: "Demonstration site",
    start_date: dateMonthsAgo(10, 4),
    status: "Resolved",
  },
];

const donationSpecs = [
  {
    key: "food-pending",
    donor: "donor-amihan",
    calamity: "davao-river-flood",
    status: "Pending",
    monthsAgo: 0,
    barangay: "Matina",
    street: "Maa Road",
    items: [{ name: "Rice packs", category: "Food", quantity: 24, unit: "packs" }],
  },
  {
    key: "water-pending-cancelled-pickup",
    donor: "donor-ramon",
    calamity: "davao-river-flood",
    status: "Pending",
    monthsAgo: 1,
    barangay: "Agdao",
    street: "Leon Garcia Street",
    items: [{ name: "Drinking water", category: "Water", quantity: 36, unit: "bottles" }],
  },
  {
    key: "clothing-scheduled",
    donor: "donor-liza",
    calamity: "davao-river-flood",
    status: "Pickup Requested",
    monthsAgo: 2,
    barangay: "Talomo",
    street: "MacArthur Highway",
    items: [{ name: "Family clothing kits", category: "Clothing", quantity: 8, unit: "kits" }],
  },
  {
    key: "hygiene-in-progress",
    donor: "donor-amihan",
    calamity: "davao-river-flood",
    status: "Pickup Requested",
    monthsAgo: 3,
    barangay: "Buhangin",
    street: "Davao-Bukidnon Road",
    items: [{ name: "Hygiene kits", category: "Hygiene", quantity: 12, unit: "kits" }],
  },
  {
    key: "medical-collected",
    donor: "donor-ramon",
    calamity: "davao-coastal-storm",
    status: "Collected",
    monthsAgo: 4,
    barangay: "Panacan",
    street: "Davao-Agusan Road",
    items: [{ name: "First-aid kits", category: "Medical Supplies", quantity: 10, unit: "kits" }],
  },
  {
    key: "shelter-received",
    donor: "donor-liza",
    calamity: "davao-landslide",
    status: "Received",
    monthsAgo: 5,
    barangay: "Calinan",
    street: "Demo Upland Road",
    items: [
      { name: "Tarpaulins", category: "Shelter Supplies", quantity: 10, unit: "pieces" },
      { name: "Rope bundles", category: "Shelter Supplies", quantity: 6, unit: "bundles" },
    ],
  },
  {
    key: "cleaning-cancelled",
    donor: "donor-amihan",
    calamity: "davao-coastal-storm",
    status: "Cancelled",
    monthsAgo: 6,
    barangay: "Bunawan",
    street: "Demo Coastal Road",
    items: [{ name: "Cleaning kits", category: "Cleaning Supplies", quantity: 9, unit: "kits" }],
  },
  {
    key: "baby-received",
    donor: "donor-ramon",
    calamity: "davao-river-flood",
    status: "Received",
    monthsAgo: 7,
    barangay: "Matina",
    street: "Quimpo Boulevard",
    items: [{ name: "Baby care packs", category: "Baby Supplies", quantity: 15, unit: "packs" }],
  },
  {
    key: "emergency-collected",
    donor: "donor-liza",
    calamity: "davao-coastal-storm",
    status: "Collected",
    monthsAgo: 8,
    barangay: "Sasa",
    street: "R. Castillo Street",
    items: [{ name: "Emergency kits", category: "Emergency Supplies", quantity: 7, unit: "kits" }],
  },
  {
    key: "education-pending",
    donor: "donor-amihan",
    calamity: "davao-coastal-storm",
    status: "Pending",
    monthsAgo: 9,
    barangay: "Toril",
    street: "Davao-Cotabato Road",
    items: [{ name: "School supply sets", category: "Education Supplies", quantity: 18, unit: "sets" }],
  },
  {
    key: "livelihood-pending",
    donor: "donor-ramon",
    calamity: "davao-landslide",
    status: "Pending",
    monthsAgo: 10,
    barangay: "Calinan",
    street: "Demo Upland Road",
    items: [{ name: "Garden tool sets", category: "Livelihood Supplies", quantity: 5, unit: "sets" }],
  },
  {
    key: "other-scheduled",
    donor: "donor-liza",
    calamity: "davao-river-flood",
    status: "Pickup Requested",
    monthsAgo: 11,
    barangay: "Buhangin",
    street: "Davao-Bukidnon Road",
    items: [{ name: "Reusable storage bins", category: "Other", quantity: 11, unit: "pieces" }],
  },
  {
    key: "food-pending-second",
    donor: "donor-amihan",
    calamity: "davao-coastal-storm",
    status: "Pending",
    monthsAgo: 12,
    barangay: "Panacan",
    street: "Davao-Agusan Road",
    items: [{ name: "Canned food boxes", category: "Food", quantity: 20, unit: "boxes" }],
  },
  {
    key: "water-pending-second",
    donor: "donor-ramon",
    calamity: "davao-landslide",
    status: "Pending",
    monthsAgo: 13,
    barangay: "Toril",
    street: "Davao-Cotabato Road",
    items: [{ name: "Water containers", category: "Water", quantity: 8, unit: "containers" }],
  },
];

const pickupSpecs = [
  {
    key: "pickup-cancelled",
    donation: "water-pending-cancelled-pickup",
    volunteer: "volunteer-jose",
    status: "Cancelled",
    monthsAgo: 1,
    scheduledDaysFromNow: -26,
  },
  {
    key: "pickup-scheduled-clothing",
    donation: "clothing-scheduled",
    volunteer: "volunteer-ella",
    status: "Scheduled",
    monthsAgo: 2,
    scheduledDaysFromNow: 4,
  },
  {
    key: "pickup-in-progress-hygiene",
    donation: "hygiene-in-progress",
    volunteer: "volunteer-noel",
    status: "In Progress",
    monthsAgo: 3,
    scheduledDaysFromNow: -2,
  },
  {
    key: "pickup-completed-medical",
    donation: "medical-collected",
    volunteer: "volunteer-jose",
    status: "Completed",
    monthsAgo: 4,
    scheduledDaysFromNow: -100,
  },
  {
    key: "pickup-completed-shelter",
    donation: "shelter-received",
    volunteer: "volunteer-ella",
    status: "Completed",
    monthsAgo: 5,
    scheduledDaysFromNow: -125,
  },
  {
    key: "pickup-completed-baby",
    donation: "baby-received",
    volunteer: "volunteer-noel",
    status: "Completed",
    monthsAgo: 7,
    scheduledDaysFromNow: -185,
  },
  {
    key: "pickup-completed-emergency",
    donation: "emergency-collected",
    volunteer: "volunteer-jose",
    status: "Completed",
    monthsAgo: 8,
    scheduledDaysFromNow: -215,
  },
  {
    key: "pickup-pending-education",
    donation: "education-pending",
    volunteer: "volunteer-ella",
    status: "Pending",
    monthsAgo: 9,
    scheduledDaysFromNow: null,
  },
  {
    key: "pickup-scheduled-other",
    donation: "other-scheduled",
    volunteer: "volunteer-noel",
    status: "Scheduled",
    monthsAgo: 11,
    scheduledDaysFromNow: 7,
  },
];

const receiptSpecs = [
  {
    key: "receipt-shelter",
    donation: "shelter-received",
    receiver: "receiver-celia",
    monthsAgo: 5,
    receivedQuantities: [8, 6],
  },
  {
    key: "receipt-baby",
    donation: "baby-received",
    receiver: "receiver-andres",
    monthsAgo: 7,
    receivedQuantities: [15],
  },
];

function buildUserDocuments(passwordHash) {
  return userSpecs.map((user) => ({
    _id: documentId("USR", user.key),
    first_name: user.first_name,
    middle_name: "Demo",
    last_name: user.last_name,
    email: user.email,
    password_hash: passwordHash,
    role: user.role,
    account_status: user.account_status,
    contact_number: "09XX-XXX-XXXX",
    barangay: "Matina",
    city_municipality: "Davao City",
    province: "Davao del Sur",
    postal_code: "8000",
  }));
}

function buildCalamityDocuments() {
  return calamitySpecs.map((calamity) => ({
    _id: documentId("CAL", calamity.key),
    ...calamity,
  }));
}

function buildDonationDocuments() {
  return donationSpecs.map((donation, index) => ({
    _id: documentId("DON", donation.key),
    donor_id: documentId("USR", donation.donor),
    calamity_id: documentId(
      "CAL",
      calamitySpecs.find((calamity) => calamity.key === donation.calamity).key,
    ),
    pickup_house_number: String(10 + index),
    pickup_street: donation.street,
    pickup_barangay: donation.barangay,
    pickup_city_municipality: "Davao City",
    pickup_province: "Davao del Sur",
    pickup_postal_code: "8000",
    donation_date: dateMonthsAgo(donation.monthsAgo, 5 + index),
    donation_status: donation.status,
    remarks: `${SEED_NAMESPACE}: demonstration record`,
  }));
}

function buildDonationItemDocuments() {
  return donationSpecs.flatMap((donation) =>
    donation.items.map((item, index) => ({
      _id: documentId("DIT", `${donation.key}-item-${index + 1}`),
      donation_id: documentId("DON", donation.key),
      item_name: item.name,
      category: item.category,
      quantity: item.quantity,
      unit: item.unit,
      item_condition: "Good",
    })),
  );
}

function buildTransactionDocuments() {
  const pickups = pickupSpecs.map((pickup) => {
    const scheduledDate = pickup.scheduledDaysFromNow === null
      ? undefined
      : dateDaysFromNow(pickup.scheduledDaysFromNow);
    const transactionDate = pickup.status === "Completed"
      ? dateMonthsAgo(pickup.monthsAgo, 8)
      : undefined;
    return {
      _id: documentId("TRX", pickup.key),
      donation_id: documentId("DON", pickup.donation),
      user_id: documentId("USR", pickup.volunteer),
      transaction_type: "Pickup",
      transaction_status: pickup.status,
      requested_date: dateMonthsAgo(pickup.monthsAgo, 6),
      ...(scheduledDate ? { scheduled_date: scheduledDate } : {}),
      ...(transactionDate ? { transaction_date: transactionDate } : {}),
      remarks: `${SEED_NAMESPACE}: demonstration pickup`,
    };
  });

  const receipts = receiptSpecs.map((receipt) => {
    const donation = donationSpecs.find((item) => item.key === receipt.donation);
    return {
      _id: documentId("TRX", receipt.key),
      donation_id: documentId("DON", receipt.donation),
      user_id: documentId("USR", receipt.receiver),
      transaction_type: "Receiving",
      transaction_status: "Completed",
      transaction_date: dateMonthsAgo(receipt.monthsAgo, 12),
      remarks: `${SEED_NAMESPACE}: verified demonstration receipt`,
      items: donation.items.map((item, index) => ({
        donation_item_id: documentId("DIT", `${receipt.donation}-item-${index + 1}`),
        item_name: item.name,
        category: item.category,
        quantity: receipt.receivedQuantities[index],
        unit: item.unit,
      })),
    };
  });

  return [...pickups, ...receipts];
}

function sameFields(document, expected, fields) {
  return fields.every((field) => String(document[field]) === String(expected[field]));
}

async function ensureSeedRecord(Model, document, fieldsToMatch, session) {
  const existing = await Model.findById(document._id).session(session);
  if (existing) {
    if (!sameFields(existing, document, fieldsToMatch)) {
      throw new Error(
        `Refusing to reuse conflicting ${Model.collection.collectionName} record ${document._id}.`,
      );
    }
    return false;
  }

  if (Model === User) {
    const emailOwner = await User.findOne({ email: document.email })
      .select("_id")
      .session(session);
    if (emailOwner) {
      throw new Error(
        `A different account already uses a demonstration email; refusing to attach seed records.`,
      );
    }
  }

  await Model.create([document], { session });
  return true;
}

async function countCollections() {
  return Object.fromEntries(
    await Promise.all(
      Object.entries(COLLECTIONS).map(async ([name, Model]) => [
        name,
        await Model.countDocuments({}),
      ]),
    ),
  );
}

async function verifyReferences(documentsByCollection) {
  const errors = [];
  const seededUsers = new Map(
    (await User.find({ _id: { $in: documentsByCollection.users.map((user) => user._id) } }))
      .map((user) => [user._id, user]),
  );
  const seededCalamities = new Set(
    (await Calamity.find({
      _id: { $in: documentsByCollection.calamities.map((calamity) => calamity._id) },
    }).distinct("_id")),
  );
  const seededDonations = new Map(
    (await Donation.find({
      _id: { $in: documentsByCollection.donations.map((donation) => donation._id) },
    })).map((donation) => [donation._id, donation]),
  );
  const seededItems = new Map(
    (await DonationItem.find({
      _id: { $in: documentsByCollection.donation_items.map((item) => item._id) },
    })).map((item) => [item._id, item]),
  );
  const seededTransactions = await Transaction.find({
    _id: { $in: documentsByCollection.transactions.map((transaction) => transaction._id) },
  });

  for (const donation of seededDonations.values()) {
    if (!seededUsers.has(donation.donor_id) || seededUsers.get(donation.donor_id).role !== "Donor") {
      errors.push("A seeded donation does not reference a seeded donor.");
    }
    if (donation.calamity_id && !seededCalamities.has(donation.calamity_id)) {
      errors.push("A seeded donation does not reference a seeded calamity.");
    }
  }

  for (const item of seededItems.values()) {
    if (!seededDonations.has(item.donation_id)) {
      errors.push("A seeded donation item does not reference a seeded donation.");
    }
  }

  for (const transaction of seededTransactions) {
    const donation = seededDonations.get(transaction.donation_id);
    const user = seededUsers.get(transaction.user_id);
    const expectedRole = transaction.transaction_type === "Pickup" ? "Volunteer" : "Receiver";
    if (!donation || !user || user.role !== expectedRole) {
      errors.push("A seeded transaction has an invalid donation or user reference.");
      continue;
    }
    for (const receiptItem of transaction.items) {
      const item = seededItems.get(receiptItem.donation_item_id);
      if (!item || item.donation_id !== transaction.donation_id) {
        errors.push("A receipt line does not reference an item from its transaction's donation.");
      }
    }
  }

  if (errors.length) {
    throw new Error(`Reference verification failed (${errors.length} invalid relationship(s)).`);
  }
}

function safeErrorMessage(error) {
  return String(error?.message || error).replace(
    /mongodb(?:\+srv)?:\/\/\S+/gi,
    "mongodb://[redacted]",
  );
}

async function main() {
  if (process.env.DEMO_SEED_TARGET !== "deployed") {
    throw new Error('Set DEMO_SEED_TARGET=deployed only in the deployed backend environment.');
  }
  if (!process.env.DEMO_SEED_CONFIRM_DATABASE?.trim()) {
    throw new Error("Set DEMO_SEED_CONFIRM_DATABASE to the exact deployed database name.");
  }

  const dryRun = process.argv.includes("--dry-run");
  let passwordHash;
  if (!dryRun) {
    const password = process.env[SEED_PASSWORD_ENV];
    if (
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      throw new Error(`${SEED_PASSWORD_ENV} must be 8 or more characters and no more than 72 bytes.`);
    }
    passwordHash = await bcrypt.hash(password, 12);
  }

  await connectDB();

  const host = mongoose.connection.host?.toLowerCase();
  if (/^(localhost|127(?:\.\d{1,3}){3}|::1)(:\d+)?$/.test(host || "")) {
    throw new Error("Refusing to seed a local MongoDB host.");
  }
  if (mongoose.connection.name !== process.env.DEMO_SEED_CONFIRM_DATABASE.trim()) {
    throw new Error(
      `Connected database "${mongoose.connection.name}" does not match DEMO_SEED_CONFIRM_DATABASE; no records were written.`,
    );
  }

  const database = mongoose.connection.name;
  const before = await countCollections();
  const userDocuments = buildUserDocuments(passwordHash || "");
  const documentsByCollection = {
    users: userDocuments,
    calamities: buildCalamityDocuments(),
    donations: buildDonationDocuments(),
    donation_items: buildDonationItemDocuments(),
    transactions: buildTransactionDocuments(),
  };
  const insertCounts = Object.fromEntries(
    Object.keys(COLLECTIONS).map((collection) => [collection, 0]),
  );
  const insertedUsersByRole = Object.fromEntries(
    ["Administrator", "Donor", "Volunteer", "Receiver"].map((role) => [role, 0]),
  );

  console.log(`Connected database: ${database}`);
  console.log("Connection string: [redacted]");
  console.log("Existing collection document counts:", JSON.stringify(before));

  if (dryRun) {
    console.log("Dry run only; no documents were written.");
    console.log(
      "Planned records:",
      JSON.stringify(
        Object.fromEntries(
          Object.entries(documentsByCollection).map(([name, documents]) => [
            name,
            documents.length,
          ]),
        ),
      ),
    );
    return;
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      for (const [collection, documents] of Object.entries(documentsByCollection)) {
        const Model = COLLECTIONS[collection];
        for (const document of documents) {
          const fieldsToMatch = collection === "users"
            ? ["email", "role", "middle_name"]
            : collection === "calamities"
              ? ["calamity_name", "calamity_type", "status"]
              : collection === "donations"
                ? ["donor_id", "donation_status", "remarks"]
                : collection === "donation_items"
                  ? ["donation_id", "item_name", "category", "quantity"]
                  : ["donation_id", "user_id", "transaction_type", "transaction_status", "remarks"];
          const inserted = await ensureSeedRecord(
            Model,
            document,
            fieldsToMatch,
            session,
          );
          if (inserted) {
            insertCounts[collection] += 1;
            if (collection === "users") {
              const role = userSpecs.find((user) => user.email === document.email).role;
              insertedUsersByRole[role] += 1;
            }
          }
        }
      }
    });
  } finally {
    await session.endSession();
  }

  await verifyReferences(documentsByCollection);
  const after = await countCollections();
  const persistedUserCountsByRole = {};
  for (const role of ["Administrator", "Donor", "Volunteer", "Receiver"]) {
    persistedUserCountsByRole[role] = await User.countDocuments({
      _id: { $in: userDocuments.map((user) => user._id) },
      role,
    });
  }

  console.log("Persisted counts before:", JSON.stringify(before));
  console.log("Actual records inserted:", JSON.stringify(insertCounts));
  console.log("Users inserted per role:", JSON.stringify(insertedUsersByRole));
  console.log("Seed users present per role:", JSON.stringify(persistedUserCountsByRole));
  console.log("Persisted counts after:", JSON.stringify(after));
  console.log("Document reference verification: passed");
}

main()
  .catch((error) => {
    console.error(`Demo seed failed: ${safeErrorMessage(error)}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
