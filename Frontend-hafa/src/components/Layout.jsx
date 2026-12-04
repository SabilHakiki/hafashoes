import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import NotificationBell from "./NotificationBell";

export default function Layout() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = currentUser?.role === "admin";
  const isKurir = currentUser?.role === "kurir";

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  const itemClass = ({ isActive }) =>
    isActive
      ? "rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
      : "rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white";

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="flex items-center gap-4 border-b border-slate-800 bg-slate-900 px-4 py-3 text-white">
        <NavLink to="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-sm font-black text-slate-900">
            HS
          </span>
          <span className="text-lg font-black tracking-tight">HafaShoes</span>
        </NavLink>

        <div className="ml-auto flex items-center gap-3">
          <NotificationBell />
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold">{currentUser?.name}</p>
            <p className="text-xs capitalize text-slate-400">
              {currentUser?.role}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg bg-rose-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-rose-500"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-61px)]">
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-900 p-4 md:flex">
          <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Belanja
          </p>
          <nav className="flex flex-col gap-1">
            <NavLink to="/" end className={itemClass}>
              Katalog Produk
            </NavLink>
            <NavLink to="/cart" className={itemClass}>
              Keranjang
            </NavLink>
            <NavLink to="/orders" className={itemClass}>
              Pesanan Saya
            </NavLink>
            <NavLink to="/profile" className={itemClass}>
              Profil
            </NavLink>
          </nav>

          {isAdmin && (
            <>
              <p className="mb-2 mt-6 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Admin
              </p>
              <nav className="flex flex-col gap-1">
                <NavLink to="/dashboard" className={itemClass}>
                  Dashboard
                </NavLink>
                <NavLink to="/admin/reports" className={itemClass}>
                  Laporan
                </NavLink>
                <NavLink to="/admin/products" className={itemClass}>
                  Produk
                </NavLink>
                <NavLink to="/admin/categories" className={itemClass}>
                  Kategori
                </NavLink>
                <NavLink to="/admin/orders" className={itemClass}>
                  Pesanan Masuk
                </NavLink>
                <NavLink to="/admin/users" className={itemClass}>
                  Pengguna
                </NavLink>
              </nav>
            </>
          )}

          {isKurir && (
            <>
              <p className="mb-2 mt-6 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Kurir
              </p>
              <nav className="flex flex-col gap-1">
                <NavLink to="/courier/orders" className={itemClass}>
                  Pengiriman
                </NavLink>
              </nav>
            </>
          )}
        </aside>

        <div className="flex-1">
          <nav className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 md:hidden">
            <NavLink to="/" end className={itemClass}>
              Katalog
            </NavLink>
            <NavLink to="/cart" className={itemClass}>
              Keranjang
            </NavLink>
            <NavLink to="/orders" className={itemClass}>
              Pesanan
            </NavLink>
            <NavLink to="/profile" className={itemClass}>
              Profil
            </NavLink>
            {isAdmin && (
              <NavLink to="/dashboard" className={itemClass}>
                Admin
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin/reports" className={itemClass}>
                Laporan
              </NavLink>
            )}
            {isKurir && (
              <NavLink to="/courier/orders" className={itemClass}>
                Kurir
              </NavLink>
            )}
          </nav>

          <main className="p-4 md:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
