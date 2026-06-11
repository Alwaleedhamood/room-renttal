"use client";

import { useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { apiClient } from "@/lib/client";
import { formatCurrency, formatDate } from "@/lib/utils";

type Results = {
  customers: {
    id: string;
    name: string;
    phone: string;
    nationalId: string | null;
    bookingCount: number;
  }[];
  rooms: {
    id: string;
    roomNumber: string;
    locationName: string;
    status: string;
  }[];
  bookings: {
    id: string;
    bookingNumber: string;
    customerName: string;
    customerPhone: string;
    roomNumber: string;
    locationName: string;
    bookingType: string;
    bookingStatus: string;
    paymentStatus: string;
    startDate: string;
    endDate: string;
    totalAmount: number;
    paidAmount: number;
  }[];
};

export default function SearchPage() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Results | null>(null);
  const [loading, setLoading] = useState(false);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    setLoading(true);
    try {
      const data = await apiClient.get<Results>(
        `/api/search?q=${encodeURIComponent(q.trim())}`
      );
      setResults(data);
    } finally {
      setLoading(false);
    }
  }

  const empty =
    results &&
    results.customers.length === 0 &&
    results.rooms.length === 0 &&
    results.bookings.length === 0;

  return (
    <div>
      <PageHeader
        title="بحث"
        subtitle="ابحث بالهاتف أو اسم العميل أو رقم الغرفة أو رقم الحجز"
      />

      <form onSubmit={run} className="mb-6 flex gap-2">
        <input
          className="input max-w-lg"
          placeholder="اكتب رقم هاتف أو اسم أو رقم غرفة أو رقم حجز…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          autoFocus
        />
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? "جارٍ البحث…" : "بحث"}
        </button>
      </form>

      {empty && (
        <div className="card p-10 text-center text-slate-400">
          لا توجد نتائج لـ &quot;{q}&quot;.
        </div>
      )}

      {results && results.bookings.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 text-sm font-semibold text-slate-700">
            الحجوزات ({results.bookings.length})
          </h2>
          <div className="space-y-2">
            {results.bookings.map((b) => (
              <div key={b.id} className="card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-slate-800">
                      {b.customerName}{" "}
                      <span className="text-xs text-slate-400">
                        {b.customerPhone}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {b.bookingNumber} · {b.locationName} · غرفة {b.roomNumber} ·{" "}
                      {formatDate(b.startDate)} → {formatDate(b.endDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">
                      {formatCurrency(b.totalAmount)}
                    </span>
                    <StatusBadge value={b.bookingType} />
                    <StatusBadge value={b.bookingStatus} />
                    <StatusBadge value={b.paymentStatus} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {results && results.customers.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 text-sm font-semibold text-slate-700">
            العملاء ({results.customers.length})
          </h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {results.customers.map((c) => (
              <div key={c.id} className="card p-4">
                <p className="font-medium text-slate-800">{c.name}</p>
                <p className="text-sm text-slate-500">{c.phone}</p>
                {c.nationalId && (
                  <p className="text-xs text-slate-400">الرقم المدني: {c.nationalId}</p>
                )}
                <p className="mt-1 text-xs text-slate-400">
                  {c.bookingCount} حجز
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {results && results.rooms.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold text-slate-700">
            الغرف ({results.rooms.length})
          </h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {results.rooms.map((r) => (
              <div key={r.id} className="card flex items-center justify-between p-4">
                <div>
                  <p className="font-medium text-slate-800">{r.roomNumber}</p>
                  <p className="text-xs text-slate-500">{r.locationName}</p>
                </div>
                <StatusBadge value={r.status} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
