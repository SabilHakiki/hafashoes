import { useEffect, useState } from "react";
import api from "../api";
import { useToast } from "../hooks/useToast";
import {
  formatCurrency,
  formatDate,
  paymentStatusClasses,
  paymentStatusLabel,
  statusClasses,
} from "../utils/format";
import LoadingScreen from "./LoadingScreen";
import Pagination from "./Pagination";

const TABS = [
  { value: "active", label: "Tugas Aktif" },
  { value: "available", label: "Siap Diambil" },
  { value: "history", label: "Riwayat" },
];

const COURIER_STATUSES = ["Sedang Dikirim", "Selesai", "Gagal"];

function TabButton({ active, children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg px-3 py-2 text-sm font-semibold ${
        active
          ? "bg-slate-900 text-white"
          : "border border-slate-300 text-slate-600 hover:bg-slate-50"
      }`}
    >
      {children}
    </button>
  );
}

export default function CourierOrders() {
  const { showToast } = useToast();

  const [tab, setTab] = useState("active");
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [manageId, setManageId] = useState(null);
  const [statusValue, setStatusValue] = useState("Sedang Dikirim");
  const [trackingValue, setTrackingValue] = useState("");
  const [actingId, setActingId] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    api
      .get("/courier/orders", {
        params: {
          page,
          tab,
          search: search || undefined,
        },
      })
      .then((response) => {
        if (!active) return;
        setOrders(response.data.data);
        setMeta(response.data.meta);
      })
      .catch(() => {
        if (active) setError("Gagal memuat daftar pengiriman.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tab, page, search, reloadKey]);

  function reload() {
    setManageId(null);
    setReloadKey((value) => value + 1);
  }

  function handleTabChange(nextTab) {
    setTab(nextTab);
    setPage(1);
    setManageId(null);
  }

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function handleTake(order) {
    setActingId(order.id);

    try {
      await api.post(`/courier/orders/${order.id}/take`);
      showToast(`Pesanan ${order.order_number} berhasil diambil.`);
      setTab("active");
      setPage(1);
      reload();
    } catch (requestError) {
      showToast(
        requestError.response?.data?.message || "Gagal mengambil pesanan.",
        "error",
      );
    } finally {
      setActingId(null);
    }
  }

  function openManage(order) {
    setManageId(order.id);
    setStatusValue(
      COURIER_STATUSES.includes(order.status) ? order.status : "Sedang Dikirim",
    );
    setTrackingValue(order.tracking_number || "");
  }

  async function handleUpdateStatus(event, order) {
    event.preventDefault();
    setActingId(order.id);

    try {
      await api.put(`/courier/orders/${order.id}/status`, {
        status: statusValue,
        tracking_number: trackingValue || null,
      });
      showToast(`Status pesanan ${order.order_number} berhasil diperbarui.`);
      reload();
    } catch (requestError) {
      showToast(
        requestError.response?.data?.message || "Gagal memperbarui status.",
        "error",
      );
    } finally {
      setActingId(null);
    }
  }

  if (loading && orders.length === 0) {
    return <LoadingScreen label="Memuat daftar pengiriman..." />;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Pengiriman Kurir</h1>
      <p className="mt-1 text-sm text-slate-500">
        Ambil pesanan yang siap dikirim, lalu perbarui status dan nomor resi.
      </p>

      <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap gap-2">
          {TABS.map((item) => (
            <TabButton
              key={item.value}
              active={tab === item.value}
              onClick={() => handleTabChange(item.value)}
            >
              {item.label}
            </TabButton>
          ))}
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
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
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-5 space-y-4">
        {orders.map((order) => (
          <article
            key={order.id}
            className="rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900">
                  {order.order_number}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {order.customer_name} · {formatDate(order.ordered_at)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusClasses(
                    order.status,
                  )}`}
                >
                  {order.status}
                </span>
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${paymentStatusClasses(
                    order.payment_status,
                  )}`}
                >
                  {paymentStatusLabel(order.payment_status)}
                </span>
              </div>
            </div>

            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <p className="text-slate-500">Alamat pengiriman</p>
                <p className="mt-0.5 font-medium text-slate-900">
                  {order.shipping_address}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-slate-500">Total diterima</p>
                <p className="mt-0.5 font-bold text-slate-900">
                  {formatCurrency(order.grand_total)}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {order.payment_method} · {order.items?.length ?? 0} item
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
              {tab === "available" && (
                <button
                  type="button"
                  onClick={() => handleTake(order)}
                  disabled={actingId === order.id}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
                >
                  {actingId === order.id ? "Mengambil..." : "Ambil pesanan"}
                </button>
              )}

              {tab === "active" && (
                <button
                  type="button"
                  onClick={() =>
                    manageId === order.id ? setManageId(null) : openManage(order)
                  }
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {manageId === order.id ? "Tutup" : "Kelola pengiriman"}
                </button>
              )}

              {order.tracking_number && (
                <span className="text-sm text-slate-500">
                  Resi: <strong>{order.tracking_number}</strong>
                </span>
              )}
            </div>

            {manageId === order.id && tab === "active" && (
              <form
                onSubmit={(event) => handleUpdateStatus(event, order)}
                className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
              >
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Status
                  </label>
                  <select
                    value={statusValue}
                    onChange={(event) => setStatusValue(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                  >
                    {COURIER_STATUSES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    No. resi
                  </label>
                  <input
                    value={trackingValue}
                    onChange={(event) => setTrackingValue(event.target.value)}
                    placeholder="Opsional"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                  />
                </div>

                <button
                  type="submit"
                  disabled={actingId === order.id}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
                >
                  {actingId === order.id ? "Menyimpan..." : "Simpan"}
                </button>
              </form>
            )}
          </article>
        ))}

        {orders.length === 0 && !loading && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="font-semibold text-slate-700">
              Belum ada pesanan pada tab ini.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Pesanan baru akan muncul otomatis setelah admin memprosesnya.
            </p>
          </div>
        )}
      </div>

      <Pagination meta={meta} onPageChange={setPage} />
    </div>
  );
}
