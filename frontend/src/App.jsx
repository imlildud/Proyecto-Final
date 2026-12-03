import { useEffect, useState } from "react";
import { Routes, Route, Link } from "react-router-dom";
import { useProductStore, useCanWrite } from "./store/useProductStore";
import ProductCard from "./components/ProductCard";
import ProductForm from "./components/ProductForm";
import ProductPage from "./components/ProductPage";
import LoginPage from "./components/LoginPage";

function Home() {
  const { products, loading, error, fetchProducts, readOnly, user, authChecked, logout } =
    useProductStore();
  const canWrite = useCanWrite();
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  return (
    <div className="min-h-screen bg-base-200">
      <header className="navbar bg-base-100 shadow px-6 justify-between">
        <h1 className="text-2xl font-bold">🛒 Catálogo de productos</h1>
        <div className="flex items-center gap-3">
          {readOnly && <span className="badge badge-outline">Solo consulta</span>}

          {canWrite && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setShowForm((prev) => !prev)}
            >
              {showForm ? "Cerrar formulario" : "+ Nuevo producto"}
            </button>
          )}

          {authChecked &&
            (user ? (
              <>
                <span className="text-sm">
                  {user.email} <span className="badge badge-ghost">{user.role}</span>
                </span>
                <button className="btn btn-sm btn-outline" onClick={logout}>
                  Cerrar sesión
                </button>
              </>
            ) : (
              <Link to="/login" className="btn btn-sm btn-outline">
                Iniciar sesión
              </Link>
            ))}
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6">
        {showForm && canWrite && (
          <div className="card bg-base-100 shadow-md p-6 mb-6 max-w-lg mx-auto">
            <h2 className="text-lg font-bold mb-4">Registrar nuevo producto</h2>
            <ProductForm onSuccess={() => setShowForm(false)} />
          </div>
        )}

        {loading && (
          <div className="flex justify-center py-20">
            <span className="loading loading-spinner loading-lg" />
          </div>
        )}

        {error && (
          <div role="alert" className="alert alert-error">
            <span>{error}</span>
            <button className="btn btn-sm" onClick={fetchProducts}>
              Reintentar
            </button>
          </div>
        )}

        {!loading && !error && products.length === 0 && (
          <div className="text-center py-20 text-base-content/60">
            <p className="text-xl">Aún no hay productos en el catálogo.</p>
          </div>
        )}

        {!loading && !error && products.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default function App() {
  const fetchConfig = useProductStore((state) => state.fetchConfig);
  const fetchMe = useProductStore((state) => state.fetchMe);

  useEffect(() => {
    fetchConfig();
    fetchMe();
  }, [fetchConfig, fetchMe]);

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/product/:id" element={<ProductPage />} />
      <Route path="/login" element={<LoginPage />} />
    </Routes>
  );
}