const currency = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
  maximumFractionDigits: 0,
});

export const formatSalary = (value) =>
  typeof value === "number" ? currency.format(value) : "—";

// Dates come from MongoDB as ISO strings (UTC midnight). Format in UTC so a
// joining date of 2026-01-15 does not show as Jan 14 in Toronto.
export const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
};

// Value for <input type="date">: "YYYY-MM-DD".
export const toDateInputValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

export const fullName = (employee) =>
  [employee?.first_name, employee?.last_name].filter(Boolean).join(" ");
