import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useProductStore } from "../store/useProductStore";

// Pantalla de inicio de sesión (login con roles)
export default function LoginPage() {
  const navigate = useNavigate();
  const login = useProductStore((s) => s.login);
  const user = useProductStore((s) => s.user);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Si ya hay sesión (o se acaba de iniciar), volvemos al catálogo
  useEffect(() => {
    if (user) navigate("/");
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const result = await login(email, password);
    setSubmitting(false);
    if (!result.success) setError(result.message);
  };

  return (
    <div className="min-h-screen bg-base-200 p-6">
      <div className="card bg-base-100 shadow-md p-6 max-w-sm mx-auto">
        <Link to="/" className="link mb-4">← Volver al catálogo</Link>
        <h2 className="text-lg font-bold mb-4">Iniciar sesión</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div role="alert" className="alert alert-error text-sm py-2">
              <span>{error}</span>
            </div>
          )}

          <div className="form-control">
            <label className="label" htmlFor="email">
              <span className="label-text font-medium">Correo</span>
            </label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              className="input input-bordered w-full"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-control">
            <label className="label" htmlFor="password">
              <span className="label-text font-medium">Contraseña</span>
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              className="input input-bordered w-full"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
            {submitting ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
