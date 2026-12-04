import { useEffect, useMemo, useState } from "react";
import api from "../api";
import { formatCurrency } from "../utils/format";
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

function formatDay(value) {
  if (!value) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
  }).format(new Date(`${value}T00:00:00`));
}

function defaultPeriod() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const toInput = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
      date.getDate(),
    ).padStart(2, "0")}`;

  return { start: toInput(start), end: toInput(now) };
}

export default function AdminReports() {
  const [startDate, setStartDate] = useState(() => defaultPeriod().start);
  const [endDate, setEndDate] = useState(() => defaultPeriod().end);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    api
      .get("/admin/reports", {
        params: {
          start_date: startDate || undefined,
          end_date: endDate || undefined,
        },
      })
      .then((response) => {
        if (active) setReport(response.data);
      })
      .catch(() => {
        if (active) setError("Gagal memuat laporan penjualan.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [startDate, endDate]);

  const maxDailyRevenue = useMemo(() => {
    if (!report?.daily?.length) return 0;

    return Math.max(...report.daily.map((item) => Number(item.revenue) || 0));
  }, [report]);

  if (loading && !report) {
    return <LoadingScreen label="Menyiapkan laporan..." />;
  }

  const summary = report?.summary;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Laporan Penjualan</h1>
          <p className="mt-1 text-sm text-slate-500">
            Rekap pesanan dan pendapatan pada periode yang dipilih.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-white"
        >
          Cetak laporan
        </button>
      </div>

      <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label className="block text-xs font-medium text-slate-600">
            Tanggal mulai
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
          />
        </div>

        <div className="flex-1">
          <label className="block text-xs font-medium text-slate-600">
            Tanggal akhir
          </label>
          <input
            type="date"
            value={endDate}
            min={startDate}
            onChange={(event) => setEndDate(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            const next = defaultPeriod();
            setStartDate(next.start);
            setEndDate(next.end);
          }}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Bulan ini
        </button>
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </p>
      )}

      {summary && (
        <>
          <p className="mt-4 text-xs font-medium uppercase tracking-wide text-slate-400">
            Periode {formatDay(report.period.start_date)} –{" "}
            {formatDay(report.period.end_date)}
          </p>

          <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Pendapatan selesai"
              value={formatCurrency(summary.revenue)}
              hint={`${summary.completed_orders} pesanan selesai`}
            />
            <StatCard
              label="Total pesanan"
              value={summary.total_orders}
              hint={`${summary.failed_orders} gagal`}
            />
            <StatCard
              label="Rata-rata transaksi"
              value={formatCurrency(summary.average_order_value)}
              hint="Dari pesanan selesai"
            />
            <StatCard
              label="Item terjual"
              value={summary.total_items}
              hint="Unit pada pesanan selesai"
            />
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_360px]">
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-semibold text-slate-900">
                Pendapatan harian
              </h2>

              <div className="mt-4 space-y-3">
                {report.daily.map((item) => (
                  <div key={item.date}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">
                        {formatDay(item.date)}
                      </span>
                      <span className="font-semibold text-slate-700">
                        {formatCurrency(item.revenue)}{" "}
                        <span className="font-normal text-slate-400">
                          · {item.orders} pesanan
                        </span>
                      </span>
                    </div>
                    <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-slate-900"
                        style={{
                          width: `${
                            maxDailyRevenue > 0
                              ? Math.max(
                                  (Number(item.revenue) / maxDailyRevenue) * 100,
                                  2,
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                ))}

                {report.daily.length === 0 && (
                  <p className="text-sm text-slate-400">
                    Belum ada transaksi pada periode ini.
                  </p>
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-semibold text-slate-900">Status pesanan</h2>

              <div className="mt-4 space-y-3">
                {report.status_breakdown.map((item) => (
                  <div
                    key={item.status}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="text-slate-600">{item.status}</span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {item.total}
                    </span>
                  </div>
                ))}

                {report.status_breakdown.length === 0 && (
                  <p className="text-sm text-slate-400">Belum ada pesanan.</p>
                )}
              </div>
            </section>
          </div>

          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-slate-900">Produk terlaris</h2>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="pb-2">Produk</th>
                    <th className="pb-2 text-right">Terjual</th>
                    <th className="pb-2 text-right">Pendapatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.top_products.map((item) => (
                    <tr key={item.product_name}>
                      <td className="py-2.5 font-medium text-slate-900">
                        {item.product_name}
                      </td>
                      <td className="py-2.5 text-right text-slate-600">
                        {item.quantity}
                      </td>
                      <td className="py-2.5 text-right font-medium text-slate-900">
                        {formatCurrency(item.revenue)}
                      </td>
                    </tr>
                  ))}

                  {report.top_products.length === 0 && (
                    <tr>
                      <td
                        colSpan="3"
                        className="py-6 text-center text-slate-400"
                      >
                        Belum ada produk terjual pada periode ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
