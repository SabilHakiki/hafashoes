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
import { loadSnap } from "../utils/midtrans";
import LoadingScreen from "./LoadingScreen";

const COURIER_LABELS = {
  toko: "Pengiriman Toko",
  pos: "POS Indonesia",
  jne: "JNE",
};

export default function OrderDetail() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [proofFile, setProofFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [mockPayment, setMockPayment] = useState(false);
  const [tracking, setTracking] = useState(null);
  const [downloading, setDownloading] = useState(false);

  function refreshOrder() {
    return api
      .get(`/orders/${id}`)
      .then((response) => setOrder(response.data.data))
      .catch(() => setError("Pesanan tidak ditemukan."));
  }

  useEffect(() => {
    setLoading(true);
    refreshOrder().finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    api
      .get(`/orders/${id}/tracking`)
      .then((response) => setTracking(response.data.data))
      .catch(() => setTracking(null));
  }, [id, order?.status, order?.tracking_number, order?.paid_at]);

  async function handleUploadProof(event) {
    event.preventDefault();

    if (!proofFile) {
      showToast("Pilih file bukti transfer terlebih dahulu.", "error");
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append("proof", proofFile);

    try {
      const response = await api.post(`/orders/${id}/payment-proof`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setOrder(response.data.data);
      setProofFile(null);
      showToast("Bukti transfer diunggah. Menunggu verifikasi admin.");
    } catch (requestError) {
      showToast(
        requestError.response?.data?.message ||
          "Gagal mengunggah bukti transfer.",
        "error",
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleMidtransPay() {
    setPaying(true);

    try {
      const response = await api.post(`/orders/${id}/midtrans/token`);
      const data = response.data.data;

      if (data.mock) {
        setMockPayment(true);
        showToast("Midtrans belum dikonfigurasi. Gunakan simulasi pembayaran.");
        return;
      }

      await loadSnap(data.client_key, data.is_production);

      window.snap.pay(data.token, {
        onSuccess: () => {
          showToast("Pembayaran Midtrans berhasil.");
          refreshOrder();
        },
        onPending: () => {
          showToast("Pembayaran Midtrans menunggu penyelesaian.");
          refreshOrder();
        },
        onError: () => {
          showToast("Pembayaran Midtrans gagal.", "error");
          refreshOrder();
        },
        onClose: () => {
          showToast("Jendela pembayaran ditutup.", "error");
        },
      });
    } catch (requestError) {
      showToast(
        requestError.response?.data?.message || "Gagal memulai pembayaran Midtrans.",
        "error",
      );
    } finally {
      setPaying(false);
    }
  }

  async function handleSimulate(result) {
    setPaying(true);

    try {
      const response = await api.post(`/orders/${id}/midtrans/simulate`, { result });
      setOrder(response.data.data);
      showToast("Simulasi pembayaran diperbarui.");
    } catch (requestError) {
      showToast(
        requestError.response?.data?.message || "Gagal mensimulasikan pembayaran.",
        "error",
      );
    } finally {
      setPaying(false);
    }
  }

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

  if (loading) {
    return <LoadingScreen label="Memuat detail pesanan..." />;
  }

  if (error || !order) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <p className="font-semibold text-rose-800">{error}</p>
        <Link to="/orders" className="mt-3 inline-block text-sm font-semibold text-rose-700 underline">
          Kembali ke pesanan
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link to="/orders" className="text-sm font-medium text-slate-500 hover:text-slate-900">
        ← Kembali ke pesanan
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {order.order_number}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Dibuat {formatDate(order.ordered_at)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadInvoice}
            disabled={downloading}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {downloading ? "Menyiapkan..." : "Unduh invoice"}
          </button>
          <span
            className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${statusClasses(
              order.status,
            )}`}
          >
            {order.status}
          </span>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-slate-900">Item pesanan</h2>

            <div className="mt-4 space-y-4">
              {order.items?.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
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
              {(order.destination_city || order.destination_province) && (
                <div>
                  <dt className="text-slate-500">Kota tujuan</dt>
                  <dd className="text-slate-900">
                    {[order.destination_city, order.destination_province]
                      .filter(Boolean)
                      .join(", ")}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-slate-500">Kurir / layanan</dt>
                <dd className="text-slate-900">
                  {COURIER_LABELS[order.courier] || order.courier} /{" "}
                  {order.service || "-"}
                  {order.shipping_etd ? ` (estimasi ${order.shipping_etd})` : ""}
                </dd>
              </div>
              {order.courier_user && (
                <div>
                  <dt className="text-slate-500">Kurir</dt>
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
                <h2 className="font-semibold text-slate-900">Pelacakan pengiriman</h2>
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

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold text-slate-900">Pembayaran</h2>
            <span
              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${paymentStatusClasses(
                order.payment_status,
              )}`}
            >
              {paymentStatusLabel(order.payment_status)}
            </span>
          </div>

          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Metode</span>
              <span className="font-medium text-slate-900">
                {order.payment_method}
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

          {order.payment_method === "Transfer" && (
            <div className="mt-5 border-t border-slate-200 pt-4">
              <p className="text-sm font-semibold text-slate-900">
                Transfer bank
              </p>
              <div className="mt-2 rounded-xl bg-slate-50 p-3 text-sm">
                <p className="text-slate-500">Bank BCA</p>
                <p className="font-bold tracking-wide text-slate-900">
                  1234567890
                </p>
                <p className="text-xs text-slate-500">a.n. HafaShoes</p>
              </div>

              {order.payment_proof_url && (
                <a
                  href={order.payment_proof_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 block overflow-hidden rounded-xl border border-slate-200"
                >
                  <img
                    src={order.payment_proof_url}
                    alt="Bukti transfer"
                    className="max-h-48 w-full object-contain"
                  />
                  <span className="block bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
                    Lihat bukti transfer
                  </span>
                </a>
              )}

              {order.payment_status === "paid" ? (
                <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">
                  Pembayaran sudah diverifikasi admin.
                </p>
              ) : (
                <form onSubmit={handleUploadProof} className="mt-3 space-y-2">
                  <label className="block text-xs font-medium text-slate-600">
                    Upload bukti transfer
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) =>
                      setProofFile(event.target.files?.[0] ?? null)
                    }
                    className="block w-full rounded-lg border border-slate-300 p-2 text-xs file:mr-3 file:rounded-md file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                  />
                  <button
                    type="submit"
                    disabled={uploading || !proofFile}
                    className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
                  >
                    {uploading ? "Mengunggah..." : "Kirim bukti transfer"}
                  </button>
                </form>
              )}
            </div>
          )}

          {order.payment_method === "Midtrans" && (
            <div className="mt-5 border-t border-slate-200 pt-4">
              {order.payment_status === "paid" ? (
                <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">
                  Pembayaran Midtrans sudah lunas.
                </p>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleMidtransPay}
                    disabled={paying}
                    className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
                  >
                    {paying ? "Memproses..." : "Bayar dengan Midtrans"}
                  </button>

                  {mockPayment && (
                    <div className="mt-3 rounded-xl border border-dashed border-blue-300 bg-blue-50 p-3">
                      <p className="text-xs font-semibold text-blue-800">
                        Mode simulasi (tanpa kunci API)
                      </p>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => handleSimulate("success")}
                          disabled={paying}
                          className="rounded-md bg-emerald-600 px-2 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
                        >
                          Berhasil
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSimulate("pending")}
                          disabled={paying}
                          className="rounded-md bg-amber-500 px-2 py-1.5 text-xs font-semibold text-white hover:bg-amber-400 disabled:opacity-60"
                        >
                          Tertunda
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSimulate("failure")}
                          disabled={paying}
                          className="rounded-md bg-rose-600 px-2 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-60"
                        >
                          Gagal
                        </button>
                      </div>
                    </div>
                  )}

                  {order.midtrans_transaction_status && (
                    <p className="mt-3 text-xs text-slate-500">
                      Status transaksi: {order.midtrans_transaction_status}
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          {order.payment_method === "COD" && (
            <p className="mt-5 rounded-lg bg-amber-50 p-3 text-xs text-amber-700">
              Pembayaran dilakukan saat pesanan diterima (COD).
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
