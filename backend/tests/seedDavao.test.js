import assert from "node:assert/strict";
import test from "node:test";
import { buildSeedData, validateSeedData } from "../scripts/seedDavao.js";
import Calamity from "../models/calamityModel.js";
import Donation from "../models/donationModel.js";
import DonationItem from "../models/donationItemModel.js";
import Transaction from "../models/transactionModel.js";
import User from "../models/userModel.js";

test("Davao seed covers the supported account, calamity, donation, and workflow data", () => {
  const data = buildSeedData();
  const summary = validateSeedData(data);

  assert.deepEqual(summary.users, {
    Administrator: 1,
    Donor: 12,
    Receiver: 12,
    Volunteer: 6,
  });
  assert.equal(summary.calamities, 4);
  assert.equal(summary.donations, 36);
  assert.equal(summary.donation_items, 60);
  assert.equal(summary.transactions, 36);
  assert.deepEqual(summary.donation_statuses, {
    Pending: 9,
    "Pickup Requested": 8,
    Collected: 5,
    Received: 11,
    Cancelled: 3,
  });
  assert.deepEqual(summary.transaction_statuses, {
    "In Progress": 4,
    Scheduled: 4,
    Cancelled: 1,
    Completed: 27,
  });
});

test("Davao seed contains unique logins and covers every allowed donation category", () => {
  const data = buildSeedData();
  const emails = data.users.map((user) => user.email);
  const categories = new Set(data.donation_items.map((item) => item.category));

  assert.equal(new Set(emails).size, data.users.length);
  assert.deepEqual([...categories].sort(), [
    "Baby Supplies",
    "Cleaning Supplies",
    "Clothing",
    "Education Supplies",
    "Emergency Supplies",
    "Food",
    "Hygiene",
    "Livelihood Supplies",
    "Medical Supplies",
    "Other",
    "Shelter Supplies",
    "Water",
  ]);
  assert.ok(data.users.every((user) => user.account_status === "Active"));
});

test("Davao seed uses only coherent transaction types and non-placeholder labels", () => {
  const data = buildSeedData();
  const forbidden = /\b(demo|sample|dummy data|test user|test donation)\b/i;

  assert.ok(data.transactions.every((transaction) =>
    ["Pickup", "Receiving"].includes(transaction.transaction_type),
  ));
  for (const record of [...data.users, ...data.calamities, ...data.donations]) {
    for (const [field, value] of Object.entries(record)) {
      if (["email", "password_hash", "created_at", "updated_at"].includes(field)) continue;
      assert.equal(forbidden.test(String(value ?? "")), false);
    }
  }
});

test("every generated document passes its existing Mongoose schema", async () => {
  const data = buildSeedData();
  const models = {
    users: User,
    calamities: Calamity,
    donations: Donation,
    donation_items: DonationItem,
    transactions: Transaction,
  };

  for (const [collection, records] of Object.entries(data)) {
    const Model = models[collection];
    for (const record of records) {
      await new Model(record).validate();
    }
  }
});
