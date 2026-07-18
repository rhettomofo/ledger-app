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

export function fmtMoney(n, opts = {}) {
  const val = Number(n) || 0;
  const sign = val < 0 ? "-" : opts.forceSign ? "+" : "";
  return sign + "$" + Math.abs(val).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function monthKey(dateStr) {
  return dateStr.slice(0, 7);
}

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

function normalizeDesc(s) {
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
