export default function Pagination({ meta, onPageChange }) {
  if (!meta || meta.last_page <= 1) {
    return null;
  }

  const current = meta.current_page;
  const last = meta.last_page;
  const pages = [];

  for (let page = Math.max(1, current - 2); page <= Math.min(last, current + 2); page++) {
    pages.push(page);
  }

  return (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-slate-500">
        Menampilkan {meta.from ?? 0}–{meta.to ?? 0} dari {meta.total} data
      </p>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={current <= 1}
          onClick={() => onPageChange(current - 1)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-white disabled:opacity-40"
        >
          Sebelumnya
        </button>

        {pages.map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            className={`h-9 w-9 rounded-lg text-sm font-medium ${
              page === current
                ? "bg-slate-900 text-white"
                : "border border-slate-300 text-slate-600 hover:bg-white"
            }`}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          disabled={current >= last}
          onClick={() => onPageChange(current + 1)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-white disabled:opacity-40"
        >
          Berikutnya
        </button>
      </div>
    </div>
  );
}
