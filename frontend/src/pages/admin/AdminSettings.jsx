import React, { useState } from "react";
import { Shield, KeyRound, Eye, EyeOff } from "lucide-react";
import Breadcrumb from "../../components/ui/Breadcrumb";
import PasswordStrengthMeter, { evaluatePassword } from "../../components/auth/PasswordStrengthMeter";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { apiFetch } from "../../utils/api";

export default function AdminSettings() {
  const { user, setUser } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user?.name || "");
  const [savingName, setSavingName] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });
  const [showPw, setShowPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  const handleSaveName = async (e) => {
    e.preventDefault();
    try {
      setSavingName(true);
      const data = await apiFetch("/api/auth/profile", {
        method: "PUT",
        body: JSON.stringify({ name: name.trim() }),
      });
      setUser(data.user);
      toast.success("Administrator profile updated.");
    } catch (err) {
      toast.error(err.message || "Failed to update profile.");
    } finally {
      setSavingName(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmNewPassword) {
      return toast.error("New passwords do not match.");
    }
    const { isStrong } = evaluatePassword(pwForm.newPassword);
    if (!isStrong) {
      return toast.error("New password does not meet strength requirements.");
    }

    try {
      setSavingPw(true);
      const data = await apiFetch("/api/auth/change-password", {
        method: "PUT",
        body: JSON.stringify(pwForm),
      });
      setUser(data.user);
      setPwForm({ currentPassword: "", newPassword: "", confirmNewPassword: "" });
      toast.success(data.message || "Administrator password updated.");
    } catch (err) {
      toast.error(err.message || "Failed to update password.");
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <Breadcrumb
        items={[
          { label: "Dashboard", link: "/admin/dashboard" },
          { label: "Settings" },
        ]}
      />

      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Administrator Settings
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
          Manage your administrator display name and security credentials.
        </p>
      </div>

      {/* Admin Info */}
      <section className="bg-white dark:bg-black border border-gray-200 dark:border-gray-800 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-[#8bc53f]/15 text-[#8bc53f] flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold">Account Information</h2>
            <p className="text-xs text-gray-500">{user?.email} • Role: {user?.role}</p>
          </div>
        </div>

        <form onSubmit={handleSaveName} className="space-y-4 max-w-md">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-sm focus:outline-none focus:border-[#8bc53f]"
            />
          </div>
          <button
            type="submit"
            disabled={savingName}
            className="px-5 py-2.5 rounded-xl bg-[#8bc53f] text-black text-xs font-bold hover:opacity-90 disabled:opacity-50"
          >
            {savingName ? "Saving..." : "Update Name"}
          </button>
        </form>
      </section>

      {/* Change Admin Password */}
      <section className="bg-white dark:bg-black border border-gray-200 dark:border-gray-800 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-[#ffc93b]/15 text-[#ffc93b] flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold">Update Password</h2>
            <p className="text-xs text-gray-500">
              Changing your password revokes all other active administrator sessions.
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Current Password</label>
            <input
              type={showPw ? "text" : "password"}
              value={pwForm.currentPassword}
              onChange={(e) =>
                setPwForm((p) => ({ ...p, currentPassword: e.target.value }))
              }
              required
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-sm focus:outline-none focus:border-[#8bc53f]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">New Password</label>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                value={pwForm.newPassword}
                onChange={(e) =>
                  setPwForm((p) => ({ ...p, newPassword: e.target.value }))
                }
                required
                className="w-full pl-4 pr-11 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-sm focus:outline-none focus:border-[#8bc53f]"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <PasswordStrengthMeter password={pwForm.newPassword} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Confirm New Password</label>
            <input
              type={showPw ? "text" : "password"}
              value={pwForm.confirmNewPassword}
              onChange={(e) =>
                setPwForm((p) => ({ ...p, confirmNewPassword: e.target.value }))
              }
              required
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-sm focus:outline-none focus:border-[#8bc53f]"
            />
          </div>
          <button
            type="submit"
            disabled={savingPw}
            className="px-5 py-2.5 rounded-xl bg-[#8bc53f] text-black text-xs font-bold hover:opacity-90 disabled:opacity-50"
          >
            {savingPw ? "Updating..." : "Change Password"}
          </button>
        </form>
      </section>
    </div>
  );
}
