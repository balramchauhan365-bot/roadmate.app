export const C = {
  bg: "#F4F6F8", card: "#FFFFFF", ink: "#0F1F2E", muted: "#6B7A89", line: "#E3E8ED",
  primary: "#0B3D5C", primaryText: "#FFFFFF", gold: "#F2A900", good: "#1E9E5A", bad: "#D64545", warn: "#E08A00",
};
export const statusTone = (s = "") => {
  if (["VERIFIED", "ACCEPTED", "ASSIGNED", "DELIVERED", "CLOSED", "COMPLETED", "PUBLISHED", "PAID", "AVAILABLE"].includes(s)) return C.good;
  if (["REJECTED", "CANCELLED", "EXPIRED", "FAILED", "OFFLINE"].includes(s)) return C.bad;
  if (["PENDING", "DRAFT", "OFFERED", "REQUESTED", "BUSY"].includes(s)) return C.warn;
  return C.primary;
};
