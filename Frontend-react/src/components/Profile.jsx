import { useState } from "react";
import api from "../api";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";

export default function Profile() {
  const { currentUser, checkAuth } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: currentUser?.name || "",
    phone: currentUser?.phone || "",
    address: currentUser?.address || "",
  });
  const [photo, setPhoto] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    const data = new FormData();
    data.append("name", form.name);
    data.append("phone", form.phone);
    data.append("address", form.address);
    if (photo) {
      data.append("photo", photo);
    }

    try {
      await api.post("/profile", data);
      await checkAuth();
      setPhoto(null);
      showToast("Profil berhasil diperbarui.");
    } catch (requestError) {
      const message =
        requestError.response?.data?.message || "Gagal memperbarui profil.";
      setError(message);
      showToast(message, "error");
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10";

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900">Profil</h1>
      <p className="mt-1 text-sm text-slate-500">
        Kelola data akun dan alamat pengiriman default.
      </p>

      {error && (
        <p className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 text-2xl font-black text-slate-400">
            {currentUser?.photo_url ? (
              <img
                src={currentUser.photo_url}
                alt={currentUser.name}
                className="h-full w-full object-cover"
              />
            ) : (
              currentUser?.name?.charAt(0)?.toUpperCase() || "U"
            )}
          </div>

          <div>
            <p className="font-semibold text-slate-900">{currentUser?.name}</p>
            <p className="text-sm text-slate-500">{currentUser?.email}</p>
            <p className="mt-1 inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-600">
              {currentUser?.role}
            </p>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Nama
          </label>
          <input
            value={form.name}
            onChange={(event) => update("name", event.target.value)}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            No. HP
          </label>
          <input
            value={form.phone}
            onChange={(event) => update("phone", event.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Alamat
          </label>
          <textarea
            value={form.address}
            onChange={(event) => update("address", event.target.value)}
            rows={3}
            className={inputClass}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Foto profil
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={(event) => setPhoto(event.target.files?.[0] || null)}
            className="block w-full text-sm text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-slate-700"
          />
          <p className="mt-1 text-xs text-slate-400">
            JPG, PNG, atau WEBP. Maksimal 4 MB.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
        >
          {saving ? "Menyimpan..." : "Simpan perubahan"}
        </button>
      </form>
    </div>
  );
}
