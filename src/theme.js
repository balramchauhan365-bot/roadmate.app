export const C = {
  bg: "#101319", card: "#1A1F27", ink: "#FFFFFF", muted: "#9AA4B2", line: "#2A313B",
  primary: "#0B6EFD", primaryText: "#FFFFFF", gold: "#F2A900", good: "#2BC36B", bad: "#FF5C5C", warn: "#FFA62B",
  field: "#0C0F14", bar: "#1E242D", barActive: "#2A313B", accent: "#4C9BFF",
};
export const statusTone = (s = "") => {
  if (["VERIFIED", "ACCEPTED", "ASSIGNED", "DELIVERED", "CLOSED", "COMPLETED", "PUBLISHED", "PAID", "AVAILABLE"].includes(s)) return C.good;
  if (["REJECTED", "CANCELLED", "EXPIRED", "FAILED", "OFFLINE"].includes(s)) return C.bad;
  if (["PENDING", "DRAFT", "OFFERED", "REQUESTED", "BUSY"].includes(s)) return C.warn;
  return C.primary;
};
