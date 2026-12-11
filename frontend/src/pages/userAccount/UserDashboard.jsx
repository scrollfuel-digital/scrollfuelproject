import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Clock,
  Mail,
  ShieldCheck,
  UserCog,
  KeyRound,
  AlertCircle,
} from "lucide-react";
import UserPortalLayout from "../../components/userAccount/UserPortalLayout";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { apiFetch } from "../../utils/api";

export default function UserDashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [resending, setResending] = useState(false);

  const handleResendVerification = async () => {
    try {
      setResending(true);
      const data = await apiFetch("/api/auth/resend-verification", { method: "POST" });
      toast.success(data.message || "Verification email sent.");
    } catch (err) {
      toast.error(err.message || "Unable to resend verification email.");
    } finally {
      setResending(false);
    }
  };

  const formatDate = (val) => {
    if (!val) return "Just now";
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString();
  };

  return (
    <UserPortalLayout
      title={`Welcome, ${user?.name || "Member"}`}
      subtitle="Manage your ScrollFuel account, authentication methods, and profile details."
    >
      {!user?.isVerified && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#ffc93b]/10 border border-[#ffc93b]/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#ffc93b] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold">Verify your email address</h2>
              <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5">
                Please verify <span className="font-semibold">{user?.email}</span> to secure your account recovery options.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResendVerification}
            disabled={resending}
            className="px-4 py-2 rounded-xl bg-[#ffc93b] text-black text-xs font-bold hover:opacity-90 transition shrink-0 disabled:opacity-50"
          >
            {resending ? "Sending..." : "Resend Verification"}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Account Status
            </span>
            <ShieldCheck className="w-5 h-5 text-[#8bc53f]" />
          </div>
          <p className="text-lg font-bold text-[#8bc53f]">
            {user?.isActive ? "Active" : "Inactive"}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {user?.isVerified ? "Email Verified" : "Email Pending Verification"}
          </p>
        </div>

        <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Sign-In Methods
            </span>
            <KeyRound className="w-5 h-5 text-[#ffc93b]" />
          </div>
          <div className="flex flex-wrap gap-2">
            {user?.passwordSet && (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#8bc53f]/15 text-[#8bc53f]">
                Email & Password
              </span>
            )}
            {user?.googleConnected && (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/15 text-blue-500">
                Google Linked
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            {user?.passwordSet ? "Password is set" : "Google-only login (no password set)"}
          </p>
        </div>

        <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Last Login
            </span>
            <Clock className="w-5 h-5 text-[#8bc53f]" />
          </div>
          <p className="text-sm font-bold">{formatDate(user?.lastLogin)}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}
          </p>
        </div>
      </div>

      <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-6">
        <h2 className="text-lg font-bold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            to="/profile"
            className="flex items-center gap-4 p-4 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 hover:border-[#8bc53f] transition"
          >
            <div className="w-11 h-11 rounded-xl bg-[#8bc53f]/15 text-[#8bc53f] flex items-center justify-center shrink-0">
              <UserCog className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold">Update Profile</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Edit your name, phone, company, and bio
              </p>
            </div>
          </Link>

          <Link
            to="/account/settings"
            className="flex items-center gap-4 p-4 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 hover:border-[#8bc53f] transition"
          >
            <div className="w-11 h-11 rounded-xl bg-[#ffc93b]/15 text-[#ffc93b] flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold">Security & Google Settings</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Manage password, Google connection, or account deletion
              </p>
            </div>
          </Link>
        </div>
      </div>

      <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-6">
        <h2 className="text-lg font-bold mb-4">Account Summary</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="flex items-center gap-3">
            <Mail className="w-4 h-4 text-gray-400 shrink-0" />
            <div>
              <p className="text-xs text-gray-500">Email Address</p>
              <p className="font-semibold">{user?.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-4 h-4 text-[#8bc53f] shrink-0" />
            <div>
              <p className="text-xs text-gray-500">Account Type</p>
              <p className="font-semibold">Standard Member</p>
            </div>
          </div>
        </div>
      </div>
    </UserPortalLayout>
  );
}
