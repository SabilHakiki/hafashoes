import { useEffect, useState } from "react";
import api from "../api";
import { useToast } from "../hooks/useToast";
import LoadingScreen from "./LoadingScreen";

export default function AdminCategories() {
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function loadCategories() {
    setLoading(true);
    setError("");

    api
      .get("/admin/categories")
      .then((response) => setCategories(response.data.data))
      .catch(() => setError("Gagal memuat kategori."))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadCategories();
  }, []);

  async function handleCreate(event) {
    event.preventDefault();

    try {
      await api.post("/admin/categories", { name });
      setName("");
      showToast("Kategori berhasil ditambahkan.");
      loadCategories();
    } catch (requestError) {
      showToast(
        requestError.response?.data?.message || "Gagal menambahkan kategori.",
        "error",
      );
    }
  }

  async function handleUpdate(category) {
    try {
      await api.put(`/admin/categories/${category.id}`, {
        name: editingName,
      });
      setEditingId(null);
      setEditingName("");
      showToast("Kategori berhasil diperbarui.");
      loadCategories();
    } catch (requestError) {
      showToast(
        requestError.response?.data?.message || "Gagal memperbarui kategori.",
        "error",
      );
    }
  }

  async function handleDelete(category) {
    if (!window.confirm(`Hapus kategori "${category.name}"?`)) {
      return;
    }

    try {
      await api.delete(`/admin/categories/${category.id}`);
      showToast("Kategori berhasil dihapus.");
      loadCategories();
    } catch (requestError) {
      showToast(
        requestError.response?.data?.message || "Gagal menghapus kategori.",
        "error",
      );
    }
  }

  if (loading && categories.length === 0) {
    return <LoadingScreen label="Memuat kategori..." />;
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-slate-900">Kelola Kategori</h1>
      <p className="mt-1 text-sm text-slate-500">
        Kategori dipakai untuk mengelompokkan produk di katalog.
      </p>

      {error && (
        <p className="mt-4 rounded-lg bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </p>
      )}

      <form
        onSubmit={handleCreate}
        className="mt-6 flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row"
      >
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Nama kategori baru..."
          required
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
        />
        <button
          type="submit"
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
        >
          Tambah
        </button>
      </form>

      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
            <tr>
              <th className="px-4 py-3">Nama</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Produk</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {categories.map((category) => (
              <tr key={category.id}>
                <td className="px-4 py-3">
                  {editingId === category.id ? (
                    <input
                      value={editingName}
                      onChange={(event) => setEditingName(event.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm outline-none focus:border-slate-900"
                    />
                  ) : (
                    <span className="font-medium text-slate-900">
                      {category.name}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-500">{category.slug}</td>
                <td className="px-4 py-3 text-slate-600">
                  {category.products_count ?? 0}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    {editingId === category.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleUpdate(category)}
                          className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-700"
                        >
                          Simpan
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditingName("");
                          }}
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          Batal
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(category.id);
                            setEditingName(category.name);
                          }}
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(category)}
                          className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                        >
                          Hapus
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}

            {categories.length === 0 && (
              <tr>
                <td colSpan="4" className="px-4 py-10 text-center text-slate-400">
                  Belum ada kategori.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
