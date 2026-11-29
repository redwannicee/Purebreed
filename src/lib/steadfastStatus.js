// Steadfast delivery statuses (from the "Status reference" section of the
// Steadfast API guide) -> wording for the admin panel and for customers.
//
// IMPORTANT: Steadfast says anything ending in `_approval_pending` is only
// the rider's word, not confirmed yet. We show it, but never treat it as final.
// Only `delivered` and `cancelled` change the order's own status automatically.

export const STEADFAST_STATUS = {
  in_review: { label: "Booked — awaiting courier approval", tone: "info" },
  pending: { label: "With courier — not yet attempted", tone: "info" },
  hold: { label: "On hold — contact Steadfast", tone: "warn" },
  delivered_approval_pending: { label: "Rider marked delivered (not yet confirmed)", tone: "info" },
  partial_delivered_approval_pending: { label: "Rider marked partially delivered (not yet confirmed)", tone: "warn" },
  cancelled_approval_pending: { label: "Rider marked cancelled (not yet confirmed)", tone: "warn" },
  unknown_approval_pending: { label: "Awaiting confirmation", tone: "info" },
  delivered: { label: "Delivered", tone: "good" },
  partial_delivered: { label: "Partially delivered", tone: "warn" },
  cancelled: { label: "Cancelled — parcel returning", tone: "bad" },
  exceptional: { label: "Problem with parcel — contact Steadfast", tone: "bad" },
  unknown: { label: "Unknown — ask Steadfast", tone: "warn" },
};

export function courierStatusLabel(status) {
  return STEADFAST_STATUS[status]?.label || (status ? status.replace(/_/g, " ") : "—");
}

export function courierStatusTone(status) {
  return STEADFAST_STATUS[status]?.tone || "info";
}

// Which of OUR order statuses a confirmed Steadfast status maps to.
// Returns null for everything that should not change the order automatically.
export function orderStatusForCourier(status) {
  if (status === "delivered") return "delivered";
  if (status === "cancelled") return "cancelled";
  return null;
}
