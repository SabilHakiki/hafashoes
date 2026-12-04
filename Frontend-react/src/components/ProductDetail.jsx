import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../api";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { formatCurrency } from "../utils/format";
import LoadingScreen from "./LoadingScreen";

export default function ProductDetail() {
  const { slug } = useParams();
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    api
      .get(`/public/products/${slug}`)
      .then((response) => {
        setProduct(response.data.data);
        setQuantity(1);
      })
      .catch(() => setError("Produk tidak ditemukan."))
      .finally(() => setLoading(false));
  }, [slug]);

  async function handleAddToCart() {
    if (!currentUser) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }

    setAdding(true);

    try {
      await api.post("/cart", {
        product_id: product.id,
        quantity,
      });
      showToast("Produk berhasil ditambahkan ke keranjang.");
    } catch (requestError) {
      showToast(
        requestError.response?.data?.message || "Gagal menambahkan ke keranjang.",
        "error",
      );
    } finally {
      setAdding(false);
    }
  }

  if (loading) {
    return <LoadingScreen label="Memuat produk..." />;
  }

  if (error || !product) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <p className="font-semibold text-rose-800">{error || "Produk tidak ditemukan."}</p>
        <Link to="/" className="mt-4 inline-block text-sm font-semibold text-rose-700 underline">
          Kembali ke katalog
        </Link>
      </div>
    );
  }

  const soldOut = product.stock <= 0;

  return (
    <div>
      <Link to="/" className="text-sm font-medium text-slate-500 hover:text-slate-900">
        ← Kembali ke katalog
      </Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="aspect-square w-full object-cover"
            />
          ) : (
            <div className="flex aspect-square items-center justify-center text-sm text-slate-400">
              Tidak ada gambar
            </div>
          )}
        </div>

        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">
            {product.category?.name ?? "Tanpa kategori"}
          </p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900">
            {product.name}
          </h1>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {formatCurrency(product.price)}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Stok tersedia: {product.stock}
          </p>

          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {product.description || "Belum ada deskripsi produk."}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-lg border border-slate-300 bg-white">
              <button
                type="button"
                onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                disabled={soldOut}
                className="px-3 py-2 text-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40"
              >
                −
              </button>
              <input
                type="number"
                min="1"
                max={product.stock}
                value={quantity}
                onChange={(event) =>
                  setQuantity(
                    Math.min(
                      product.stock,
                      Math.max(1, Number(event.target.value) || 1),
                    ),
                  )
                }
                disabled={soldOut}
                className="w-14 border-x border-slate-200 px-2 py-2 text-center text-sm outline-none"
              />
              <button
                type="button"
                onClick={() =>
                  setQuantity((current) => Math.min(product.stock, current + 1))
                }
                disabled={soldOut}
                className="px-3 py-2 text-lg text-slate-600 hover:bg-slate-100 disabled:opacity-40"
              >
                +
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={soldOut || adding}
              className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {soldOut
                ? "Stok habis"
                : adding
                  ? "Menambahkan..."
                  : "Tambah ke keranjang"}
            </button>

            <Link
              to="/cart"
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Lihat keranjang
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
