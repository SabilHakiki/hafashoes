import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { formatCurrency } from "../utils/format";
import LoadingScreen from "./LoadingScreen";

const COURIERS = [
  { value: "toko", label: "Pengiriman Toko", etd: "1 hari" },
  { value: "pos", label: "POS Indonesia", etd: "2-4 hari" },
  { value: "jne", label: "JNE", etd: "2-3 hari" },
];

const FALLBACK_OPTIONS = {
  toko: [{ code: "TOKO", name: "Pengiriman Toko", cost: 0, etd: "1 hari" }],
  pos: [{ code: "POS-REG", name: "Pos Reguler", cost: 7000, etd: "2-4 hari" }],
  jne: [{ code: "JNE-CTC", name: "JNE CTC", cost: 12000, etd: "2-3 hari" }],
};

const PAYMENT_METHODS = [
  { value: "COD", label: "COD / Bayar di tempat" },
  { value: "Transfer", label: "Transfer bank manual" },
  { value: "Midtrans", label: "Midtrans (kartu / e-wallet)" },
];

export default function Checkout() {
  const { currentUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [shippingAddress, setShippingAddress] = useState(
    currentUser?.address || "",
  );
  const [courier, setCourier] = useState("jne");
  const [paymentMethod, setPaymentMethod] = useState("COD");

  const [cityQuery, setCityQuery] = useState("");
  const [cityOptions, setCityOptions] = useState([]);
  const [selectedCity, setSelectedCity] = useState(null);
  const [cityOpen, setCityOpen] = useState(false);
  const [cityLoading, setCityLoading] = useState(false);

  const [shippingOptions, setShippingOptions] = useState([]);
  const [selectedShipping, setSelectedShipping] = useState(null);
  const [shippingLoading, setShippingLoading] = useState(false);
  const [shippingMock, setShippingMock] = useState(false);

  useEffect(() => {
    api
      .get("/cart")
      .then((response) => setItems(response.data.data))
      .catch(() => setError("Gagal memuat keranjang."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const query = cityQuery.trim();

    if (query.length < 2) {
      setCityOptions([]);
      return undefined;
    }

    setCityLoading(true);
    const timer = setTimeout(() => {
      api
        .get("/shipping/cities", { params: { search: query } })
        .then((response) => setCityOptions(response.data.data ?? []))
        .catch(() => setCityOptions([]))
        .finally(() => setCityLoading(false));
    }, 300);

    return () => clearTimeout(timer);
  }, [cityQuery]);

  useEffect(() => {
    if (loading) {
      return;
    }

    const weight = Math.max(
      1000,
      items.reduce((sum, item) => sum + Number(item.quantity || 0), 0) * 1000,
    );

    setShippingLoading(true);
    api
      .get("/shipping/costs", {
        params: {
          courier,
          destination_city_id: selectedCity?.id,
          weight,
        },
      })
      .then((response) => {
        const options = response.data.data ?? [];
        setShippingMock(Boolean(response.data.mock));
        setShippingOptions(options);
        setSelectedShipping((current) => {
          const match = current && options.find((item) => item.code === current.code);
          return match || options[0] || null;
        });
      })
      .catch(() => {
        const options = FALLBACK_OPTIONS[courier] ?? [];
        setShippingMock(true);
        setShippingOptions(options);
        setSelectedShipping(options[0] ?? null);
      })
      .finally(() => setShippingLoading(false));
  }, [courier, selectedCity, items, loading]);

  const selectedCourier = useMemo(
    () => COURIERS.find((item) => item.value === courier) ?? COURIERS[0],
    [courier],
  );

  const subtotal = items.reduce((sum, item) => sum + Number(item.subtotal), 0);
  const shippingCost = selectedShipping?.cost ?? 0;
  const grandTotal = subtotal + shippingCost;

  function handleCourierChange(value) {
    setCourier(value);
    setSelectedShipping(null);
  }

  function handleCitySelect(city) {
    setSelectedCity(city);
    setCityQuery(city.label);
    setCityOpen(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const response = await api.post("/orders", {
        shipping_address: shippingAddress,
        courier,
        service: selectedShipping?.name || selectedShipping?.code || null,
        payment_method: paymentMethod,
        destination_city_id: selectedCity?.id || null,
        destination_city: selectedCity?.city_name || cityQuery.trim() || null,
        destination_province: selectedCity?.province || null,
      });

      showToast("Pesanan berhasil dibuat.");
      navigate(`/orders/${response.data.data.id}`);
    } catch (requestError) {
      const message =
        requestError.response?.data?.message ||
        "Gagal membuat pesanan. Periksa kembali data pengiriman.";
      setError(message);
      showToast(message, "error");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <LoadingScreen label="Menyiapkan checkout..." />;
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <p className="font-semibold text-slate-800">Keranjang masih kosong</p>
        <p className="mt-1 text-sm text-slate-500">
          Tambahkan produk terlebih dahulu sebelum checkout.
        </p>
        <Link
          to="/"
          className="mt-5 inline-block rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
        >
          Kembali ke katalog
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Checkout</h1>
      <p className="mt-1 text-sm text-slate-500">
        Lengkapi data pengiriman dan konfirmasi pesanan.
      </p>

      {error && (
        <p className="mt-4 rounded-lg bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-slate-900">Alamat pengiriman</h2>
            <textarea
              value={shippingAddress}
              onChange={(event) => setShippingAddress(event.target.value)}
              rows={3}
              required
              placeholder="Nama jalan, desa/kelurahan, kecamatan, kota, kode pos..."
              className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
            />

            <label className="mt-4 mb-1.5 block text-sm font-medium text-slate-700">
              Kota tujuan
            </label>
            <div className="relative">
              <input
                value={cityQuery}
                onChange={(event) => {
                  setCityQuery(event.target.value);
                  setSelectedCity(null);
                  setCityOpen(true);
                }}
                onFocus={() => setCityOpen(true)}
                placeholder="Ketik minimal 2 huruf, mis. Bandung"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
              />

              {cityOpen && cityQuery.trim().length >= 2 && (
                <div className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                  {cityLoading ? (
                    <p className="px-3 py-2 text-xs text-slate-500">Mencari kota...</p>
                  ) : cityOptions.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-slate-500">
                      Kota tidak ditemukan. Ongkir akan memakai tarif default.
                    </p>
                  ) : (
                    cityOptions.map((city) => (
                      <button
                        key={city.id}
                        type="button"
                        onClick={() => handleCitySelect(city)}
                        className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                      >
                        {city.label}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
            {selectedCity && (
              <p className="mt-1.5 text-xs text-emerald-600">
                Tujuan dipilih: {selectedCity.label}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-slate-900">Pengiriman</h2>

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {COURIERS.map((item) => (
                <label
                  key={item.value}
                  className={`cursor-pointer rounded-xl border p-3 text-sm ${
                    courier === item.value
                      ? "border-slate-900 bg-slate-50"
                      : "border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="courier"
                    value={item.value}
                    checked={courier === item.value}
                    onChange={() => handleCourierChange(item.value)}
                    className="mr-2 accent-slate-900"
                  />
                  <span className="font-medium text-slate-900">{item.label}</span>
                  <span className="mt-1 block text-xs text-slate-500">
                    Estimasi {item.etd}
                  </span>
                </label>
              ))}
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Layanan
              </label>
              {shippingLoading ? (
                <p className="text-sm text-slate-500">Menghitung ongkir...</p>
              ) : shippingOptions.length > 0 ? (
                <select
                  value={selectedShipping?.code || ""}
                  onChange={(event) =>
                    setSelectedShipping(
                      shippingOptions.find((item) => item.code === event.target.value) ??
                        null,
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-slate-900"
                >
                  {shippingOptions.map((option) => (
                    <option key={option.code} value={option.code}>
                      {option.name} — {formatCurrency(option.cost)} ({option.etd})
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-sm text-slate-500">Layanan belum tersedia.</p>
              )}

              {shippingMock && (
                <p className="mt-2 text-xs text-slate-400">
                  Tarif default dipakai karena integrasi RajaOngkir belum dikonfigurasi.
                </p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-slate-900">Pembayaran</h2>

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {PAYMENT_METHODS.map((item) => (
                <label
                  key={item.value}
                  className={`cursor-pointer rounded-xl border p-3 text-sm ${
                    paymentMethod === item.value
                      ? "border-slate-900 bg-slate-50"
                      : "border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    value={item.value}
                    checked={paymentMethod === item.value}
                    onChange={() => setPaymentMethod(item.value)}
                    className="mr-2 accent-slate-900"
                  />
                  <span className="font-medium text-slate-900">{item.label}</span>
                </label>
              ))}
            </div>

            <p className="mt-3 text-xs text-slate-400">
              Transfer manual diverifikasi admin. Midtrans memakai mode simulasi
              jika kunci API belum diisi.
            </p>
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-semibold text-slate-900">Ringkasan pesanan</h2>

          <div className="mt-4 space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-3 text-sm">
                <div>
                  <p className="font-medium text-slate-900">{item.name}</p>
                  <p className="text-xs text-slate-500">
                    {item.quantity} × {formatCurrency(item.price)}
                  </p>
                </div>
                <p className="font-semibold text-slate-900">
                  {formatCurrency(item.subtotal)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal</span>
              <span className="font-medium text-slate-900">
                {formatCurrency(subtotal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">
                Ongkir {selectedCourier ? `(${selectedCourier.label})` : ""}
              </span>
              <span className="font-medium text-slate-900">
                {formatCurrency(shippingCost)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base">
              <span className="font-semibold text-slate-900">Grand total</span>
              <span className="font-bold text-slate-900">
                {formatCurrency(grandTotal)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-5 w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
          >
            {submitting ? "Memproses..." : "Buat pesanan"}
          </button>
        </aside>
      </form>
    </div>
  );
}
