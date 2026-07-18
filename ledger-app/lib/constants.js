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
