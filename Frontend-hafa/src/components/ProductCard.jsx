import { Link } from "react-router-dom";
import { formatCurrency } from "../utils/format";

export default function ProductCard({ product }) {
  const soldOut = product.stock <= 0;

  return (
    <Link
      to={`/products/${product.slug}`}
      className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative aspect-square overflow-hidden bg-slate-100">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            Tidak ada gambar
          </div>
        )}

        {soldOut && (
          <span className="absolute left-3 top-3 rounded-full bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white">
            Stok habis
          </span>
        )}
      </div>

      <div className="p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
          {product.category?.name ?? "Tanpa kategori"}
        </p>
        <h3 className="mt-1 truncate font-semibold text-slate-900">
          {product.name}
        </h3>
        <div className="mt-2 flex items-center justify-between">
          <p className="font-bold text-slate-900">
            {formatCurrency(product.price)}
          </p>
          <p className="text-xs text-slate-500">Stok {product.stock}</p>
        </div>
      </div>
    </Link>
  );
}
