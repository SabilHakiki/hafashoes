import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api";
import { useToast } from "../hooks/useToast";
import LoadingScreen from "./LoadingScreen";

const emptyForm = {
  name: "",
  category_id: "",
  description: "",
  price: "",
  stock: "",
  is_active: true,
};

export default function ProductForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState(emptyForm);
  const [categories, setCategories] = useState([]);
  const [currentImage, setCurrentImage] = useState(null);
  const [image, setImage] = useState(null);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        if (editing) {
          const [productResponse, categoryResponse] = await Promise.all([
            api.get(`/admin/products/${id}`),
            api.get("/admin/categories"),
          ]);

          const product = productResponse.data.data;
          setForm({
            name: product.name,
            category_id: product.category?.id ?? "",
            description: product.description ?? "",
            price: product.price,
            stock: product.stock,
            is_active: product.is_active,
          });
          setCurrentImage(product.image_url);
          setCategories(categoryResponse.data.data);
        } else {
          const categoryResponse = await api.get("/admin/categories");
          setCategories(categoryResponse.data.data);
        }
      } catch {
        setError("Gagal memuat data produk.");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [editing, id]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setErrors({});

    const data = new FormData();
    data.append("name", form.name);
    data.append("category_id", form.category_id || "");
    data.append("description", form.description);
    data.append("price", form.price);
    data.append("stock", form.stock);
    data.append("is_active", form.is_active ? "1" : "0");
    if (image) {
      data.append("image", image);
    }

    try {
      if (editing) {
        data.append("_method", "PUT");
        await api.post(`/admin/products/${id}`, data);
        showToast("Produk berhasil diperbarui.");
      } else {
        await api.post("/admin/products", data);
        showToast("Produk berhasil ditambahkan.");
      }

      navigate("/admin/products");
    } catch (requestError) {
      if (requestError.response?.status === 422) {
        setErrors(requestError.response.data.errors || {});
      } else {
        setError(
          requestError.response?.data?.message || "Gagal menyimpan produk.",
        );
      }
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10";

  if (loading) {
    return <LoadingScreen label="Menyiapkan form produk..." />;
  }

  const preview = image ? URL.createObjectURL(image) : currentImage;

  return (
    <div className="max-w-3xl">
      <Link
        to="/admin/products"
        className="text-sm font-medium text-slate-500 hover:text-slate-900"
      >
        ← Kembali ke daftar produk
      </Link>

      <h1 className="mt-3 text-2xl font-bold text-slate-900">
        {editing ? "Edit Produk" : "Tambah Produk"}
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Lengkapi data produk. Gambar akan disimpan di folder publik.
      </p>

      {error && (
        <p className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Nama produk
          </label>
          <input
            value={form.name}
            onChange={(event) => update("name", event.target.value)}
            required
            className={inputClass}
          />
          {errors.name?.[0] && (
            <p className="mt-1 text-xs text-rose-600">{errors.name[0]}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Kategori
            </label>
            <select
              value={form.category_id}
              onChange={(event) => update("category_id", event.target.value)}
              className={inputClass}
            >
              <option value="">Tanpa kategori</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {errors.category_id?.[0] && (
              <p className="mt-1 text-xs text-rose-600">
                {errors.category_id[0]}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Harga (IDR)
            </label>
            <input
              type="number"
              min="0"
              value={form.price}
              onChange={(event) => update("price", event.target.value)}
              required
              className={inputClass}
            />
            {errors.price?.[0] && (
              <p className="mt-1 text-xs text-rose-600">{errors.price[0]}</p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Stok
            </label>
            <input
              type="number"
              min="0"
              value={form.stock}
              onChange={(event) => update("stock", event.target.value)}
              required
              className={inputClass}
            />
            {errors.stock?.[0] && (
              <p className="mt-1 text-xs text-rose-600">{errors.stock[0]}</p>
            )}
          </div>

          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(event) => update("is_active", event.target.checked)}
                className="h-4 w-4 accent-slate-900"
              />
              Tampilkan produk di katalog
            </label>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Deskripsi
          </label>
          <textarea
            value={form.description}
            onChange={(event) => update("description", event.target.value)}
            rows={5}
            className={inputClass}
          />
          {errors.description?.[0] && (
            <p className="mt-1 text-xs text-rose-600">
              {errors.description[0]}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Gambar produk
          </label>

          {preview && (
            <div className="mb-3 h-32 w-32 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <img
                src={preview}
                alt="Preview produk"
                className="h-full w-full object-cover"
              />
            </div>
          )}

          <input
            type="file"
            accept="image/*"
            onChange={(event) => setImage(event.target.files?.[0] || null)}
            className="block w-full text-sm text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-900 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-slate-700"
          />
          {errors.image?.[0] && (
            <p className="mt-1 text-xs text-rose-600">{errors.image[0]}</p>
          )}
        </div>

        <div className="flex gap-3 border-t border-slate-200 pt-5">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : "Simpan produk"}
          </button>
          <Link
            to="/admin/products"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Batal
          </Link>
        </div>
      </form>
    </div>
  );
}
