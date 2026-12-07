const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const plain = new Intl.NumberFormat("en-IN");

export const money = (n) => rupees.format(n ?? 0);
export const number = (n) => plain.format(n ?? 0);
export const signed = (n) => (n > 0 ? `+${number(n)}` : number(n));
export const dateTime = (s) =>
  new Date(s).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

// The API and the database count a product as low when stock < min_stock.
export const isLow = (p) => p.min_stock > 0 && p.stock < p.min_stock;
