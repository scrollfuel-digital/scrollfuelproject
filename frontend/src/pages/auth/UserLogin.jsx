import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, ArrowRight, ShieldCheck } from "lucide-react";
import { apiFetch, API_BASE } from "../../utils/api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";

const ERROR_MESSAGES = {
  google_auth_failed: "Google sign-in failed. Please try again.",
  invalid_oauth_state: "Your Google sign-in session expired. Please try again.",
  account_disabled: "Your account has been deactivated. Please contact support.",
  admin_must_use_admin_portal: "Invalid email or password.",
  auth_required: "Please sign in first.",
};

export default function UserLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, setUser, loading } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    email: "",
    password: "",
    rememberMe: true,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Google account-linking verification state
  const [linkMode, setLinkMode] = useState(false);
  const [linkPassword, setLinkPassword] = useState("");

  useEffect(() => {
    if (!loading && user) {
      const target =
        user.role === "ADMIN"
          ? "/admin/dashboard"
          : location.state?.from?.pathname || "/dashboard";
      navigate(target, { replace: true });
    }
  }, [user, loading, navigate, location]);

  useEffect(() => {
    const errParam = searchParams.get("error");
    const linkRequired = searchParams.get("google_link_required");

    if (errParam) {
      const msg = ERROR_MESSAGES[errParam] || "Authentication failed. Please try again.";
      setError(msg);
      toast.error(msg);
      searchParams.delete("error");
      setSearchParams(searchParams, { replace: true });
    }

    if (linkRequired === "1") {
      setLinkMode(true);
      searchParams.delete("google_link_required");
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, toast]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      setSubmitting(true);
      const data = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: form.email.trim(),
          password: form.password,
          rememberMe: form.rememberMe,
        }),
      });

      setUser(data.user);
      toast.success("Signed in successfully.");
      const fromPath = location.state?.from?.pathname;
      navigate(fromPath && !fromPath.startsWith("/admin") ? fromPath : "/dashboard", {
        replace: true,
      });
    } catch (err) {
      setError(err.message || "Invalid email or password.");
      toast.error(err.message || "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmGoogleLink = async (e) => {
    e.preventDefault();
    setError("");
    try {
      setSubmitting(true);
      const data = await apiFetch("/api/auth/google/confirm-link", {
        method: "POST",
        body: JSON.stringify({
          password: linkPassword,
          rememberMe: form.rememberMe,
        }),
      });
      setUser(data.user);
      toast.success(data.message || "Google account linked!");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Failed to verify password.");
      toast.error(err.message || "Failed to verify password.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = `${API_BASE}/api/auth/google`;
  };

  return (
    <div className="min-h-screen pt-28 pb-16 px-4 bg-white dark:bg-black text-black dark:text-white flex items-center justify-center">
      <div className="w-full max-w-md">
        <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
          {linkMode ? (
            <>
              <div className="text-center mb-6">
                <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-[#8bc53f]/15 text-[#8bc53f] flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h1 className="text-2xl font-bold">Verify Identity to Link Google</h1>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-2">
                  An account with this email already exists. Enter your existing ScrollFuel password to securely link Google sign-in.
                </p>
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-medium">
                  {error}
                </div>
              )}

              <form onSubmit={handleConfirmGoogleLink} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Account Password</label>
                  <input
                    type="password"
                    value={linkPassword}
                    onChange={(e) => setLinkPassword(e.target.value)}
                    placeholder="Enter your existing password"
                    required
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm focus:outline-none focus:border-[#8bc53f]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-[#8bc53f] text-black font-bold text-sm hover:opacity-90 transition disabled:opacity-50"
                >
                  {submitting ? "Verifying..." : "Verify & Link Google"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLinkMode(false);
                    setError("");
                  }}
                  className="w-full py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-xs font-semibold hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                >
                  Back to Standard Sign In
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="text-center mb-6">
                <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest bg-[#8bc53f]/15 text-[#8bc53f] mb-3">
                  Welcome Back
                </span>
                <h1 className="text-2xl sm:text-3xl font-bold">Sign In to ScrollFuel</h1>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1.5">
                  Access your account, profile, and settings
                </p>
              </div>

              {error && (
                <div className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-medium">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => {
                        setForm((p) => ({ ...p, email: e.target.value }));
                        if (error) setError("");
                      }}
                      placeholder="you@example.com"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm focus:outline-none focus:border-[#8bc53f]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={(e) => {
                        setForm((p) => ({ ...p, password: e.target.value }));
                        if (error) setError("");
                      }}
                      placeholder="Enter your password"
                      required
                      className="w-full pl-10 pr-11 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm focus:outline-none focus:border-[#8bc53f]"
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

                <div className="flex items-center justify-between text-xs pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.rememberMe}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, rememberMe: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#8bc53f] rounded cursor-pointer"
                    />
                    <span className="text-gray-600 dark:text-gray-400">Remember me</span>
                  </label>
                  <Link
                    to="/forgot-password"
                    className="font-semibold text-[#8bc53f] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-[#8bc53f] text-black font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition disabled:opacity-50"
                >
                  {submitting ? "Signing in..." : "Sign In"}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200 dark:border-gray-800" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="px-3 bg-gray-50 dark:bg-gray-900 text-gray-500">
                    Or continue with
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                className="w-full py-2.5 px-4 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 hover:border-[#8bc53f] flex items-center justify-center gap-2.5 text-sm font-semibold transition"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Continue with Google
              </button>

              <p className="mt-6 text-center text-xs text-gray-500 dark:text-gray-400">
                Don&apos;t have an account?{" "}
                <Link to="/signup" className="text-[#8bc53f] font-bold hover:underline">
                  Create one
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
