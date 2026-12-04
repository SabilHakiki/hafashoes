import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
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

const STATUSES = [
  "Menunggu Konfirmasi",
  "Dalam Proses",
  "Sedang Dikirim",
  "Selesai",
  "Gagal",
];

export default function AdminOrderDetail() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [tracking, setTracking] = useState(null);

  async function handleDownloadInvoice() {
    setDownloading(true);

    try {
      const response = await api.get(`/orders/${id}/invoice`, {
        responseType: "blob",
      });
      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Invoice-${order.order_number}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      showToast("Gagal mengunduh invoice.", "error");
    } finally {
      setDownloading(false);
    }
  }

  function loadOrder() {
    setLoading(true);
    api
      .get(`/admin/orders/${id}`)
      .then((response) => {
        const data = response.data.data;
        setOrder(data);
        setStatus(data.status);
        setTrackingNumber(data.tracking_number || "");
      })
      .catch(() => setError("Gagal memuat detail pesanan."))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    api
      .get(`/orders/${id}/tracking`)
      .then((response) => setTracking(response.data.data))
      .catch(() => setTracking(null));
  }, [id, order?.status, order?.tracking_number, order?.paid_at]);

  async function handleUpdate(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const response = await api.put(`/admin/orders/${id}/status`, {
        status,
        tracking_number: trackingNumber || null,
      });
      setOrder(response.data.data);
      showToast("Status pesanan berhasil diperbarui.");
    } catch (requestError) {
      const message =
        requestError.response?.data?.message || "Gagal memperbarui status.";
      setError(message);
      showToast(message, "error");
    } finally {
      setSaving(false);
    }
  }

  async function handlePayment(paymentStatus) {
    setPaymentSaving(true);
    setError("");

    try {
      const response = await api.put(`/admin/orders/${id}/payment`, {
        payment_status: paymentStatus,
      });
      setOrder(response.data.data);
      showToast("Status pembayaran berhasil diperbarui.");
    } catch (requestError) {
      const message =
        requestError.response?.data?.message ||
        "Gagal memperbarui status pembayaran.";
      setError(message);
      showToast(message, "error");
    } finally {
      setPaymentSaving(false);
    }
  }

  if (loading) {
    return <LoadingScreen label="Memuat detail pesanan..." />;
  }

  if (!order) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <p className="font-semibold text-rose-800">{error}</p>
        <Link to="/admin/orders" className="mt-3 inline-block text-sm font-semibold text-rose-700 underline">
          Kembali ke pesanan masuk
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link to="/admin/orders" className="text-sm font-medium text-slate-500 hover:text-slate-900">
        ← Kembali ke pesanan masuk
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {order.order_number}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {order.customer_name} · {formatDate(order.ordered_at)}
          </p>
        </div>
        <span
          className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${statusClasses(
            order.status,
          )}`}
        >
          {order.status}
        </span>
        <button
          type="button"
          onClick={handleDownloadInvoice}
          disabled={downloading}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          {downloading ? "Menyiapkan..." : "Unduh invoice"}
        </button>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-slate-900">Item pesanan</h2>
            <div className="mt-4 space-y-4">
              {order.items?.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <div className="h-14 w-14 overflow-hidden rounded-lg bg-slate-100">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.product_name}
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-slate-900">
                      {item.product_name}
                    </p>
                    <p className="text-sm text-slate-500">
                      {item.quantity} × {formatCurrency(item.price)}
                    </p>
                  </div>
                  <p className="font-semibold text-slate-900">
                    {formatCurrency(item.subtotal)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-slate-900">Pengiriman</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div>
                <dt className="text-slate-500">Alamat</dt>
                <dd className="text-slate-900">{order.shipping_address}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Kota tujuan</dt>
                <dd className="text-slate-900">
                  {[order.destination_city, order.destination_province]
                    .filter(Boolean)
                    .join(", ") || "-"}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Kurir / layanan</dt>
                <dd className="text-slate-900">
                  {order.courier} / {order.service || "-"}
                  {order.shipping_etd ? ` (estimasi ${order.shipping_etd})` : ""}
                </dd>
              </div>
              {order.courier_user && (
                <div>
                  <dt className="text-slate-500">Akun kurir</dt>
                  <dd className="text-slate-900">{order.courier_user.name}</dd>
                </div>
              )}
              <div>
                <dt className="text-slate-500">No. resi</dt>
                <dd className="text-slate-900">
                  {order.tracking_number || "Belum tersedia"}
                </dd>
              </div>
            </dl>
          </section>

          {order.courier !== "toko" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-semibold text-slate-900">Pelacakan</h2>
                <span className="text-xs text-slate-400">
                  {tracking?.provider === "api" ? "RajaOngkir" : "Riwayat lokal"}
                </span>
              </div>

              {tracking?.manifest?.length ? (
                <ol className="mt-4 space-y-3">
                  {tracking.manifest.map((entry, index) => (
                    <li key={`${entry.time}-${index}`} className="flex gap-3 text-sm">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-slate-900" />
                      <div>
                        <p className="font-medium text-slate-900">
                          {entry.description}
                        </p>
                        <p className="text-xs text-slate-500">
                          {entry.time || "-"}
                          {entry.location ? ` · ${entry.location}` : ""}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-3 text-sm text-slate-500">
                  Belum ada riwayat pelacakan.
                </p>
              )}
            </section>
          )}
        </div>

        <aside className="h-fit space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-slate-900">Ringkasan</h2>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Metode bayar</span>
                <span className="font-medium text-slate-900">
                  {order.payment_method}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Status bayar</span>
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${paymentStatusClasses(
                    order.payment_status,
                  )}`}
                >
                  {paymentStatusLabel(order.payment_status)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span className="font-medium text-slate-900">
                  {formatCurrency(order.total_price)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Ongkir</span>
                <span className="font-medium text-slate-900">
                  {formatCurrency(order.shipping_cost)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base">
                <span className="font-semibold text-slate-900">Grand total</span>
                <span className="font-bold text-slate-900">
                  {formatCurrency(order.grand_total)}
                </span>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-slate-900">Verifikasi pembayaran</h2>

            {order.payment_method === "Transfer" ? (
              order.payment_proof_url ? (
                <a
                  href={order.payment_proof_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 block overflow-hidden rounded-xl border border-slate-200"
                >
                  <img
                    src={order.payment_proof_url}
                    alt="Bukti transfer"
                    className="max-h-56 w-full object-contain"
                  />
                  <span className="block bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
                    Buka bukti transfer
                  </span>
                </a>
              ) : (
                <p className="mt-3 text-sm text-slate-400">
                  Belum ada bukti transfer yang diunggah.
                </p>
              )
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                {order.payment_method === "Midtrans"
                  ? `Transaksi Midtrans: ${order.midtrans_transaction_status || "belum dimulai"}.`
                  : "Metode COD tidak memerlukan bukti transfer."}
              </p>
            )}

            {order.payment_method !== "COD" ? (
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handlePayment("paid")}
                  disabled={paymentSaving || order.payment_status === "paid"}
                  className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
                >
                  Tandai lunas
                </button>
                <button
                  type="button"
                  onClick={() => handlePayment("failed")}
                  disabled={paymentSaving || order.payment_status === "failed"}
                  className="rounded-lg border border-rose-300 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
                >
                  Tandai gagal
                </button>
              </div>
            ) : (
              <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-700">
                Metode COD — pembayaran dikonfirmasi saat pesanan selesai.
              </p>
            )}
          </section>

          <form onSubmit={handleUpdate} className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-slate-900">Ubah status</h2>

            {error && (
              <p className="mt-3 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">
                {error}
              </p>
            )}

            <label className="mt-3 block text-sm font-medium text-slate-700">
              Status
            </label>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
            >
              {STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <label className="mt-3 block text-sm font-medium text-slate-700">
              No. resi
            </label>
            <input
              value={trackingNumber}
              onChange={(event) => setTrackingNumber(event.target.value)}
              placeholder="Opsional"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
            />

            <button
              type="submit"
              disabled={saving}
              className="mt-4 w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan status"}
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
