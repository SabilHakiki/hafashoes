import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import { formatCurrency, formatDate, statusClasses } from "../utils/format";
import LoadingScreen from "./LoadingScreen";

function StatCard({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-black text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/dashboard")
      .then((response) => setData(response.data))
      .catch(() => setError("Gagal memuat dashboard."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <LoadingScreen label="Memuat dashboard..." />;
  }

  if (error || !data) {
    return (
      <p className="rounded-lg bg-rose-50 p-4 text-sm text-rose-700">{error}</p>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Dashboard Admin</h1>
      <p className="mt-1 text-sm text-slate-500">
        Ringkasan performa toko HafaShoes.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Pendapatan selesai"
          value={formatCurrency(data.revenue)}
          hint="Dari pesanan berstatus Selesai"
        />
        <StatCard
          label="Total pesanan"
          value={data.orders_count}
          hint={`${data.pending_orders_count} menunggu konfirmasi`}
        />
        <StatCard
          label="Produk aktif"
          value={`${data.active_products_count} / ${data.products_count}`}
          hint={`${data.categories_count} kategori`}
        />
        <StatCard
          label="Pelanggan"
          value={data.users_count}
          hint="Akun dengan role user"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_380px]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Pesanan terbaru</h2>
            <Link
              to="/admin/orders"
              className="text-sm font-medium text-slate-500 hover:text-slate-900"
            >
              Lihat semua
            </Link>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="pb-2">No. pesanan</th>
                  <th className="pb-2">Pelanggan</th>
                  <th className="pb-2">Tanggal</th>
                  <th className="pb-2">Total</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recent_orders.map((order) => (
                  <tr key={order.id}>
                    <td className="py-2.5 font-medium text-slate-900">
                      <Link
                        to={`/admin/orders/${order.id}`}
                        className="hover:underline"
                      >
                        {order.order_number}
                      </Link>
                    </td>
                    <td className="py-2.5 text-slate-600">
                      {order.customer_name}
                    </td>
                    <td className="py-2.5 text-slate-500">
                      {formatDate(order.ordered_at)}
                    </td>
                    <td className="py-2.5 font-medium text-slate-900">
                      {formatCurrency(order.grand_total)}
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${statusClasses(
                          order.status,
                        )}`}
                      >
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}

                {data.recent_orders.length === 0 && (
                  <tr>
                    <td colSpan="5" className="py-6 text-center text-slate-400">
                      Belum ada pesanan.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Stok menipis</h2>
            <Link
              to="/admin/products"
              className="text-sm font-medium text-slate-500 hover:text-slate-900"
            >
              Kelola
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {data.low_stock_products.map((product) => (
              <div key={product.id} className="flex items-center gap-3">
                <div className="h-10 w-10 overflow-hidden rounded-lg bg-slate-100">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {product.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    Sisa {product.stock} unit
                  </p>
                </div>
              </div>
            ))}

            {data.low_stock_products.length === 0 && (
              <p className="text-sm text-slate-400">Semua stok aman.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
