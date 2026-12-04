import { useEffect, useState } from "react";
import { ToastContext } from "./toast";

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);

  function showToast(message, type = "success") {
    setToast({ message, type });
  }

  function hideToast() {
    setToast(null);
  }

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timer = setTimeout(() => setToast(null), 3500);

    return () => clearTimeout(timer);
  }, [toast]);

  const success = toast?.type === "success";

  return (
    <ToastContext.Provider value={{ showToast, hideToast }}>
      {children}

      {toast && (
        <div className="fixed right-4 top-4 z-[100] w-full max-w-sm">
          <div
            className={`flex items-start gap-3 rounded-xl border p-4 shadow-lg ${
              success
                ? "border-emerald-200 bg-emerald-50"
                : "border-rose-200 bg-rose-50"
            }`}
          >
            <span
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${
                success ? "bg-emerald-500" : "bg-rose-500"
              }`}
            >
              {success ? "✓" : "!"}
            </span>

            <div className="flex-1">
              <h3
                className={`font-semibold ${
                  success ? "text-emerald-800" : "text-rose-800"
                }`}
              >
                {success ? "Berhasil" : "Gagal"}
              </h3>
              <p
                className={`mt-1 text-sm ${
                  success ? "text-emerald-700" : "text-rose-700"
                }`}
              >
                {toast.message}
              </p>
            </div>

            <button
              type="button"
              onClick={hideToast}
              className={`text-sm ${
                success
                  ? "text-emerald-500 hover:text-emerald-700"
                  : "text-rose-500 hover:text-rose-700"
              }`}
              aria-label="Tutup notifikasi"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}
