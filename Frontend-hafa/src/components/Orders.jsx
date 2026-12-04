import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import { formatCurrency, formatDate, statusClasses } from "../utils/format";
import LoadingScreen from "./LoadingScreen";
import Pagination from "./Pagination";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    api
      .get("/orders", { params: { page } })
      .then((response) => {
        if (!active) return;
        setOrders(response.data.data);
        setMeta(response.data.meta);
      })
      .catch(() => {
        if (active) setError("Gagal memuat pesanan.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page]);

  if (loading) {
    return <LoadingScreen label="Memuat pesanan..." />;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Pesanan Saya</h1>
      <p className="mt-1 text-sm text-slate-500">
        Riwayat dan status pesanan yang kamu buat.
      </p>

      {error && (
        <p className="mt-4 rounded-lg bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </p>
      )}

      {orders.length === 0 && !error ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="font-semibold text-slate-800">Belum ada pesanan</p>
          <p className="mt-1 text-sm text-slate-500">
            Pesanan yang kamu buat akan muncul di sini.
          </p>
          <Link
            to="/"
            className="mt-5 inline-block rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
          >
            Mulai belanja
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className="block rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-slate-300 hover:shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">
                    {order.order_number}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {formatDate(order.ordered_at)} · {order.items?.length ?? 0} item
                  </p>
                </div>

                <div className="text-right">
                  <span
                    className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${statusClasses(
                      order.status,
                    )}`}
                  >
                    {order.status}
                  </span>
                  <p className="mt-2 font-bold text-slate-900">
                    {formatCurrency(order.grand_total)}
                  </p>
                </div>
              </div>

              <p className="mt-3 line-clamp-1 text-sm text-slate-500">
                {order.shipping_address}
              </p>
            </Link>
          ))}
        </div>
      )}

      <Pagination meta={meta} onPageChange={setPage} />
    </div>
  );
}
