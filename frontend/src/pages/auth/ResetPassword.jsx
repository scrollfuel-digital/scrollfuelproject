import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, Lock } from "lucide-react";
import { apiFetch } from "../../utils/api";
import { useToast } from "../../context/ToastContext";
import PasswordStrengthMeter, { evaluatePassword } from "../../components/auth/PasswordStrengthMeter";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const token = searchParams.get("token") || "";
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!token) {
      return setError("Missing reset token. Please request a new reset link.");
    }
    if (newPassword !== confirmPassword) {
      return setError("Passwords do not match.");
    }
    const { isStrong } = evaluatePassword(newPassword);
    if (!isStrong) {
      return setError("Password does not meet all security requirements.");
    }

    try {
      setSubmitting(true);
      const data = await apiFetch("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, newPassword, confirmPassword }),
      });
      toast.success(data.message || "Password reset successfully!");
      navigate("/login", { replace: true });
    } catch (err) {
      setError(err.message || "Invalid or expired reset token.");
      toast.error(err.message || "Invalid or expired reset token.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen pt-28 pb-16 px-4 bg-white dark:bg-black text-black dark:text-white flex items-center justify-center">
      <div className="w-full max-w-md bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-1.5">Set New Password</h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
            Choose a strong new password for your ScrollFuel account.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">New Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPass ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                required
                className="w-full pl-10 pr-11 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm focus:outline-none focus:border-[#8bc53f]"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#8bc53f]"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <PasswordStrengthMeter password={newPassword} />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Confirm New Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPass ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                required
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm focus:outline-none focus:border-[#8bc53f]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !token}
            className="w-full py-3 rounded-xl bg-[#8bc53f] text-black font-bold text-sm hover:opacity-90 transition disabled:opacity-50"
          >
            {submitting ? "Updating Password..." : "Reset Password"}
          </button>
        </form>

        <div className="mt-5 text-center">
          <Link to="/login" className="text-xs font-semibold text-[#8bc53f] hover:underline">
            Return to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
