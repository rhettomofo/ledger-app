export const DEFAULT_CATEGORIES = [
  "Groceries", "Dining", "Transport", "Housing", "Utilities",
  "Childcare", "Insurance", "Entertainment", "Shopping", "Health", "Income", "Other",
];

export const CATEGORY_COLORS = {
  Groceries: "#1E4D3B",
  Dining: "#A9821F",
  Transport: "#4A6FA5",
  Housing: "#16382C",
  Utilities: "#7A8F80",
  Childcare: "#C9782F",
  Insurance: "#5C6F97",
  Entertainment: "#B03A2E",
  Shopping: "#8C5E9E",
  Health: "#3E7C7C",
  Income: "#2F855A",
  Other: "#93A398",
};

export const ACCOUNT_TYPES = ["Checking", "Savings", "Credit Card", "Cash", "Other"];

export const NEW_CATEGORY_COLOR_CHOICES = [
  "#1E4D3B", "#A9821F", "#4A6FA5", "#B03A2E", "#8C5E9E",
  "#3E7C7C", "#C9782F", "#5C6F97", "#2F855A", "#6B5B3E",
  "#B5567A", "#4F8A3D", "#8A6D3F", "#3F6B8A", "#A15C9E",
  "#5E8A6D", "#C2555C", "#7A6BAF", "#A08A3F", "#4A9CA6",
];

export const GOAL_ICON_NAMES = ["Target", "Home", "Car", "Sparkles", "Landmark"];

export const ASSET_CATEGORIES = ["Real Estate", "Vehicle", "Retirement", "Investment", "Cash", "Other"];
export const ASSET_CATEGORY_STYLE = {
  "Real Estate": "#16382C",
  Vehicle: "#4A6FA5",
  Retirement: "#A9821F",
  Investment: "#8C5E9E",
  Cash: "#2F855A",
  Checking: "#2F855A",
  Savings: "#3E7C7C",
  Other: "#93A398",
};

export const LIABILITY_CATEGORIES = ["Mortgage", "Auto Loan", "Student Loan", "Personal Loan", "Other"];
export const LIABILITY_CATEGORY_STYLE = {
  Mortgage: "#16382C",
  "Auto Loan": "#4A6FA5",
  "Student Loan": "#8C5E9E",
  "Personal Loan": "#B03A2E",
  "Credit Card": "#B03A2E",
  Other: "#93A398",
};

// Account types that automatically appear on the Assets & Debts page,
// kept in sync with their live running balance rather than being a
// separately-entered number.
export const CASH_LIKE_ACCOUNT_TYPES = ["Checking", "Savings", "Cash"];
export const DEBT_LIKE_ACCOUNT_TYPES = ["Credit Card"];

export function fmtMoney(n, opts = {}) {
  const val = Number(n) || 0;
  const sign = val < 0 ? "-" : opts.forceSign ? "+" : "";
  return sign + "$" + Math.abs(val).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function monthKey(dateStr) {
  return dateStr.slice(0, 7);
}

// An account's displayed balance is its starting balance plus every
// transaction on that account dated on or after the "as of" date —
// so it stays accurate automatically as you import or add transactions,
// instead of needing to be updated by hand.
export function computeAccountBalance(account, transactions) {
  const asOf = account.balance_as_of ? new Date(account.balance_as_of + "T00:00:00").getTime() : -Infinity;
  const txTotal = transactions
    .filter((t) => t.account === account.name && new Date(t.date + "T00:00:00").getTime() >= asOf)
    .reduce((s, t) => s + Number(t.amount), 0);
  return Number(account.balance) + txTotal;
}

// Different banks label the same column differently. This looks for any of
// several accepted header names (case-insensitive) instead of requiring one
// exact name, so exports don't need to be edited before uploading.
export function findField(row, aliases) {
  const keys = Object.keys(row);
  for (const alias of aliases) {
    const match = keys.find((k) => k.trim().toLowerCase() === alias);
    if (match !== undefined) return row[match];
  }
  return undefined;
}

export const COLUMN_ALIASES = {
  date: ["date", "book date", "transaction date", "posted date", "post date"],
  description: ["description", "memo", "payee", "name", "merchant"],
  amount: ["amount", "transaction amount"],
  indicator: ["credit/debit indicator", "debit/credit", "type", "transaction type"],
  category: ["category", "transaction group"],
};

// Maps common bank/aggregator category labels to this app's own categories.
// Anything not listed (or "Uncategorized") falls back to guessCategory().
export const BANK_CATEGORY_MAP = {
  "auto & transport": "Transport",
  "bills & utilities": "Utilities",
  "business services": "Other",
  "fees & charges": "Other",
  "financial": "Other",
  "food & dining": "Dining",
  "gifts & donations": "Other",
  "health & fitness": "Health",
  "personal care": "Health",
  "income": "Income",
  "investments": "Other",
  "shopping": "Shopping",
  "taxes": "Other",
  "transfer": "Other",
  "travel": "Other",
  "groceries": "Groceries",
  "rent": "Housing",
  "mortgage & rent": "Housing",
  "entertainment": "Entertainment",
  "kids": "Childcare",
  "childcare": "Childcare",
  "insurance": "Insurance",
};

export function guessCategory(description) {
  const d = (description || "").toLowerCase();
  if (/payroll|salary|deposit|invoice|client/.test(d)) return "Income";
  if (/uber|lyft|transit|gas|fuel|parking/.test(d)) return "Transport";
  if (/grocer|market|food|farm/.test(d)) return "Groceries";
  if (/cafe|coffee|restaurant|diner|bistro|pizza/.test(d)) return "Dining";
  if (/rent|mortgage|apartment/.test(d)) return "Housing";
  if (/power|electric|water|internet|utility/.test(d)) return "Utilities";
  if (/pharmacy|clinic|doctor|health|dental|pediatric/.test(d)) return "Health";
  if (/daycare|childcare|after-school|babysit/.test(d)) return "Childcare";
  if (/insurance|premium/.test(d)) return "Insurance";
  return "Other";
}

export function normalizeDesc(s) {
  return (s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function descriptionsLikelyMatch(a, b) {
  const na = normalizeDesc(a);
  const nb = normalizeDesc(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  if (na.includes(nb) || nb.includes(na)) return true;
  const tokensA = new Set(na.split(" ").filter(Boolean));
  const tokensB = new Set(nb.split(" ").filter(Boolean));
  if (tokensA.size === 0 || tokensB.size === 0) return false;
  let overlap = 0;
  tokensA.forEach((t) => { if (tokensB.has(t)) overlap++; });
  return overlap / Math.min(tokensA.size, tokensB.size) >= 0.5;
}

// Flags a candidate row as a likely duplicate if the amount matches exactly,
// the date is within a few days (forgiving off-by-a-day exports/timezones),
// and the description is a close match.
export function findLikelyDuplicate(row, candidates, dayWindow = 3) {
  const rowTime = new Date(row.date + "T00:00:00").getTime();
  const DAY = 86400000;
  return candidates.find((t) => {
    if (Math.abs(Number(t.amount) - Number(row.amount)) > 0.005) return false;
    const tTime = new Date(t.date + "T00:00:00").getTime();
    if (Math.abs(tTime - rowTime) > dayWindow * DAY) return false;
    return descriptionsLikelyMatch(t.description, row.description);
  }) || null;
}

// Looks for a transaction that's likely the "other side" of a transfer
// that's already sitting in your data — e.g. your checking account's CSV
// shows a payment leaving, and your credit card's own CSV separately shows
// that same payment arriving. Rather than creating a brand-new synthetic
// counterpart, these two real, already-imported rows should just be
// linked together as one transfer.
export function findTransferMatch(row, candidates, dayWindow = 5) {
  const rowTime = new Date(row.date + "T00:00:00").getTime();
  const DAY = 86400000;
  return candidates.find((t) => {
    if (t.id === row.id) return false;
    if (t.is_transfer) return false;
    if (t.account === row.account) return false;
    // Opposite sign, same magnitude (within a cent).
    if (Math.abs(Number(t.amount) + Number(row.amount)) > 0.01) return false;
    const tTime = new Date(t.date + "T00:00:00").getTime();
    if (Math.abs(tTime - rowTime) > dayWindow * DAY) return false;
    return true;
  }) || null;
}


// "Merchant memory," the same idea as QuickBooks Online remembering how
// you've categorized a vendor before. Rules are matched with the same
// fuzzy comparison as duplicate detection, so a slightly different
// reference number/suffix on the description still matches the same rule.
export function findCategoryFromRules(description, rules) {
  const match = rules.find((r) => descriptionsLikelyMatch(r.merchant_key, description));
  return match ? match.category : null;
}

// Common connector/filler words that show up across lots of unrelated
// transactions (delivery-app prefixes, entity suffixes, etc.) and
// shouldn't count as a meaningful signal on their own — e.g. "Favor"
// appears on many different orders through that delivery app, so two
// transactions sharing only that word are not the same vendor.
const GENERIC_WORDS = new Set([
  "by", "now", "the", "and", "for", "to", "of", "a", "an", "is", "this", "that",
  "inc", "llc", "co", "com", "corp", "ltd",
]);

function meaningfulTokens(description) {
  return normalizeDesc(description).split(" ").filter((w) => w && !GENERIC_WORDS.has(w));
}

// A deliberately strict match, tuned for the bulk-recategorize feature.
// This is much stricter than the general duplicate-detection matching,
// because a false positive there just fails to flag a real duplicate,
// while a false positive here could silently recategorize a pile of
// genuinely unrelated transactions at once.
function isConfidentVendorMatch(a, b) {
  const na = normalizeDesc(a);
  const nb = normalizeDesc(b);
  if (!na || !nb) return false;
  if (na === nb) return true;

  const tokensA = meaningfulTokens(a);
  const tokensB = meaningfulTokens(b);
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  if (setA.size === 0 || setB.size === 0) return false;

  let overlap = 0;
  setA.forEach((w) => { if (setB.has(w)) overlap++; });
  const largerSize = Math.max(setA.size, setB.size);
  return overlap >= 2 && overlap / largerSize >= 0.75;
}

// Finds every other (non-transfer) transaction that looks like it's from
// the same merchant — used to offer "apply this category to the other N
// transactions from this vendor too" after a manual recategorization.
export function findMatchingTransactions(description, transactions, excludeId) {
  return transactions.filter((t) => {
    if (t.id === excludeId) return false;
    if (t.is_transfer) return false;
    return isConfidentVendorMatch(t.description, description);
  });
}
