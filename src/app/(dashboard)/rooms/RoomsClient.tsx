"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";
import { apiClient } from "@/lib/client";
import { formatCurrency } from "@/lib/utils";

type Room = {
  id: string;
  roomNumber: string;
  locationId: string;
  locationName: string;
  dailyPrice: number;
  weeklyPrice: number;
  monthlyPrice: number;
  description: string | null;
  status: "AVAILABLE" | "BOOKED" | "MAINTENANCE";
};

type Location = { id: string; name: string };

const EMPTY = {
  roomNumber: "",
  locationId: "",
  dailyPrice: "",
  weeklyPrice: "",
  monthlyPrice: "",
  description: "",
  status: "AVAILABLE" as Room["status"],
};

const NEW_LOCATION = "__new__";

export function RoomsClient({
  initial,
  locations,
}: {
  initial: Room[];
  locations: Location[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Room | null>(null);
  const [form, setForm] = useState({ ...EMPTY });
  const [newLocationName, setNewLocationName] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [filterLocation, setFilterLocation] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const filtered = useMemo(
    () =>
      initial.filter(
        (r) =>
          (!filterLocation || r.locationId === filterLocation) &&
          (!filterStatus || r.status === filterStatus)
      ),
    [initial, filterLocation, filterStatus]
  );

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY, locationId: locations[0]?.id ?? NEW_LOCATION });
    setNewLocationName("");
    setError("");
    setOpen(true);
  }

  function openEdit(room: Room) {
    setEditing(room);
    setForm({
      roomNumber: room.roomNumber,
      locationId: room.locationId,
      dailyPrice: String(room.dailyPrice),
      weeklyPrice: String(room.weeklyPrice),
      monthlyPrice: String(room.monthlyPrice),
      description: room.description ?? "",
      status: room.status,
    });
    setError("");
    setOpen(true);
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      let locationId = form.locationId;

      // Create the new location on the fly if requested.
      if (locationId === NEW_LOCATION) {
        const name = newLocationName.trim();
        if (!name) {
          setError("أدخل اسماً للموقع الجديد");
          setSaving(false);
          return;
        }
        const created = await apiClient.post<{ id: string }>("/api/locations", {
          name,
        });
        locationId = created.id;
      }

      const payload = {
        roomNumber: form.roomNumber,
        locationId,
        dailyPrice: Number(form.dailyPrice),
        weeklyPrice: Number(form.weeklyPrice),
        monthlyPrice: Number(form.monthlyPrice),
        description: form.description,
        status: form.status,
      };
      if (editing) {
        await apiClient.patch(`/api/rooms/${editing.id}`, payload);
      } else {
        await apiClient.post("/api/rooms", payload);
      }
      setOpen(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "فشل الحفظ");
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(room: Room, status: Room["status"]) {
    try {
      await apiClient.patch(`/api/rooms/${room.id}`, { status });
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "فشل تحديث الحالة");
    }
  }

  async function remove(room: Room) {
    if (!confirm(`حذف الغرفة ${room.roomNumber} (${room.locationName})؟`)) return;
    try {
      await apiClient.delete(`/api/rooms/${room.id}`);
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "فشل الحذف");
    }
  }

  return (
    <div>
      <PageHeader
        title="الغرف"
        subtitle="إدارة الغرف والأسعار والتوفّر"
        action={
          <button onClick={openCreate} className="btn-primary">
            + إضافة غرفة
          </button>
        }
      />

      <div className="mb-4 flex flex-wrap gap-3">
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
        <select
          className="input max-w-xs"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="">كل الحالات</option>
          <option value="AVAILABLE">متاحة</option>
          <option value="BOOKED">محجوزة</option>
          <option value="MAINTENANCE">صيانة</option>
        </select>
      </div>

      <div className="table-wrap">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">الغرفة</th>
              <th className="th">الموقع</th>
              <th className="th">يومي</th>
              <th className="th">أسبوعي</th>
              <th className="th">شهري</th>
              <th className="th">الحالة</th>
              <th className="th text-end">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td className="td text-center text-slate-400" colSpan={7}>
                  لا توجد غرف.
                </td>
              </tr>
            ) : (
              filtered.map((room) => (
                <tr key={room.id} className="hover:bg-slate-50">
                  <td className="td font-medium text-slate-800">
                    {room.roomNumber}
                  </td>
                  <td className="td">{room.locationName}</td>
                  <td className="td">{formatCurrency(room.dailyPrice)}</td>
                  <td className="td">{formatCurrency(room.weeklyPrice)}</td>
                  <td className="td">{formatCurrency(room.monthlyPrice)}</td>
                  <td className="td">
                    <select
                      value={room.status}
                      onChange={(e) =>
                        changeStatus(room, e.target.value as Room["status"])
                      }
                      className="rounded-md border border-slate-200 bg-transparent px-1 py-0.5 text-xs"
                    >
                      <option value="AVAILABLE">متاحة</option>
                      <option value="BOOKED">محجوزة</option>
                      <option value="MAINTENANCE">صيانة</option>
                    </select>
                  </td>
                  <td className="td text-end">
                    <button
                      onClick={() => openEdit(room)}
                      className="btn-ghost px-2 py-1 text-xs"
                    >
                      تعديل
                    </button>
                    <button
                      onClick={() => remove(room)}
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
        title={editing ? "تعديل الغرفة" : "إضافة غرفة"}
      >
        <div className="space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">رقم الغرفة</label>
              <input
                className="input"
                value={form.roomNumber}
                onChange={(e) =>
                  setForm({ ...form, roomNumber: e.target.value })
                }
                placeholder="101"
              />
            </div>
            <div>
              <label className="label">الموقع</label>
              <select
                className="input"
                value={form.locationId}
                onChange={(e) =>
                  setForm({ ...form, locationId: e.target.value })
                }
              >
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
                <option value={NEW_LOCATION}>+ موقع جديد…</option>
              </select>
            </div>
          </div>
          {form.locationId === NEW_LOCATION && (
            <div>
              <label className="label">اسم الموقع الجديد</label>
              <input
                className="input"
                value={newLocationName}
                onChange={(e) => setNewLocationName(e.target.value)}
                placeholder="مثال: بركاء"
                autoFocus
              />
            </div>
          )}
          <p className="-mb-1 text-xs text-slate-500">
            الأسعار اختيارية كقيم افتراضية مقترحة. يمكن للموظف إدخال أي سعر عند
            إنشاء الحجز.
          </p>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label">يومي (ر.ع.)</label>
              <input
                type="number"
                step="0.001"
                className="input"
                placeholder="0"
                value={form.dailyPrice}
                onChange={(e) =>
                  setForm({ ...form, dailyPrice: e.target.value })
                }
              />
            </div>
            <div>
              <label className="label">أسبوعي (ر.ع.)</label>
              <input
                type="number"
                step="0.001"
                className="input"
                placeholder="0"
                value={form.weeklyPrice}
                onChange={(e) =>
                  setForm({ ...form, weeklyPrice: e.target.value })
                }
              />
            </div>
            <div>
              <label className="label">شهري (ر.ع.)</label>
              <input
                type="number"
                step="0.001"
                className="input"
                placeholder="0"
                value={form.monthlyPrice}
                onChange={(e) =>
                  setForm({ ...form, monthlyPrice: e.target.value })
                }
              />
            </div>
          </div>
          <div>
            <label className="label">الوصف</label>
            <textarea
              className="input"
              rows={2}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </div>
          <div>
            <label className="label">الحالة</label>
            <select
              className="input"
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as Room["status"] })
              }
            >
              <option value="AVAILABLE">متاحة</option>
              <option value="BOOKED">محجوزة</option>
              <option value="MAINTENANCE">صيانة</option>
            </select>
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
