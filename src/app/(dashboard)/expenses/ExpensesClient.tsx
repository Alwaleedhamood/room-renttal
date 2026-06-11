"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";
import { apiClient } from "@/lib/client";
import { formatCurrency, formatDate, label, toDateInputValue } from "@/lib/utils";

const CATEGORIES = [
  "ELECTRICITY",
  "WATER",
  "INTERNET",
  "MAINTENANCE",
  "CLEANING",
  "FURNITURE",
  "SALARIES",
  "SUPPLIES",
  "OTHER",
] as const;

type Expense = {
  id: string;
  title: string;
  category: string;
  amount: number;
  expenseDate: string;
  locationId: string | null;
  locationName: string | null;
  roomId: string | null;
  roomNumber: string | null;
  notes: string | null;
};

export function ExpensesClient({
  initial,
  locations,
  rooms,
}: {
  initial: Expense[];
  locations: { id: string; name: string }[];
  rooms: { id: string; label: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [filterCategory, setFilterCategory] = useState("");
  const [filterLocation, setFilterLocation] = useState("");

  const today = toDateInputValue(new Date());
  const [form, setForm] = useState({
    title: "",
    category: "ELECTRICITY",
    amount: "",
    expenseDate: today,
    locationId: "",
    roomId: "",
    notes: "",
  });

  const filtered = useMemo(
    () =>
      initial.filter(
        (e) =>
          (!filterCategory || e.category === filterCategory) &&
          (!filterLocation || e.locationId === filterLocation)
      ),
    [initial, filterCategory, filterLocation]
  );

  const total = filtered.reduce((s, e) => s + e.amount, 0);

  function openCreate() {
    setEditing(null);
    setForm({
      title: "",
      category: "ELECTRICITY",
      amount: "",
      expenseDate: today,
      locationId: "",
      roomId: "",
      notes: "",
    });
    setError("");
    setOpen(true);
  }

  function openEdit(e: Expense) {
    setEditing(e);
    setForm({
      title: e.title,
      category: e.category,
      amount: String(e.amount),
      expenseDate: toDateInputValue(e.expenseDate),
      locationId: e.locationId ?? "",
      roomId: e.roomId ?? "",
      notes: e.notes ?? "",
    });
    setError("");
    setOpen(true);
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      const payload = {
        title: form.title,
        category: form.category,
        amount: Number(form.amount),
        expenseDate: form.expenseDate,
        locationId: form.locationId,
        roomId: form.roomId,
        notes: form.notes,
      };
      if (editing) {
        await apiClient.patch(`/api/expenses/${editing.id}`, payload);
      } else {
        await apiClient.post("/api/expenses", payload);
      }
      setOpen(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "فشل الحفظ");
    } finally {
      setSaving(false);
    }
  }

  async function remove(e: Expense) {
    if (!confirm(`حذف المصروف "${e.title}"؟`)) return;
    try {
      await apiClient.delete(`/api/expenses/${e.id}`);
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "فشل الحذف");
    }
  }

  return (
    <div>
      <PageHeader
        title="المصروفات"
        subtitle="تسجيل ومتابعة مصروفات النشاط"
        action={
          <button onClick={openCreate} className="btn-primary">
            + إضافة مصروف
          </button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select
          className="input max-w-xs"
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
        >
          <option value="">كل الفئات</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {label(c)}
            </option>
          ))}
        </select>
        <select
          className="input max-w-xs"
          value={filterLocation}
          onChange={(e) => setFilterLocation(e.target.value)}
        >
          <option value="">كل المواقع</option>
          {locations.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
        <div className="ms-auto rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white">
          الإجمالي: {formatCurrency(total)}
        </div>
      </div>

      <div className="table-wrap">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">العنوان</th>
              <th className="th">الفئة</th>
              <th className="th">الموقع</th>
              <th className="th">الغرفة</th>
              <th className="th">التاريخ</th>
              <th className="th">المبلغ</th>
              <th className="th text-end">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td className="td text-center text-slate-400" colSpan={7}>
                  لا توجد مصروفات.
                </td>
              </tr>
            ) : (
              filtered.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50">
                  <td className="td font-medium text-slate-800">{e.title}</td>
                  <td className="td">{label(e.category)}</td>
                  <td className="td">{e.locationName ?? "—"}</td>
                  <td className="td">{e.roomNumber ?? "—"}</td>
                  <td className="td">{formatDate(e.expenseDate)}</td>
                  <td className="td font-medium">{formatCurrency(e.amount)}</td>
                  <td className="td text-end">
                    <button
                      onClick={() => openEdit(e)}
                      className="btn-ghost px-2 py-1 text-xs"
                    >
                      تعديل
                    </button>
                    <button
                      onClick={() => remove(e)}
                      className="px-2 py-1 text-xs font-medium text-red-600 hover:underline"
                    >
                      حذف
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "تعديل المصروف" : "إضافة مصروف"}
      >
        <div className="space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">العنوان</label>
              <input
                className="input"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div>
              <label className="label">الفئة</label>
              <select
                className="input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {label(c)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">المبلغ (ر.ع.)</label>
              <input
                type="number"
                step="0.001"
                className="input"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
            <div>
              <label className="label">التاريخ</label>
              <input
                type="date"
                className="input"
                value={form.expenseDate}
                onChange={(e) =>
                  setForm({ ...form, expenseDate: e.target.value })
                }
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">الموقع (اختياري)</label>
              <select
                className="input"
                value={form.locationId}
                onChange={(e) =>
                  setForm({ ...form, locationId: e.target.value })
                }
              >
                <option value="">—</option>
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">الغرفة (اختياري)</label>
              <select
                className="input"
                value={form.roomId}
                onChange={(e) => setForm({ ...form, roomId: e.target.value })}
              >
                <option value="">—</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="label">ملاحظات</label>
            <textarea
              className="input"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setOpen(false)} className="btn-secondary">
              إلغاء
            </button>
            <button onClick={save} disabled={saving} className="btn-primary">
              {saving ? "جارٍ الحفظ…" : "حفظ"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
