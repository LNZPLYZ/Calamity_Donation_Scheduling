import { createHash, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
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

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const BACKEND_ROOT = resolve(dirname(SCRIPT_PATH), "..");
dotenv.config({ path: resolve(BACKEND_ROOT, ".env") });

export const SEED_NAMESPACE = "davao-relief-v1";
const SEED_ID_YEAR = "2026";
const DEFAULT_CREDENTIALS_PATH = resolve(
  BACKEND_ROOT,
  ".seed-private",
  "davao-credentials.json",
);

const COLLECTIONS = {
  users: User,
  calamities: Calamity,
  donations: Donation,
  donation_items: DonationItem,
  transactions: Transaction,
};

const addresses = [
  { house: "18", street: "Quimpo Boulevard", barangay: "Matina Crossing" },
  { house: "42", street: "Matina Aplaya Road", barangay: "Matina Aplaya" },
  { house: "27", street: "Matina Pangi Road", barangay: "Matina Pangi" },
  { house: "63", street: "MacArthur Highway", barangay: "Talomo Proper" },
  { house: "15", street: "Buhangin Road", barangay: "Buhangin Proper" },
  { house: "31", street: "Leon Garcia Street", barangay: "Agdao Proper" },
  { house: "9", street: "San Pedro Street", barangay: "Barangay 2-A" },
  { house: "54", street: "Davao-Cotabato Road", barangay: "Toril Proper" },
  { house: "22", street: "Calinan-Baguio Road", barangay: "Calinan Proper" },
  { house: "38", street: "Maa Road", barangay: "Ma-a" },
  { house: "11", street: "Bangkal Road", barangay: "Bangkal" },
  { house: "76", street: "Davao-Bukidnon Road", barangay: "Mintal" },
  { house: "28", street: "R. Castillo Street", barangay: "Sasa" },
  { house: "105", street: "Davao-Agusan Road", barangay: "Panacan" },
  { house: "19", street: "Catalunan Grande Road", barangay: "Catalunan Grande" },
];

const people = [
  {
    key: "administrator-01", role: "Administrator", first_name: "Mara",
    middle_name: "Isabel", last_name: "Santos", gender: "Female", age: 39, address: 6,
  },
  {
    key: "donor-01", role: "Donor", first_name: "Leandro", middle_name: "Matias",
    last_name: "Dela Cruz", gender: "Male", age: 35, address: 0,
  },
  {
    key: "donor-02", role: "Donor", first_name: "Mariel", middle_name: "Anne",
    last_name: "Castillo", gender: "Female", age: 31, address: 1,
  },
  {
    key: "donor-03", role: "Donor", first_name: "Ramon", middle_name: "Luis",
    last_name: "Villanueva", gender: "Male", age: 44, address: 2,
  },
  {
    key: "donor-04", role: "Donor", first_name: "Camille", middle_name: "Joy",
    last_name: "Sarmiento", gender: "Female", age: 29, address: 3,
  },
  {
    key: "donor-05", role: "Donor", first_name: "Paolo", middle_name: "Miguel",
    last_name: "Tan", gender: "Male", age: 39, address: 4,
  },
  {
    key: "donor-06", role: "Donor", first_name: "Janelle", middle_name: "Rose",
    last_name: "Mendoza", gender: "Female", age: 33, address: 5,
  },
  {
    key: "donor-07", role: "Donor", first_name: "Arturo", middle_name: "Simon",
    last_name: "Navarro", gender: "Male", age: 48, address: 6,
  },
  {
    key: "donor-08", role: "Donor", first_name: "Beatriz", middle_name: "Elena",
    last_name: "Garcia", gender: "Female", age: 40, address: 7,
  },
  {
    key: "donor-09", role: "Donor", first_name: "Nico", middle_name: "Rafael",
    last_name: "Lim", gender: "Male", age: 28, address: 8,
  },
  {
    key: "donor-10", role: "Donor", first_name: "Clarissa", middle_name: "Mae",
    last_name: "Bautista", gender: "Female", age: 36, address: 9,
  },
  {
    key: "donor-11", role: "Donor", first_name: "Eduardo", middle_name: "Noel",
    last_name: "Ramos", gender: "Male", age: 50, address: 10,
  },
  {
    key: "donor-12", role: "Donor", first_name: "Trina", middle_name: "Mae",
    last_name: "Villar", gender: "Female", age: 27, address: 11,
  },
  {
    key: "receiver-01", role: "Receiver", first_name: "Celia", middle_name: "May",
    last_name: "Cabase", gender: "Female", age: 41, address: 0,
  },
  {
    key: "receiver-02", role: "Receiver", first_name: "Andres", middle_name: "Manuel",
    last_name: "Cagas", gender: "Male", age: 45, address: 1,
  },
  {
    key: "receiver-03", role: "Receiver", first_name: "Rowena", middle_name: "Pilar",
    last_name: "Dizon", gender: "Female", age: 39, address: 2,
  },
  {
    key: "receiver-04", role: "Receiver", first_name: "Marco", middle_name: "Daniel",
    last_name: "Flores", gender: "Male", age: 33, address: 3,
  },
  {
    key: "receiver-05", role: "Receiver", first_name: "Lourdes", middle_name: "Teresa",
    last_name: "Neri", gender: "Female", age: 54, address: 4,
  },
  {
    key: "receiver-06", role: "Receiver", first_name: "Nathaniel", middle_name: "Cruz",
    last_name: "Rivera", gender: "Male", age: 30, address: 5,
  },
  {
    key: "receiver-07", role: "Receiver", first_name: "Julieta", middle_name: "Alma",
    last_name: "Ocampo", gender: "Female", age: 47, address: 6,
  },
  {
    key: "receiver-08", role: "Receiver", first_name: "Rogelio", middle_name: "Bonifacio",
    last_name: "Ibanez", gender: "Male", age: 52, address: 7,
  },
  {
    key: "receiver-09", role: "Receiver", first_name: "Maureen", middle_name: "Grace",
    last_name: "Arcilla", gender: "Female", age: 34, address: 8,
  },
  {
    key: "receiver-10", role: "Receiver", first_name: "Victor", middle_name: "Hugo",
    last_name: "Pineda", gender: "Male", age: 43, address: 9,
  },
  {
    key: "receiver-11", role: "Receiver", first_name: "Sonia", middle_name: "Luz",
    last_name: "Paloma", gender: "Female", age: 38, address: 10,
  },
  {
    key: "receiver-12", role: "Receiver", first_name: "Pedro", middle_name: "Felipe",
    last_name: "Mercado", gender: "Male", age: 49, address: 11,
  },
  {
    key: "volunteer-01", role: "Volunteer", first_name: "Jose", middle_name: "Miguel",
    last_name: "Mendoza", gender: "Male", age: 32, address: 12,
  },
  {
    key: "volunteer-02", role: "Volunteer", first_name: "Ella", middle_name: "Marie",
    last_name: "Rosales", gender: "Female", age: 28, address: 13,
  },
  {
    key: "volunteer-03", role: "Volunteer", first_name: "Noel", middle_name: "Antonio",
    last_name: "Garcia", gender: "Male", age: 36, address: 14,
  },
  {
    key: "volunteer-04", role: "Volunteer", first_name: "Rafael", middle_name: "Jose",
    last_name: "Dizon", gender: "Male", age: 41, address: 2,
  },
  {
    key: "volunteer-05", role: "Volunteer", first_name: "Luz", middle_name: "Elena",
    last_name: "Cordero", gender: "Female", age: 34, address: 5,
  },
  {
    key: "volunteer-06", role: "Volunteer", first_name: "Benito", middle_name: "Cruz",
    last_name: "Fernandez", gender: "Male", age: 46, address: 9,
  },
].map((person, index) => {
  const address = addresses[person.address];
  const emailName = `${person.first_name}.${person.last_name}.${person.key}`
    .toLowerCase()
    .replace(/[^a-z0-9.-]/g, "");

  return {
    ...person,
    email: `${emailName}@davao-relief.example`,
    contact_number: `+63 917 000 ${String(1001 + index).padStart(4, "0")}`,
    house_number: address.house,
    street: address.street,
    barangay: address.barangay,
    city_municipality: "Davao City",
    province: "Davao del Sur",
    postal_code: "8000",
    created_days_ago: 40 + index * 8,
  };
});

const calamitySpecs = [
  {
    key: "matina-creek-flood",
    calamity_name: "Matina Creek Neighborhood Flood Response",
    calamity_type: "Flood",
    description: "Fictional planning scenario, not an official incident report. Heavy rainfall prompts household support coordination near Matina Creek.",
    province: "Davao del Sur",
    city_municipality: "Davao City",
    barangay: "Matina Aplaya",
    street: "Matina Aplaya Road",
    specific_address: "Low-lying homes near the creek-side access road",
    days_ago: 12,
    status: "Active",
  },
  {
    key: "buhangin-rainfall",
    calamity_name: "Buhangin Heavy Rainfall Household Support",
    calamity_type: "Severe Weather",
    description: "Fictional planning scenario, not an official incident report. Local coordinators are monitoring drainage and household supply needs.",
    province: "Davao del Sur",
    city_municipality: "Davao City",
    barangay: "Buhangin Proper",
    street: "Buhangin Road",
    specific_address: "Residential blocks near the creek crossing",
    days_ago: 48,
    status: "Monitoring",
  },
  {
    key: "toril-flood-recovery",
    calamity_name: "Toril Localized Flood Recovery",
    calamity_type: "Flood",
    description: "Fictional planning scenario, not an official incident report. Household recovery coordination follows seasonal rainfall.",
    province: "Davao del Sur",
    city_municipality: "Davao City",
    barangay: "Toril Proper",
    street: "Davao-Cotabato Road",
    specific_address: "Residential lanes east of the town center",
    days_ago: 116,
    status: "Resolved",
  },
  {
    key: "calinan-landslide-preparedness",
    calamity_name: "Calinan Hillside Access and Relief Coordination",
    calamity_type: "Severe Weather",
    description: "Fictional planning scenario, not an official incident report. Relief coordination addresses hillside access after prolonged rainfall.",
    province: "Davao del Sur",
    city_municipality: "Davao City",
    barangay: "Calinan Proper",
    street: "Calinan-Baguio Road",
    specific_address: "Upland residential access route",
    days_ago: 8,
    status: "Active",
  },
];

const categories = [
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

const itemsByCategory = {
  Food: [
    ["Rice", "kilograms"],
    ["Canned sardines", "cans"],
    ["Instant noodles", "packs"],
    ["Assorted biscuits", "boxes"],
  ],
  Water: [
    ["Bottled drinking water", "bottles"],
    ["Refillable water containers", "containers"],
  ],
  Clothing: [
    ["Family clothing bundle", "bundles"],
    ["Children's clothing set", "sets"],
  ],
  Hygiene: [
    ["Household hygiene kit", "kits"],
    ["Bath soap and toothpaste set", "sets"],
  ],
  "Medical Supplies": [
    ["First-aid supply pack", "packs"],
    ["Basic wound-care kit", "kits"],
  ],
  "Shelter Supplies": [
    ["Weather-resistant tarpaulin", "pieces"],
    ["Rope bundle", "bundles"],
  ],
  "Cleaning Supplies": [
    ["Household cleaning set", "sets"],
    ["Disinfectant and mop pack", "packs"],
  ],
  "Baby Supplies": [
    ["Infant care pack", "packs"],
    ["Baby hygiene kit", "kits"],
  ],
  "Emergency Supplies": [
    ["Family emergency kit", "kits"],
    ["Rechargeable lantern", "pieces"],
  ],
  "Education Supplies": [
    ["School supply set", "sets"],
    ["Notebooks and pencils pack", "packs"],
  ],
  "Livelihood Supplies": [
    ["Home garden tool set", "sets"],
    ["Seedling tray", "pieces"],
  ],
  Other: [
    ["Reusable food storage container", "pieces"],
    ["Woven storage basket", "pieces"],
  ],
};

const donationStatuses = [
  ...Array(9).fill("Pending"),
  ...Array(8).fill("Pickup Requested"),
  ...Array(5).fill("Collected"),
  ...Array(11).fill("Received"),
  ...Array(3).fill("Cancelled"),
];

function documentId(prefix, key, namespace = SEED_NAMESPACE) {
  const hash = createHash("sha256")
    .update(`${namespace}:${key}`)
    .digest("hex")
    .slice(0, 32)
    .toUpperCase();
  return `${prefix}${SEED_ID_YEAR}${hash}`;
}

function dateDaysFromNow(days, hour = 9) {
  const date = new Date();
  date.setUTCHours(hour, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

function dateDaysAgo(days, hour = 9) {
  return dateDaysFromNow(-days, hour);
}

function timestampFields(createdAt) {
  return { created_at: createdAt, updated_at: createdAt };
}

function buildUserDocuments(passwordHashes = new Map()) {
  return people.map((person, index) => {
    const birthDate = dateDaysAgo(person.age * 365 + (index % 240), 12);
    const createdAt = dateDaysAgo(person.created_days_ago);
    return {
      _id: documentId("USR", person.key),
      first_name: person.first_name,
      middle_name: person.middle_name,
      last_name: person.last_name,
      birth_date: birthDate,
      gender: person.gender,
      email: person.email,
      password_hash: passwordHashes.get(person.email) || "planned-password-hash",
      contact_number: person.contact_number,
      house_number: person.house_number,
      street: person.street,
      barangay: person.barangay,
      city_municipality: person.city_municipality,
      province: person.province,
      postal_code: person.postal_code,
      role: person.role,
      account_status: "Active",
      ...timestampFields(createdAt),
    };
  });
}

function buildCalamityDocuments() {
  return calamitySpecs.map((calamity) => {
    const { key, days_ago: daysAgo, ...fields } = calamity;
    const createdAt = dateDaysAgo(daysAgo + 2);
    return {
      _id: documentId("CAL", key),
      ...fields,
      start_date: dateDaysAgo(daysAgo),
      ...timestampFields(createdAt),
    };
  });
}

function buildDonationDocuments() {
  const donors = people.filter((person) => person.role === "Donor");
  return donationStatuses.map((status, index) => {
    const key = `donation-${String(index + 1).padStart(2, "0")}`;
    const donor = donors[index % donors.length];
    const address = addresses[donor.address];
    const calamity = index === 35 ? null : calamitySpecs[index % calamitySpecs.length];
    const donationDate = dateDaysAgo(5 + (index * 13) % 170);
    const createdAt = new Date(donationDate.getTime() + 3 * 60 * 60 * 1000);
    return {
      key,
      _id: documentId("DON", key),
      donor_id: documentId("USR", donor.key),
      calamity_id: calamity ? documentId("CAL", calamity.key) : null,
      pickup_house_number: address.house,
      pickup_street: address.street,
      pickup_barangay: address.barangay,
      pickup_city_municipality: "Davao City",
      pickup_province: "Davao del Sur",
      pickup_postal_code: "8000",
      donation_date: donationDate,
      donation_status: status,
      remarks: status === "Cancelled"
        ? "The donor withdrew the offer before a collection was arranged."
        : status === "Pending"
          ? "Items are packed and ready for pickup coordination."
          : "Please coordinate arrival with the donor before collection.",
      ...timestampFields(createdAt),
    };
  });
}

function buildDonationItemDocuments(donations) {
  return donations.flatMap((donation, donationIndex) => {
    const itemCount = donationIndex % 6 === 0 ? 3 : donationIndex % 2 === 0 ? 2 : 1;
    return Array.from({ length: itemCount }, (_, itemIndex) => {
      const category = categories[(donationIndex + itemIndex * 5) % categories.length];
      const choices = itemsByCategory[category];
      const [itemName, unit] = choices[(donationIndex + itemIndex) % choices.length];
      return {
        _id: documentId("DIT", `${donation.key}-item-${itemIndex + 1}`),
        donation_id: donation._id,
        item_name: itemName,
        category,
        quantity: 8 + ((donationIndex * 7 + itemIndex * 11) % 48),
        unit,
        item_condition: ["New", "Good", "Fair"][(donationIndex + itemIndex) % 3],
        created_at: new Date(donation.donation_date.getTime() + 4 * 60 * 60 * 1000),
      };
    });
  });
}

function buildTransactionDocuments(donations, donationItems) {
  const volunteers = people.filter((person) => person.role === "Volunteer");
  const receivers = people.filter((person) => person.role === "Receiver");
  const itemsByDonation = new Map();
  for (const item of donationItems) {
    const list = itemsByDonation.get(item.donation_id) || [];
    list.push(item);
    itemsByDonation.set(item.donation_id, list);
  }

  const transactions = [];
  donations.forEach((donation, index) => {
    const status = donation.donation_status;
    const volunteer = volunteers[index % volunteers.length];
    let pickupStatus = null;
    if (status === "Pickup Requested") {
      pickupStatus = index % 2 === 0 ? "In Progress" : "Scheduled";
    } else if (status === "Collected" || status === "Received") {
      pickupStatus = "Completed";
    } else if (donation.key === "donation-01") {
      pickupStatus = "Cancelled";
    }

    if (pickupStatus) {
      const scheduledDate = pickupStatus === "Scheduled"
        ? dateDaysFromNow(2 + index % 8)
        : pickupStatus === "Cancelled"
          ? dateDaysAgo(4)
          : pickupStatus === "In Progress"
            ? dateDaysAgo(1)
            : new Date(donation.donation_date.getTime() + 24 * 60 * 60 * 1000);
      const transactionDate = ["Completed", "Cancelled"].includes(pickupStatus)
        ? (pickupStatus === "Completed"
          ? new Date(scheduledDate.getTime() + 3 * 60 * 60 * 1000)
          : dateDaysAgo(3))
        : undefined;
      const createdAt = pickupStatus === "Scheduled"
        ? new Date(donation.donation_date.getTime() + 5 * 60 * 60 * 1000)
        : transactionDate || scheduledDate;
      transactions.push({
        _id: documentId("TRX", `pickup-${donation.key}`),
        donation_id: donation._id,
        user_id: documentId("USR", volunteer.key),
        transaction_type: "Pickup",
        transaction_status: pickupStatus,
        requested_date: new Date(donation.donation_date.getTime() + 60 * 60 * 1000),
        scheduled_date: scheduledDate,
        ...(transactionDate ? { transaction_date: transactionDate } : {}),
        remarks: pickupStatus === "Cancelled"
          ? "The donor requested a new collection date after cancelling the original schedule."
          : pickupStatus === "In Progress"
            ? "Volunteer has arrived and is checking the packed items."
            : pickupStatus === "Completed"
              ? "Items were collected and transferred to the receiving team."
              : "Collection time confirmed with the donor.",
        ...timestampFields(createdAt),
      });
    }

    if (status === "Received") {
      const receiver = receivers[index % receivers.length];
      const receivedAt = new Date(donation.donation_date.getTime() + 48 * 60 * 60 * 1000);
      const items = (itemsByDonation.get(donation._id) || []).map((item, itemIndex) => ({
        donation_item_id: item._id,
        item_name: item.item_name,
        category: item.category,
        quantity: Math.max(
          0,
          item.quantity - ((index + itemIndex) % 4 === 0 ? 1 : 0),
        ),
        unit: item.unit,
      }));
      transactions.push({
        _id: documentId("TRX", `receipt-${donation.key}`),
        donation_id: donation._id,
        user_id: documentId("USR", receiver.key),
        transaction_type: "Receiving",
        transaction_status: "Completed",
        transaction_date: receivedAt,
        remarks: "Delivered quantities were checked against the itemized packing record.",
        items,
        ...timestampFields(receivedAt),
      });
    }
  });

  return transactions;
}

export function buildSeedData(passwordHashes = new Map()) {
  const calamities = buildCalamityDocuments();
  const donations = buildDonationDocuments();
  const donationItems = buildDonationItemDocuments(donations);
  const transactions = buildTransactionDocuments(donations, donationItems);
  return {
    users: buildUserDocuments(passwordHashes),
    calamities,
    donations,
    donation_items: donationItems,
    transactions,
  };
}

export function validateSeedData(data) {
  const userById = new Map(data.users.map((user) => [user._id, user]));
  const calamityIds = new Set(data.calamities.map((calamity) => calamity._id));
  const donationById = new Map(data.donations.map((donation) => [donation._id, donation]));
  const donationItems = new Map();

  for (const [collection, records] of Object.entries(data)) {
    const ids = records.map((record) => record._id);
    if (new Set(ids).size !== ids.length) {
      throw new Error(`Seed data contains duplicate IDs in ${collection}.`);
    }
    if (records.some((record) => !record._id)) {
      throw new Error(`Seed data contains a missing ID in ${collection}.`);
    }
  }

  const roleCounts = Object.fromEntries(
    ["Administrator", "Donor", "Receiver", "Volunteer"].map((role) => [
      role,
      data.users.filter((user) => user.role === role).length,
    ]),
  );
  if (
    roleCounts.Administrator !== 1 ||
    roleCounts.Donor !== 12 ||
    roleCounts.Receiver !== 12 ||
    roleCounts.Volunteer !== 6 ||
    data.users.some((user) => user.account_status !== "Active")
  ) {
    throw new Error("Seed account counts or account statuses do not match the plan.");
  }

  for (const donation of data.donations) {
    const donor = userById.get(donation.donor_id);
    if (!donor || donor.role !== "Donor") {
      throw new Error(`Donation ${donation._id} does not reference a donor.`);
    }
    if (donation.calamity_id && !calamityIds.has(donation.calamity_id)) {
      throw new Error(`Donation ${donation._id} references a missing calamity.`);
    }
  }

  for (const item of data.donation_items) {
    if (!donationById.has(item.donation_id)) {
      throw new Error(`Donation item ${item._id} references a missing donation.`);
    }
    const list = donationItems.get(item.donation_id) || [];
    list.push(item);
    donationItems.set(item.donation_id, list);
  }

  const pickupByDonation = new Map();
  const receiptByDonation = new Map();
  for (const transaction of data.transactions) {
    const donation = donationById.get(transaction.donation_id);
    const user = userById.get(transaction.user_id);
    if (!donation || !user) {
      throw new Error(`Transaction ${transaction._id} has a missing relationship.`);
    }
    if (transaction.transaction_type === "Pickup") {
      if (user.role !== "Volunteer") {
        throw new Error(`Pickup ${transaction._id} is not assigned to a volunteer.`);
      }
      pickupByDonation.set(donation._id, transaction);
      const validStatusByDonation = {
        Scheduled: "Pickup Requested",
        "In Progress": "Pickup Requested",
        Completed: ["Collected", "Received"],
        Cancelled: "Pending",
      };
      const expected = validStatusByDonation[transaction.transaction_status];
      if (
        !expected ||
        !(Array.isArray(expected) ? expected.includes(donation.donation_status) : expected === donation.donation_status)
      ) {
        throw new Error(`Pickup ${transaction._id} conflicts with its donation status.`);
      }
    } else if (transaction.transaction_type === "Receiving") {
      if (
        user.role !== "Receiver" ||
        transaction.transaction_status !== "Completed" ||
        donation.donation_status !== "Received"
      ) {
        throw new Error(`Receipt ${transaction._id} conflicts with its donation or receiver.`);
      }
      receiptByDonation.set(donation._id, transaction);
      const declaredItems = new Map(
        (donationItems.get(donation._id) || []).map((item) => [item._id, item]),
      );
      for (const line of transaction.items) {
        const item = declaredItems.get(line.donation_item_id);
        if (
          !item ||
          item.item_name !== line.item_name ||
          item.category !== line.category ||
          item.unit !== line.unit ||
          line.quantity < 0 ||
          line.quantity > item.quantity
        ) {
          throw new Error(`Receipt line in ${transaction._id} does not match a donated item.`);
        }
      }
      if (transaction.items.length !== declaredItems.size) {
        throw new Error(`Receipt ${transaction._id} must account for each donated item.`);
      }
    } else {
      throw new Error(`Unsupported seeded transaction type: ${transaction.transaction_type}.`);
    }
  }

  for (const donation of data.donations) {
    const pickup = pickupByDonation.get(donation._id);
    const receipt = receiptByDonation.get(donation._id);
    if (["Pickup Requested", "Collected", "Received"].includes(donation.donation_status) && !pickup) {
      throw new Error(`Donation ${donation._id} is missing its pickup history.`);
    }
    if (donation.donation_status === "Received" && !receipt) {
      throw new Error(`Received donation ${donation._id} is missing its receipt.`);
    }
    if (donation.donation_status !== "Received" && receipt) {
      throw new Error(`Donation ${donation._id} has an unexpected receipt.`);
    }
  }

  if (data.donations.length !== 36 || data.calamities.length !== 4) {
    throw new Error("Seed dataset size does not match the plan.");
  }

  const forbiddenLabel = /\b(demo|sample|dummy data|test user|test donation)\b/i;
  for (const record of [...data.users, ...data.calamities, ...data.donations]) {
    const userFacingValues = Object.entries(record)
      .filter(([field]) => !["_id", "email", "password_hash", "created_at", "updated_at"].includes(field))
      .map(([, value]) => String(value ?? ""));
    if (userFacingValues.some((value) => forbiddenLabel.test(value))) {
      throw new Error("Seed data contains a disallowed placeholder label.");
    }
  }

  return {
    users: roleCounts,
    calamities: data.calamities.length,
    donations: data.donations.length,
    donation_items: data.donation_items.length,
    transactions: data.transactions.length,
    donation_statuses: Object.fromEntries(
      [...new Set(donationStatuses)].map((status) => [
        status,
        data.donations.filter((donation) => donation.donation_status === status).length,
      ]),
    ),
    transaction_statuses: Object.fromEntries(
      [...new Set(data.transactions.map((transaction) => transaction.transaction_status))].map((status) => [
        status,
        data.transactions.filter((transaction) => transaction.transaction_status === status).length,
      ]),
    ),
  };
}

function legacySeedIds() {
  const legacyUsers = [
    "admin", "donor-amihan", "donor-ramon", "donor-liza", "donor-inactive",
    "volunteer-jose", "volunteer-ella", "volunteer-noel", "receiver-celia", "receiver-andres",
  ];
  const legacyCalamities = [
    "davao-river-flood", "davao-coastal-storm", "davao-landslide",
  ];
  const legacyDonations = [
    "food-pending", "water-pending-cancelled-pickup", "clothing-scheduled",
    "hygiene-in-progress", "medical-collected", "shelter-received",
    "cleaning-cancelled", "baby-received", "emergency-collected",
    "education-pending", "livelihood-pending", "other-scheduled",
    "food-pending-second", "water-pending-second",
  ];
  const legacyTransactions = [
    "pickup-cancelled", "pickup-scheduled-clothing", "pickup-in-progress-hygiene",
    "pickup-completed-medical", "pickup-completed-shelter", "pickup-completed-baby",
    "pickup-completed-emergency", "pickup-pending-education", "pickup-scheduled-other",
    "receipt-shelter", "receipt-baby",
  ];
  return {
    users: legacyUsers.map((key) => documentId("USR", key, "davao-demo-v1")),
    calamities: legacyCalamities.map((key) => documentId("CAL", key, "davao-demo-v1")),
    donations: legacyDonations.map((key) => documentId("DON", key, "davao-demo-v1")),
    transactions: legacyTransactions.map((key) => documentId("TRX", key, "davao-demo-v1")),
  };
}

async function findLegacySeedCounts() {
  const legacy = legacySeedIds();
  const [users, calamities, donations, items, transactions] = await Promise.all([
    User.countDocuments({ _id: { $in: legacy.users } }),
    Calamity.countDocuments({ _id: { $in: legacy.calamities } }),
    Donation.countDocuments({ _id: { $in: legacy.donations } }),
    DonationItem.countDocuments({ donation_id: { $in: legacy.donations } }),
    Transaction.countDocuments({ _id: { $in: legacy.transactions } }),
  ]);
  return { users, calamities, donations, donation_items: items, transactions };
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

async function readOrCreateCredentials() {
  const credentialsPath = resolve(
    process.env.SEED_CREDENTIALS_PATH || DEFAULT_CREDENTIALS_PATH,
  );
  await mkdir(dirname(credentialsPath), { recursive: true });

  if (existsSync(credentialsPath)) {
    const stored = JSON.parse(await readFile(credentialsPath, "utf8"));
    if (stored.namespace !== SEED_NAMESPACE || !Array.isArray(stored.accounts)) {
      throw new Error("Private credential file does not match this seed dataset.");
    }
    const accountsByEmail = new Map(stored.accounts.map((account) => [account.email, account]));
    const passwords = new Set();
    for (const person of people) {
      const account = accountsByEmail.get(person.email);
      if (
        !account ||
        account.role !== person.role ||
        typeof account.password !== "string" ||
        account.password.length < 8 ||
        Buffer.byteLength(account.password, "utf8") > 72 ||
        passwords.has(account.password)
      ) {
        throw new Error("Private credential file is missing, invalid, or contains duplicate passwords.");
      }
      passwords.add(account.password);
    }
    return { accounts: stored.accounts, path: credentialsPath };
  }

  const seedUserIds = people.map((person) => documentId("USR", person.key));
  if (await User.exists({ _id: { $in: seedUserIds } })) {
    throw new Error("Seed accounts already exist but their private credentials are missing; refusing password replacement.");
  }

  const duplicateEmails = await User.find({ email: { $in: people.map((person) => person.email) } })
    .select("email")
    .lean();
  if (duplicateEmails.length) {
    throw new Error("A generated login email already belongs to another account; no seed records were written.");
  }

  const accounts = people.map((person) => ({
    email: person.email,
    role: person.role,
    password: randomBytes(24).toString("base64url"),
  }));
  const content = JSON.stringify(
    {
      note: "Fictional Davao relief-operation account credentials. Keep this file private.",
      namespace: SEED_NAMESPACE,
      accounts,
    },
    null,
    2,
  );
  await writeFile(credentialsPath, `${content}\n`, { flag: "wx", mode: 0o600 });
  return { accounts, path: credentialsPath };
}

function assertSeedTargetConfirmation(args) {
  if (process.env.SEED_TARGET !== "deployed") {
    throw new Error("Set SEED_TARGET=deployed in the environment containing the intended backend MONGODB_URI.");
  }
  const expectedDatabase = process.env.SEED_CONFIRM_DATABASE?.trim();
  if (!expectedDatabase) {
    throw new Error("Set SEED_CONFIRM_DATABASE to the exact confirmed MongoDB database name.");
  }
  if (!args.includes(`--confirm-database=${expectedDatabase}`)) {
    throw new Error("Pass --confirm-database=<exact database name> to confirm the target.");
  }
  return expectedDatabase;
}

function sameUserIdentity(existing, expected) {
  return existing.email === expected.email && existing.role === expected.role;
}

async function ensureSeedRecord(Model, document, collectionName, session, mode, counters) {
  const existing = await Model.findById(document._id).session(session);
  if (existing) {
    if (collectionName === "users" && !sameUserIdentity(existing, document)) {
      throw new Error("A deterministic seed user ID conflicts with a different account; no records were changed.");
    }
    if (mode === "update") {
      const { _id, ...fields } = document;
      await Model.updateOne(
        { _id },
        { $set: fields },
        { session, runValidators: true },
      );
      counters.updated[collectionName] += 1;
    } else {
      counters.existing[collectionName] += 1;
    }
    return;
  }

  if (collectionName === "users") {
    const emailOwner = await User.exists({ email: document.email }).session(session);
    if (emailOwner) {
      throw new Error("A generated login email already belongs to another account; no seed records were written.");
    }
  }
  await Model.create([document], { session });
  counters.inserted[collectionName] += 1;
}

async function persistSeedData(data, mode) {
  const counters = {
    inserted: Object.fromEntries(Object.keys(COLLECTIONS).map((name) => [name, 0])),
    updated: Object.fromEntries(Object.keys(COLLECTIONS).map((name) => [name, 0])),
    existing: Object.fromEntries(Object.keys(COLLECTIONS).map((name) => [name, 0])),
  };
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      for (const [collectionName, documents] of Object.entries(data)) {
        const Model = COLLECTIONS[collectionName];
        for (const document of documents) {
          await ensureSeedRecord(
            Model,
            document,
            collectionName,
            session,
            mode,
            counters,
          );
        }
      }
    });
  } finally {
    await session.endSession();
  }
  return counters;
}

async function verifyPersistedSeedData(expected) {
  const data = Object.fromEntries(
    await Promise.all(
      Object.entries(COLLECTIONS).map(async ([collectionName, Model]) => [
        collectionName,
        await Model.find({
          _id: { $in: expected[collectionName].map((record) => record._id) },
        }).lean(),
      ]),
    ),
  );
  for (const [collectionName, records] of Object.entries(expected)) {
    if (data[collectionName].length !== records.length) {
      throw new Error(`Persisted ${collectionName} count does not match the planned seed dataset.`);
    }
  }
  validateSeedData(data);
}

async function cleanupSeedData(data, args) {
  if (!args.includes(`--confirm-cleanup=${SEED_NAMESPACE}`)) {
    throw new Error(`Cleanup requires --confirm-cleanup=${SEED_NAMESPACE}.`);
  }
  const userIds = data.users.map((user) => user._id);
  const calamityIds = data.calamities.map((calamity) => calamity._id);
  const donationIds = data.donations.map((donation) => donation._id);
  const donationItemIds = data.donation_items.map((item) => item._id);
  const transactionIds = data.transactions.map((transaction) => transaction._id);
  const [externalDonations, externalDonationItems, externalTransactions] = await Promise.all([
    Donation.exists({
      _id: { $nin: donationIds },
      $or: [
        { donor_id: { $in: userIds } },
        { calamity_id: { $in: calamityIds } },
      ],
    }),
    DonationItem.exists({
      _id: { $nin: donationItemIds },
      donation_id: { $in: donationIds },
    }),
    Transaction.exists({
      _id: { $nin: transactionIds },
      $or: [
        { donation_id: { $in: donationIds } },
        { user_id: { $in: userIds } },
      ],
    }),
  ]);
  if (externalDonations || externalDonationItems || externalTransactions) {
    throw new Error("Cleanup refused because non-seed records reference this dataset.");
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await Transaction.deleteMany({ _id: { $in: transactionIds } }, { session });
      await DonationItem.deleteMany({ _id: { $in: donationItemIds } }, { session });
      await Donation.deleteMany({ _id: { $in: donationIds } }, { session });
      await Calamity.deleteMany({ _id: { $in: calamityIds } }, { session });
      await User.deleteMany({ _id: { $in: userIds } }, { session });
    });
  } finally {
    await session.endSession();
  }
  console.log("Only records with this seed namespace's deterministic IDs were removed.");
}

function safeErrorMessage(error) {
  return String(error?.message || error).replace(
    /mongodb(?:\+srv)?:\/\/\S+/gi,
    "mongodb://[redacted]",
  );
}

function printPlan(summary) {
  console.log("Planned Davao City relief-operation records:", JSON.stringify(summary));
  console.log("All fictional accounts are Active; account passwords are unique and stored only in the ignored private credentials file.");
  console.log("No assistance-request model or distribution workflow exists in this application; neither is fabricated.");
  console.log("Collection is a transaction schema enum only; no Collection API or UI workflow exists, so it is not seeded.");
}

async function main(args = process.argv.slice(2)) {
  const data = buildSeedData();
  const summary = validateSeedData(data);
  if (args.includes("--plan")) {
    printPlan(summary);
    return;
  }

  const expectedDatabase = assertSeedTargetConfirmation(args);
  const dryRun = args.includes("--dry-run");
  const cleanup = args.includes("--cleanup-generated");
  const update = args.includes("--update-generated");
  if ([dryRun, cleanup, update].filter(Boolean).length > 1) {
    throw new Error("Choose only one of --dry-run, --update-generated, or --cleanup-generated.");
  }

  await connectDB();
  try {
    const connectedHost = mongoose.connection.host?.toLowerCase() || "";
    if (/^(localhost|127(?:\.\d{1,3}){3}|::1)$/.test(connectedHost)) {
      throw new Error("Refusing to seed a local MongoDB host.");
    }
    if (mongoose.connection.name !== expectedDatabase) {
      throw new Error(
        `Connected database "${mongoose.connection.name}" does not match confirmed database "${expectedDatabase}"; no records were written.`,
      );
    }

    console.log(`MongoDB target verified: host=${mongoose.connection.host} database=${mongoose.connection.name}`);
    const before = await countCollections();
    console.log("Existing collection counts:", JSON.stringify(before));
    printPlan(summary);

    const legacyCounts = await findLegacySeedCounts();
    if (Object.values(legacyCounts).some((count) => count > 0)) {
      console.log("Legacy placeholder seed record counts:", JSON.stringify(legacyCounts));
      throw new Error("Legacy placeholder seed records exist; refusing to add a second dataset or alter existing data.");
    }

    if (dryRun) {
      console.log("Dry run complete; no records or credentials were written.");
      return;
    }

    if (cleanup) {
      await cleanupSeedData(data, args);
      console.log("Collection counts after cleanup:", JSON.stringify(await countCollections()));
      return;
    }

    const credentials = await readOrCreateCredentials();
    const passwordHashes = new Map(
      await Promise.all(
        credentials.accounts.map(async (account) => [
          account.email,
          await bcrypt.hash(account.password, 12),
        ]),
      ),
    );
    const dataWithHashes = buildSeedData(passwordHashes);
    validateSeedData(dataWithHashes);
    const counters = await persistSeedData(dataWithHashes, update ? "update" : "insert");
    await verifyPersistedSeedData(dataWithHashes);

    console.log("Inserted records:", JSON.stringify(counters.inserted));
    console.log("Updated generated records:", JSON.stringify(counters.updated));
    console.log("Already present records:", JSON.stringify(counters.existing));
    console.log("Persisted collection counts:", JSON.stringify(await countCollections()));
    console.log("Seed reference and workflow validation: passed");
    console.log(`Private credentials saved to: ${credentials.path}`);
  } finally {
    await mongoose.disconnect();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === SCRIPT_PATH) {
  main().catch((error) => {
    console.error(`Davao data seeding failed: ${safeErrorMessage(error)}`);
    process.exitCode = 1;
  });
}
