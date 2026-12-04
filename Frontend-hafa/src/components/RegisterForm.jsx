import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api";

export default function RegisterForm() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    password: "",
    password_confirmation: "",
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setErrors({});
    setLoading(true);

    try {
      await api.post("/register", form);
      navigate("/login", {
        state: { message: "Registrasi berhasil. Silakan login." },
      });
    } catch (requestError) {
      if (requestError.response?.status === 422) {
        setErrors(requestError.response.data.errors || {});
      } else {
        setError(
          requestError.response?.data?.message || "Registrasi gagal.",
        );
      }
    } finally {
      setLoading(false);
    }
  }

  function fieldError(field) {
    return errors[field]?.[0];
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10";

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <Link to="/" className="mb-6 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-sm font-black text-white">
            HS
          </span>
          <span className="text-lg font-black text-slate-900">HafaShoes</span>
        </Link>

        <h1 className="text-2xl font-bold text-slate-900">Daftar Akun</h1>
        <p className="mt-1 text-sm text-slate-500">
          Buat akun untuk mulai belanja di HafaShoes.
        </p>

        {error && (
          <p className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Nama lengkap
            </label>
            <input
              value={form.name}
              onChange={(event) => update("name", event.target.value)}
              required
              className={inputClass}
            />
            {fieldError("name") && (
              <p className="mt-1 text-xs text-rose-600">{fieldError("name")}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(event) => update("email", event.target.value)}
                required
                className={inputClass}
              />
              {fieldError("email") && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldError("email")}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                No. HP
              </label>
              <input
                value={form.phone}
                onChange={(event) => update("phone", event.target.value)}
                className={inputClass}
              />
              {fieldError("phone") && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldError("phone")}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Alamat
            </label>
            <textarea
              value={form.address}
              onChange={(event) => update("address", event.target.value)}
              rows={2}
              className={inputClass}
            />
            {fieldError("address") && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldError("address")}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                type="password"
                value={form.password}
                onChange={(event) => update("password", event.target.value)}
                required
                className={inputClass}
              />
              {fieldError("password") && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldError("password")}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Konfirmasi password
              </label>
              <input
                type="password"
                value={form.password_confirmation}
                onChange={(event) =>
                  update("password_confirmation", event.target.value)
                }
                required
                className={inputClass}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
          >
            {loading ? "Mendaftarkan..." : "Daftar"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          Sudah punya akun?{" "}
          <Link to="/login" className="font-semibold text-slate-900">
            Masuk
          </Link>
        </p>
      </div>
    </div>
  );
}
