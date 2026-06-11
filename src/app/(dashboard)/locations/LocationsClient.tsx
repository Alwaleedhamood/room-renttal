"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";
import { apiClient } from "@/lib/client";

type LocationRow = {
  id: string;
  name: string;
  roomCount: number;
  available: number;
  booked: number;
};

export function LocationsClient({ initial }: { initial: LocationRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<LocationRow | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditing(null);
    setName("");
    setError("");
    setOpen(true);
  }

  function openEdit(loc: LocationRow) {
    setEditing(loc);
    setName(loc.name);
    setError("");
    setOpen(true);
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      if (editing) {
        await apiClient.patch(`/api/locations/${editing.id}`, { name });
      } else {
        await apiClient.post("/api/locations", { name });
      }
      setOpen(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function remove(loc: LocationRow) {
    if (
      !confirm(
        `حذف الموقع "${loc.name}"؟ سيتم حذف ${loc.roomCount} غرفة والبيانات المرتبطة بها.`
      )
    )
      return;
    try {
      await apiClient.delete(`/api/locations/${loc.id}`);
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to delete");
    }
  }

  return (
    <div>
      <PageHeader
        title="المواقع"
        subtitle="إدارة مواقع التأجير"
        action={
          <button onClick={openCreate} className="btn-primary">
            + إضافة موقع
          </button>
        }
      />

      {initial.length === 0 ? (
        <div className="card p-10 text-center text-slate-500">
          لا توجد مواقع بعد. أضف أول موقع للبدء.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {initial.map((loc) => (
            <div key={loc.id} className="card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-slate-800">
                    {loc.name}
                  </h3>
                  <p className="text-sm text-slate-500">
                    {loc.roomCount} غرفة
                  </p>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEdit(loc)}
                    className="btn-ghost px-2 py-1 text-xs"
                  >
                    تعديل
                  </button>
                  <button
                    onClick={() => remove(loc)}
                    className="px-2 py-1 text-xs font-medium text-red-600 hover:underline"
                  >
                    حذف
                  </button>
                </div>
              </div>
              <div className="mt-4 flex gap-4 text-sm">
                <span className="text-green-600">{loc.available} متاحة</span>
                <span className="text-amber-600">{loc.booked} محجوزة</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "تعديل الموقع" : "إضافة موقع"}
        size="sm"
      >
        <div className="space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}
          <div>
            <label className="label">اسم الموقع</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: مسقط"
              autoFocus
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
