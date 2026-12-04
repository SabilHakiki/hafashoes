let snapPromise = null;

export function loadSnap(clientKey, isProduction = false) {
  if (window.snap) {
    return Promise.resolve(window.snap);
  }

  if (snapPromise) {
    return snapPromise;
  }

  snapPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = isProduction
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js";
    script.setAttribute("data-client-key", clientKey || "");
    script.onload = () => resolve(window.snap);
    script.onerror = () => {
      snapPromise = null;
      reject(new Error("Gagal memuat Midtrans Snap."));
    };
    document.body.appendChild(script);
  });

  return snapPromise;
}
