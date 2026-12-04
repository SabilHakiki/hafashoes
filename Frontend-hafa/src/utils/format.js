export function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

export function formatDate(value) {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function statusClasses(status) {
  switch (status) {
    case "Selesai":
      return "bg-emerald-100 text-emerald-700";
    case "Sedang Dikirim":
      return "bg-blue-100 text-blue-700";
    case "Dalam Proses":
      return "bg-amber-100 text-amber-700";
    case "Gagal":
      return "bg-rose-100 text-rose-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

export const ORDER_STATUSES = [
  "Menunggu Konfirmasi",
  "Dalam Proses",
  "Sedang Dikirim",
  "Selesai",
  "Gagal",
];

export const PAYMENT_STATUSES = [
  { value: "pending", label: "Belum dibayar" },
  { value: "waiting_confirmation", label: "Menunggu verifikasi" },
  { value: "paid", label: "Lunas" },
  { value: "failed", label: "Gagal" },
];

export function paymentStatusLabel(status) {
  return (
    PAYMENT_STATUSES.find((item) => item.value === status)?.label ??
    "Belum dibayar"
  );
}

export function paymentStatusClasses(status) {
  switch (status) {
    case "paid":
      return "bg-emerald-100 text-emerald-700";
    case "waiting_confirmation":
      return "bg-amber-100 text-amber-700";
    case "failed":
      return "bg-rose-100 text-rose-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}
