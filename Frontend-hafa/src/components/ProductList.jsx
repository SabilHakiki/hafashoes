import { useEffect, useState } from "react";
import api from "../api";
import Pagination from "./Pagination";
import ProductCard from "./ProductCard";

export default function ProductList() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("latest");
  const [page, setPage] = useState(1);

  useEffect(() => {
    api
      .get("/public/categories")
      .then((response) => setCategories(response.data.data))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    api
      .get("/public/products", {
        params: {
          search: search || undefined,
          category: category || undefined,
          sort,
          page,
        },
      })
      .then((response) => {
        if (!active) return;
        setProducts(response.data.data);
        setMeta(response.data.meta);
      })
      .catch(() => {
        if (active) setError("Gagal memuat produk. Pastikan backend Laravel berjalan.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, category, sort, page]);

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function handleCategory(slug) {
    setCategory(slug);
    setPage(1);
  }

  return (
    <div>
      <div className="rounded-2xl bg-slate-900 px-6 py-10 text-white sm:px-10">
        <p className="text-sm font-semibold uppercase tracking-wider text-slate-400">
          HafaShoes
        </p>
        <h1 className="mt-2 max-w-2xl text-3xl font-black tracking-tight sm:text-4xl">
          Sepatu, sandal, dan tas pilihan untuk setiap langkah.
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-slate-300">
          Cari produk favoritmu, masukkan ke keranjang, lalu checkout dengan
          mudah.
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <form onSubmit={handleSearch} className="flex flex-1 gap-2">
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Cari nama atau deskripsi produk..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10"
          />
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
          >
            Cari
          </button>
        </form>

        <select
          value={sort}
          onChange={(event) => {
            setSort(event.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
        >
          <option value="latest">Terbaru</option>
          <option value="price_asc">Harga termurah</option>
          <option value="price_desc">Harga tertinggi</option>
          <option value="name_asc">Nama A-Z</option>
        </select>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => handleCategory("")}
          className={`rounded-full px-3 py-1.5 text-sm font-medium ${
            category === ""
              ? "bg-slate-900 text-white"
              : "border border-slate-300 bg-white text-slate-600 hover:bg-slate-100"
          }`}
        >
          Semua
        </button>
        {categories.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleCategory(item.slug)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              category === item.slug
                ? "bg-slate-900 text-white"
                : "border border-slate-300 bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            {item.name} ({item.products_count ?? 0})
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-6 rounded-lg bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </p>
      )}

      {loading ? (
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="h-72 animate-pulse rounded-2xl bg-slate-200"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="font-semibold text-slate-800">Produk tidak ditemukan</p>
          <p className="mt-1 text-sm text-slate-500">
            Coba kata kunci atau kategori lain.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      <Pagination meta={meta} onPageChange={setPage} />
    </div>
  );
}
