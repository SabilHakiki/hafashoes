import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function PublicLayout() {
  const { currentUser, loading, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  const linkClass = ({ isActive }) =>
    isActive
      ? "text-sm font-semibold text-slate-900"
      : "text-sm font-medium text-slate-500 hover:text-slate-900";

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-sm font-black text-white">
              HS
            </span>
            <span className="text-lg font-black tracking-tight text-slate-900">
              HafaShoes
            </span>
          </Link>

          <nav className="flex items-center gap-4 md:ml-4">
            <NavLink to="/" end className={linkClass}>
              Produk
            </NavLink>

            {currentUser && (
              <>
                <NavLink to="/cart" className={linkClass}>
                  Keranjang
                </NavLink>
                <NavLink to="/orders" className={linkClass}>
                  Pesanan
                </NavLink>
              </>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            {!loading &&
              (currentUser ? (
                <>
                  <Link
                    to={currentUser.role === "admin" ? "/dashboard" : "/profile"}
                    className="hidden items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200 sm:flex"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                      {currentUser.name?.charAt(0)?.toUpperCase()}
                    </span>
                    {currentUser.name}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700"
                  >
                    Daftar
                  </Link>
                </>
              ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-6 text-sm text-slate-500">
          <span>© {new Date().getFullYear()} HafaShoes</span>
          <span>Sepatu, sandal, dan tas pilihan.</span>
        </div>
      </footer>
    </div>
  );
}
