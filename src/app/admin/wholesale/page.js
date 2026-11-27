"use client";

import { useEffect, useState } from "react";
import { getWholesaleRequests } from "@/lib/wholesale";

export default function AdminWholesalePage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getWholesaleRequests()
      .then(setRequests)
      .catch(() => setError("Could not load wholesale requests."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-medium">Wholesale requests</h1>
      <p className="text-sm text-ink/50">B2B quote requests sent from the Wholesale page (latest 200).</p>

      {loading && <p className="mt-6 text-sm text-ink/50">Loading…</p>}
      {error && <p className="mt-6 text-sm text-red-600">{error}</p>}
      {!loading && !error && requests.length === 0 && <p className="mt-6 text-sm text-ink/50">No requests yet.</p>}

      <div className="mt-6 space-y-3">
        {requests.map((r) => (
          <article key={r.id} className="card space-y-1 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">
                {r.name}
                {r.company ? <span className="font-normal text-ink/60"> · {r.company}</span> : null}
              </p>
              <span className="text-xs text-ink/45">{new Date(r.createdAt).toLocaleString()}</span>
            </div>
            <p className="text-sm">
              <a href={`tel:${r.phone}`} className="text-leaf underline">{r.phone}</a>
              {r.estimatedQty ? <span className="text-ink/60"> · Est. qty: {r.estimatedQty}</span> : null}
              {r.partnershipType ? <span className="text-ink/60"> · {r.partnershipType}</span> : null}
            </p>
            {r.notes && <p className="text-sm text-ink/70">{r.notes}</p>}
          </article>
        ))}
      </div>
    </div>
  );
}
