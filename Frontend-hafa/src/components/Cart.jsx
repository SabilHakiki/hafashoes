import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";
import { useToast } from "../hooks/useToast";
import { formatCurrency } from "../utils/format";
import LoadingScreen from "./LoadingScreen";

export default function Cart() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  function loadCart() {
    setLoading(true);
    setError("");

    api
      .get("/cart")
      .then((response) => setItems(response.data.data))
      .catch(() => setError("Gagal memuat keranjang."))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadCart();
  }, []);

  async function updateQuantity(item, quantity) {
    if (quantity < 1) {
      return;
    }

    setBusyId(item.id);
    try {
      await api.put(`/cart/${item.id}`, { quantity });
      loadCart();
    } catch (requestError) {
      showToast(
        requestError.response?.data?.message || "Gagal memperbarui jumlah.",
        "error",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function removeItem(item) {
    setBusyId(item.id);
    try {
      await api.delete(`/cart/${item.id}`);
      setItems((current) => current.filter((row) => row.id !== item.id));
      showToast("Item dihapus dari keranjang.");
    } catch {
      showToast("Gagal menghapus item.", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function clearCart() {
    try {
      await api.delete("/cart");
      setItems([]);
      showToast("Keranjang dikosongkan.");
    } catch {
      showToast("Gagal mengosongkan keranjang.", "error");
    }
  }

  const total = items.reduce((sum, item) => sum + Number(item.subtotal), 0);

  if (loading) {
    return <LoadingScreen label="Memuat keranjang..." />;
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Keranjang</h1>
          <p className="mt-1 text-sm text-slate-500">
            Periksa item sebelum melanjutkan ke checkout.
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-sm font-medium text-rose-600 hover:text-rose-700"
          >
            Kosongkan keranjang
          </button>
        )}
      </div>

      {error && (
        <p className="mt-6 rounded-lg bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </p>
      )}

      {items.length === 0 && !error ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="font-semibold text-slate-800">Keranjang masih kosong</p>
          <p className="mt-1 text-sm text-slate-500">
            Yuk cari produk favoritmu terlebih dahulu.
          </p>
          <Link
            to="/"
            className="mt-5 inline-block rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
          >
            Belanja sekarang
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
              >
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>

                <div className="min-w-0 flex-1">
                  <Link
                    to={`/products/${item.slug}`}
                    className="font-semibold text-slate-900 hover:underline"
                  >
                    {item.name}
                  </Link>
                  <p className="mt-1 text-sm text-slate-500">
                    {formatCurrency(item.price)} / item
                  </p>

                  <div className="mt-3 flex items-center gap-2">
                    <div className="flex items-center rounded-lg border border-slate-300">
                      <button
                        type="button"
                        disabled={busyId === item.id || item.quantity <= 1}
                        onClick={() => updateQuantity(item, item.quantity - 1)}
                        className="px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      >
                        −
                      </button>
                      <span className="min-w-8 px-2 text-center text-sm">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={busyId === item.id || item.quantity >= item.stock}
                        onClick={() => updateQuantity(item, item.quantity + 1)}
                        className="px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item)}
                      disabled={busyId === item.id}
                      className="text-sm font-medium text-rose-600 hover:text-rose-700 disabled:opacity-50"
                    >
                      Hapus
                    </button>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-sm text-slate-500">Subtotal</p>
                  <p className="font-bold text-slate-900">
                    {formatCurrency(item.subtotal)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-slate-900">Ringkasan</h2>
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-slate-500">Total item</span>
              <span className="font-medium text-slate-900">
                {items.reduce((sum, item) => sum + item.quantity, 0)}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-sm">
              <span className="text-slate-500">Subtotal</span>
              <span className="font-semibold text-slate-900">
                {formatCurrency(total)}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Ongkir dihitung di halaman checkout.
            </p>

            <button
              type="button"
              onClick={() => navigate("/checkout")}
              className="mt-5 w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
            >
              Lanjut ke checkout
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
