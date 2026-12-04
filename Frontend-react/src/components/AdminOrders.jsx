import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import {
  formatCurrency,
  formatDate,
  paymentStatusClasses,
  paymentStatusLabel,
  statusClasses,
} from "../utils/format";
import LoadingScreen from "./LoadingScreen";
import Pagination from "./Pagination";

const STATUSES = [
  "Menunggu Konfirmasi",
  "Dalam Proses",
  "Sedang Dikirim",
  "Selesai",
  "Gagal",
];

const PAYMENT_FILTERS = [
  { value: "pending", label: "Belum dibayar" },
  { value: "waiting_confirmation", label: "Menunggu verifikasi" },
  { value: "paid", label: "Lunas" },
  { value: "failed", label: "Gagal" },
];

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    api
      .get("/admin/orders", {
        params: {
          page,
          status: status || undefined,
          payment_status: paymentStatus || undefined,
          search: search || undefined,
        },
      })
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
  }, [page, status, paymentStatus, search]);

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  if (loading && orders.length === 0) {
    return <LoadingScreen label="Memuat pesanan masuk..." />;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Pesanan Masuk</h1>
      <p className="mt-1 text-sm text-slate-500">
        Kelola status dan nomor resi pesanan pelanggan.
      </p>

      <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <form onSubmit={handleSearch} className="flex flex-1 gap-2">
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Cari no. pesanan atau nama pelanggan..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
          />
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
          >
            Cari
          </button>
        </form>

        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
        >
          <option value="">Semua status</option>
          {STATUSES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <select
          value={paymentStatus}
          onChange={(event) => {
            setPaymentStatus(event.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
        >
          <option value="">Semua pembayaran</option>
          {PAYMENT_FILTERS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
            <tr>
              <th className="px-4 py-3">No. pesanan</th>
              <th className="px-4 py-3">Pelanggan</th>
              <th className="px-4 py-3">Tanggal</th>
              <th className="px-4 py-3">Grand total</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Pembayaran</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((order) => (
              <tr key={order.id}>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {order.order_number}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {order.customer_name}
                </td>
                <td className="px-4 py-3 text-slate-500">
                  {formatDate(order.ordered_at)}
                </td>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {formatCurrency(order.grand_total)}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${statusClasses(
                      order.status,
                    )}`}
                  >
                    {order.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${paymentStatusClasses(
                      order.payment_status,
                    )}`}
                  >
                    {paymentStatusLabel(order.payment_status)}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    to={`/admin/orders/${order.id}`}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Detail
                  </Link>
                </td>
              </tr>
            ))}

            {orders.length === 0 && (
              <tr>
                <td colSpan="7" className="px-4 py-10 text-center text-slate-400">
                  Belum ada pesanan.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination meta={meta} onPageChange={setPage} />
    </div>
  );
}
