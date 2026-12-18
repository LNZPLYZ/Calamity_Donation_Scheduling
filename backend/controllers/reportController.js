import Donation from "../models/donationModel.js";
import DonationItem from "../models/donationItemModel.js";
import Transaction from "../models/transactionModel.js";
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

function requestError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function idOf(value) {
  if (!value) return null;
  if (typeof value === "string") return value;
  return value._id ? String(value._id) : null;
}

function nameOfUser(user) {
  if (!user) return "—";
  return [user.first_name, user.last_name].filter(Boolean).join(" ") || "—";
}

function pickupAddress(donation) {
  if (!donation) return "—";
  return [
    donation.pickup_house_number,
    donation.pickup_street,
    donation.pickup_barangay,
    donation.pickup_city_municipality,
    donation.pickup_province,
    donation.pickup_postal_code,
  ].filter(Boolean).join(", ") || "—";
}

export function parseReportFilters(query = {}) {
  const dateFrom = query.dateFrom ? new Date(query.dateFrom) : null;
  const dateTo = query.dateTo ? new Date(query.dateTo) : null;

  if (dateFrom && Number.isNaN(dateFrom.getTime())) {
    throw requestError("dateFrom must be a valid date");
  }
  if (dateTo && Number.isNaN(dateTo.getTime())) {
    throw requestError("dateTo must be a valid date");
  }
  if (dateFrom && dateTo && dateFrom > dateTo) {
    throw requestError("dateFrom must not be later than dateTo");
  }

  if (dateTo) {
    // Date inputs are date-only values parsed at UTC midnight; include that full UTC day.
    dateTo.setUTCHours(23, 59, 59, 999);
  }

  const category =
    typeof query.category === "string" && query.category.trim()
      ? query.category.trim()
      : "";
  if (category && !CATEGORIES.includes(category)) {
    throw requestError("Unsupported report category");
  }

  const calamityId =
    typeof query.calamityId === "string" && query.calamityId.trim()
      ? query.calamityId.trim()
      : "";

  return {
    dateFrom,
    dateTo,
    category,
    calamityId,
  };
}

function dateRange(filters) {
  if (!filters.dateFrom && !filters.dateTo) return null;
  const range = {};
  if (filters.dateFrom) range.$gte = filters.dateFrom;
  if (filters.dateTo) range.$lte = filters.dateTo;
  return range;
}

async function matchingDonationIds(filters, { useDonationDate = true } = {}) {
  const filter = {};
  if (filters.calamityId) filter.calamity_id = filters.calamityId;

  if (useDonationDate) {
    const range = dateRange(filters);
    if (range) {
      // Older records may lack donation_date, so filter those by their creation time.
      filter.$or = [
        { donation_date: range },
        { donation_date: null, created_at: range },
      ];
    }
  }

  if (filters.category) {
    const categoryDonationIds = await DonationItem.find({
      category: filters.category,
    }).distinct("donation_id");
    filter._id = { $in: categoryDonationIds };
  }

  return Donation.find(filter).distinct("_id");
}

async function loadFilteredDonations(filters) {
  const ids = await matchingDonationIds(filters);
  return Donation.find({ _id: { $in: ids } })
    .populate("donor_id", "first_name last_name")
    .populate("calamity_id", "calamity_name city_municipality")
    .sort({ donation_date: -1, created_at: -1 });
}

async function loadItems(donationIds, category = "") {
  const filter = { donation_id: { $in: donationIds } };
  if (category) filter.category = category;
  return DonationItem.find(filter).sort({ created_at: 1 });
}

function transactionDateFilter(filters) {
  const range = dateRange(filters);
  if (!range) return {};
  return {
    // Use the best available event timestamp for transactions created by older clients.
    $or: [
      { transaction_date: range },
      { transaction_date: null, scheduled_date: range },
      { transaction_date: null, scheduled_date: null, created_at: range },
    ],
  };
}

async function loadTransactions(filters, type) {
  const donationIds = await matchingDonationIds(filters, { useDonationDate: false });
  const filter = {
    transaction_type: type,
    donation_id: { $in: donationIds },
    ...transactionDateFilter(filters),
  };
  return Transaction.find(filter)
    .populate({
      path: "donation_id",
      populate: [
        { path: "donor_id", select: "first_name last_name" },
        { path: "calamity_id", select: "calamity_name city_municipality" },
      ],
    })
    .populate("user_id", "first_name last_name")
    .sort({ transaction_date: -1, scheduled_date: 1, created_at: -1 });
}

function reportError(next, error) {
  return next(error);
}

export async function donationsByCalamity(req, res, next) {
  try {
    const filters = parseReportFilters(req.query);
    const donations = await loadFilteredDonations(filters);
    const ids = donations.map((donation) => donation._id);
    const items = await loadItems(ids, filters.category);

    const itemsByDonation = new Map();
    for (const item of items) {
      const key = String(item.donation_id);
      const list = itemsByDonation.get(key) || [];
      list.push(item);
      itemsByDonation.set(key, list);
    }

    const groups = new Map();
    for (const donation of donations) {
      const calamity = donation.calamity_id;
      const key = calamity?._id || "unassigned";
      const name = calamity?.calamity_name || "Not assigned";
      if (!groups.has(key)) {
        groups.set(key, {
          calamity_id: key,
          calamity_name: name,
          donation_count: 0,
          total_quantity: 0,
          status_breakdown: {},
        });
      }
      const group = groups.get(key);
      group.donation_count += 1;
      group.status_breakdown[donation.donation_status] =
        (group.status_breakdown[donation.donation_status] || 0) + 1;
      for (const item of itemsByDonation.get(String(donation._id)) || []) {
        group.total_quantity += Number(item.quantity) || 0;
      }
    }

    res.status(200).json({
      success: true,
      data: [...groups.values()],
      filters,
    });
  } catch (error) {
    reportError(next, error);
  }
}

export async function donationsByCategory(req, res, next) {
  try {
    const filters = parseReportFilters(req.query);
    const donationIds = await matchingDonationIds(filters);
    const itemFilter = {
      donation_id: { $in: donationIds },
    };
    if (filters.category) itemFilter.category = filters.category;
    const items = await DonationItem.find(itemFilter);
    const donations = await Donation.find({ _id: { $in: donationIds } });
    const statusByDonation = new Map(
      donations.map((donation) => [String(donation._id), donation.donation_status]),
    );

    const groups = new Map();
    for (const item of items) {
      const key = item.category || "Other";
      if (!groups.has(key)) {
        groups.set(key, {
          category: key,
          donated_item_count: 0,
          total_quantity: 0,
          status_breakdown: {},
        });
      }
      const group = groups.get(key);
      group.donated_item_count += 1;
      group.total_quantity += Number(item.quantity) || 0;
      const status = statusByDonation.get(String(item.donation_id)) || "Unknown";
      group.status_breakdown[status] = (group.status_breakdown[status] || 0) + 1;
    }

    res.status(200).json({
      success: true,
      data: [...groups.values()].sort((a, b) => a.category.localeCompare(b.category)),
      filters,
    });
  } catch (error) {
    reportError(next, error);
  }
}

export async function pickupAssignments(req, res, next) {
  try {
    const filters = parseReportFilters(req.query);
    const transactions = await loadTransactions(filters, "Pickup");
    const data = transactions.map((transaction) => {
      const donation = transaction.donation_id;
      return {
        transaction_id: transaction._id,
        donation_id: idOf(donation),
        volunteer: nameOfUser(transaction.user_id),
        volunteer_id: idOf(transaction.user_id),
        donor: nameOfUser(donation?.donor_id),
        pickup_address: pickupAddress(donation),
        scheduled_date: transaction.scheduled_date || null,
        pickup_status: transaction.transaction_status,
      };
    });
    res.status(200).json({ success: true, data, filters });
  } catch (error) {
    reportError(next, error);
  }
}

export async function pickupStatus(req, res, next) {
  try {
    const filters = parseReportFilters(req.query);
    const transactions = await loadTransactions(filters, "Pickup");
    const statuses = ["Pending", "Scheduled", "In Progress", "Completed", "Cancelled"];
    const counts = Object.fromEntries(statuses.map((status) => [status, 0]));
    for (const transaction of transactions) {
      if (Object.hasOwn(counts, transaction.transaction_status)) {
        counts[transaction.transaction_status] += 1;
      }
    }
    const data = statuses
      .filter((status) => counts[status] > 0)
      .map((status) => ({ status, count: counts[status] }));
    res.status(200).json({ success: true, data, filters });
  } catch (error) {
    reportError(next, error);
  }
}

export async function receivedDonations(req, res, next) {
  try {
    const filters = parseReportFilters(req.query);
    const transactions = await loadTransactions(filters, "Receiving");
    const data = transactions.map((transaction) => {
      const donation = transaction.donation_id;
      return {
        transaction_id: transaction._id,
        donation_id: idOf(donation),
        donor: nameOfUser(donation?.donor_id),
        received_date: transaction.transaction_date || transaction.created_at,
        receiver: nameOfUser(transaction.user_id),
        receiver_id: idOf(transaction.user_id),
        items: (transaction.items || []).map((item) => ({
          donation_item_id: item.donation_item_id,
          item_name: item.item_name,
          category: item.category,
          received_quantity: Number(item.quantity) || 0,
          unit: item.unit,
        })),
      };
    });
    res.status(200).json({ success: true, data, filters });
  } catch (error) {
    reportError(next, error);
  }
}

export function buildDonatedVsReceivedRows(donations, receivingTransactions) {
  const receiptsByDonation = new Map();
  for (const receipt of receivingTransactions) {
    const donationId = idOf(receipt.donation_id);
    if (!donationId) continue;
    const receipts = receiptsByDonation.get(donationId) || [];
    receipts.push(receipt);
    receiptsByDonation.set(donationId, receipts);
  }

  const rows = [];
  for (const donation of donations) {
    const donationId = String(donation._id);
    const receipts = receiptsByDonation.get(donationId) || [];
    const receivedByItemId = new Map();
    const receivedByName = new Map();

    for (const receipt of receipts) {
      for (const line of receipt.items || []) {
        const quantity = Number(line.quantity);
        if (!Number.isFinite(quantity) || quantity < 0) continue;
        if (line.donation_item_id) {
          const key = String(line.donation_item_id);
          receivedByItemId.set(key, (receivedByItemId.get(key) || 0) + quantity);
        }
        // Fall back to normalized name and unit for legacy receipts without a linked item ID.
        const fallbackKey = `${String(line.item_name || "").trim().toLowerCase()}|${String(line.unit || "").trim().toLowerCase()}`;
        receivedByName.set(fallbackKey, (receivedByName.get(fallbackKey) || 0) + quantity);
      }
    }

    for (const item of donation.items || []) {
      const donated = Number(item.quantity);
      if (!Number.isFinite(donated) || donated < 0) continue;
      const itemId = String(item._id);
      const fallbackKey = `${String(item.item_name || "").trim().toLowerCase()}|${String(item.unit || "").trim().toLowerCase()}`;
      const received = receivedByItemId.has(itemId)
        ? receivedByItemId.get(itemId)
        : (receivedByName.get(fallbackKey) || 0);
      const safeReceived = Number.isFinite(received) ? received : 0;
      const difference = donated - safeReceived;
      let status = "Not Received";
      if (receipts.length > 0) {
        if (safeReceived === 0) status = "Not Received";
        else if (safeReceived >= donated) status = "Fully Received";
        else status = "Partially Received";
      }
      rows.push({
        donation_id: donationId,
        item_name: item.item_name,
        category: item.category,
        unit: item.unit || "",
        donated_quantity: donated,
        received_quantity: safeReceived,
        difference,
        status,
      });
    }
  }
  return rows;
}

export async function donatedVsReceived(req, res, next) {
  try {
    const filters = parseReportFilters(req.query);
    const donations = await loadFilteredDonations(filters);
    const ids = donations.map((donation) => donation._id);
    const items = await loadItems(ids, filters.category);
    const itemsByDonation = new Map();

    for (const item of items) {
      const key = String(item.donation_id);
      const list = itemsByDonation.get(key) || [];
      list.push(item);
      itemsByDonation.set(key, list);
    }

    const donationRows = donations.map((donation) => ({
      ...donation.toObject(),
      items: itemsByDonation.get(String(donation._id)) || [],
    }));
    const receivingTransactions = await loadTransactions(filters, "Receiving");
    const data = buildDonatedVsReceivedRows(donationRows, receivingTransactions);

    res.status(200).json({ success: true, data, filters });
  } catch (error) {
    reportError(next, error);
  }
}

export async function volunteerActivity(req, res, next) {
  try {
    const filters = parseReportFilters(req.query);
    const transactions = await loadTransactions(filters, "Pickup");
    const activity = new Map();

    for (const transaction of transactions) {
      const volunteerId = idOf(transaction.user_id);
      if (!volunteerId) continue;
      if (!activity.has(volunteerId)) {
        activity.set(volunteerId, {
          volunteer_id: volunteerId,
          volunteer_name: nameOfUser(transaction.user_id),
          assigned_pickups: 0,
          completed_pickups: 0,
          pending_or_ongoing: 0,
          cancelled_pickups: 0,
        });
      }
      const row = activity.get(volunteerId);
      row.assigned_pickups += 1;
      if (transaction.transaction_status === "Completed") {
        row.completed_pickups += 1;
      } else if (transaction.transaction_status === "Cancelled") {
        row.cancelled_pickups += 1;
      } else if (
        ["Pending", "Scheduled", "In Progress"].includes(
          transaction.transaction_status,
        )
      ) {
        row.pending_or_ongoing += 1;
      }
    }

    const data = [...activity.values()].sort((a, b) =>
      a.volunteer_name.localeCompare(b.volunteer_name),
    );
    res.status(200).json({ success: true, data, filters });
  } catch (error) {
    reportError(next, error);
  }
}

export async function overallSummary(req, res, next) {
  try {
    const filters = parseReportFilters(req.query);
    const donations = await loadFilteredDonations(filters);
    const donationIds = donations.map((donation) => donation._id);
    const items = await loadItems(donationIds, filters.category);

    const statusCounts = {
      Pending: 0,
      "Pickup Requested": 0,
      Collected: 0,
      Received: 0,
      Cancelled: 0,
    };
    for (const donation of donations) {
      if (Object.hasOwn(statusCounts, donation.donation_status)) {
        statusCounts[donation.donation_status] += 1;
      }
    }

    const pickupTransactions = await loadTransactions(filters, "Pickup");
    const receivingTransactions = await loadTransactions(filters, "Receiving");
    const receivedDonationIds = new Set(
      receivingTransactions
        .map((transaction) => idOf(transaction.donation_id))
        .filter(Boolean),
    );

    const receivedCategoryIds = new Set(
      items
        .filter((item) =>
          !filters.category ? true : item.category === filters.category,
        )
        .map((item) => String(item._id)),
    );
    let totalReceivedQuantity = 0;
    for (const transaction of receivingTransactions) {
      for (const item of transaction.items || []) {
        const lineItemId = idOf(item.donation_item_id);
        if (filters.category && !receivedCategoryIds.has(lineItemId)) continue;
        const quantity = Number(item.quantity);
        if (Number.isFinite(quantity) && quantity >= 0) {
          totalReceivedQuantity += quantity;
        }
      }
    }

    const volunteers = new Set(
      pickupTransactions
        .map((transaction) => idOf(transaction.user_id))
        .filter(Boolean),
    );

    res.status(200).json({
      success: true,
      data: {
        total_donations: donations.length,
        total_donated_item_types: items.length,
        total_donated_quantity: items.reduce(
          (sum, item) => sum + (Number(item.quantity) || 0),
          0,
        ),
        total_received_donations: receivedDonationIds.size,
        total_received_quantity: totalReceivedQuantity,
        pending_donations: statusCounts.Pending,
        collected_donations: statusCounts.Collected,
        pickup_requested_donations: statusCounts["Pickup Requested"],
        received_donation_status_count: statusCounts.Received,
        cancelled_donations: statusCounts.Cancelled,
        total_pickup_transactions: pickupTransactions.length,
        total_receiving_transactions: receivingTransactions.length,
        total_volunteers_involved: volunteers.size,
      },
      filters,
    });
  } catch (error) {
    reportError(next, error);
  }
}
