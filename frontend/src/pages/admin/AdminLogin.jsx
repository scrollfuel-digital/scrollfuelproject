import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, ShieldCheck, ArrowRight } from "lucide-react";
import { apiFetch } from "../../utils/api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { AuthScreenLoader } from "../../components/auth/ProtectedRoute";

export default function AdminLogin() {
  const navigate = useNavigate();
  const { user, setUser, loading } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    email: "",
    password: "",
    rememberMe: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (loading) {
    return <AuthScreenLoader />;
  }

  // Normal logged-in users cannot access /admin/login; redirect to User Panel
  if (user?.role === "USER") {
    return <Navigate to="/dashboard" replace />;
  }

  if (user?.role === "ADMIN") {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      setSubmitting(true);
      const data = await apiFetch("/api/auth/admin-login", {
        method: "POST",
        body: JSON.stringify({
          email: form.email.trim(),
          password: form.password,
          rememberMe: form.rememberMe,
        }),
      });

      setUser(data.user);
      toast.success("Administrator session authenticated.");
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Invalid administrator credentials.");
      toast.error(err.message || "Invalid administrator credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Subtle brand accents */}
      <div
        className="absolute -top-24 -right-24 w-80 h-80 rounded-full opacity-15 pointer-events-none blur-3xl"
        style={{ backgroundColor: "#8bc53f" }}
      />
      <div
        className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full opacity-15 pointer-events-none blur-3xl"
        style={{ backgroundColor: "#ffc93b" }}
      />

      <div className="w-full max-w-md relative z-10">
        <div className="bg-gray-900 border border-gray-800 rounded-3xl p-7 sm:p-9 shadow-2xl">
          <div className="text-center mb-7">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-[#8bc53f]/15 border border-[#8bc53f]/30 flex items-center justify-center text-[#8bc53f]">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#8bc53f] mb-1.5">
              ScrollFuel Restricted Portal
            </p>
            <h1 className="text-2xl font-bold text-white">Administrator Sign In</h1>
            <p className="text-xs text-gray-400 mt-1.5">
              Authorized administrators only. All access attempts are logged.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-200 mb-1.5">
                Administrator Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, email: e.target.value }));
                    if (error) setError("");
                  }}
                  placeholder="Enter administrator email"
                  required
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-700 bg-gray-950 text-white text-sm focus:outline-none focus:border-[#8bc53f]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-200 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, password: e.target.value }));
                    if (error) setError("");
                  }}
                  placeholder="Enter administrator password"
                  required
                  className="w-full pl-10 pr-11 py-3 rounded-xl border border-gray-700 bg-gray-950 text-white text-sm focus:outline-none focus:border-[#8bc53f]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#8bc53f]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={form.rememberMe}
                onChange={(e) =>
                  setForm((p) => ({ ...p, rememberMe: e.target.checked }))
                }
                className="w-4 h-4 accent-[#8bc53f] rounded cursor-pointer"
              />
              <span className="text-xs text-gray-400">Keep admin session active</span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#8bc53f] text-black font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition disabled:opacity-50 mt-2"
            >
              {submitting ? "Authenticating..." : "Sign In to Admin Panel"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
