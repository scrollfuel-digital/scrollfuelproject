import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Unlink,
  Trash2,
  ShieldAlert,
  CheckCircle2,
} from "lucide-react";
import UserPortalLayout from "../../components/userAccount/UserPortalLayout";
import ConfirmModal from "../../components/ui/ConfirmModal";
import PasswordStrengthMeter, { evaluatePassword } from "../../components/auth/PasswordStrengthMeter";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { apiFetch, API_BASE } from "../../utils/api";

export default function AccountSettings() {
  const { user, setUser, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [pwForm, setPwForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });
  const [showPw, setShowPw] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);

  const [showDisconnectModal, setShowDisconnectModal] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [googleReauthVerified, setGoogleReauthVerified] = useState(false);

  useEffect(() => {
    const googleStatus = searchParams.get("google");
    const reauth = searchParams.get("reauth");
    const errParam = searchParams.get("error");

    if (googleStatus === "linked") {
      toast.success("Google account linked successfully!");
      refreshUser();
      searchParams.delete("google");
      setSearchParams(searchParams, { replace: true });
    }
    if (reauth === "verified") {
      setGoogleReauthVerified(true);
      setShowDeleteModal(true);
      toast.info("Google identity verified. You may now confirm account deletion.");
      searchParams.delete("reauth");
      setSearchParams(searchParams, { replace: true });
    }
    if (errParam) {
      const map = {
        google_already_in_use: "This Google account is already linked to another user.",
        reauth_failed: "Google re-verification failed. Please try again.",
      };
      toast.error(map[errParam] || "Operation failed. Please try again.");
      searchParams.delete("error");
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, toast, refreshUser]);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmNewPassword) {
      return toast.error("New passwords do not match.");
    }
    const { isStrong } = evaluatePassword(pwForm.newPassword);
    if (!isStrong) {
      return toast.error("Please choose a stronger password meeting all requirements.");
    }

    try {
      setPwSaving(true);
      const data = await apiFetch("/api/auth/change-password", {
        method: "PUT",
        body: JSON.stringify({
          currentPassword: user?.passwordSet ? pwForm.currentPassword : undefined,
          newPassword: pwForm.newPassword,
          confirmNewPassword: pwForm.confirmNewPassword,
        }),
      });
      setUser(data.user);
      setPwForm({ currentPassword: "", newPassword: "", confirmNewPassword: "" });
      toast.success(data.message || "Password updated.");
    } catch (err) {
      toast.error(err.message || "Failed to update password.");
    } finally {
      setPwSaving(false);
    }
  };

  const handleLinkGoogle = () => {
    window.location.href = `${API_BASE}/api/auth/google/link`;
  };

  const handleDisconnectGoogleClick = () => {
    if (!user?.passwordSet) {
      toast.warning(
        "Please set an account password above before disconnecting your Google login."
      );
      return;
    }
    setShowDisconnectModal(true);
  };

  const handleConfirmDisconnectGoogle = async () => {
    try {
      setDisconnecting(true);
      const data = await apiFetch("/api/auth/google/disconnect", {
        method: "DELETE",
      });
      setUser(data.user);
      setShowDisconnectModal(false);
      toast.success(data.message || "Google login disconnected.");
    } catch (err) {
      toast.error(err.message || "Unable to disconnect Google account.");
    } finally {
      setDisconnecting(false);
    }
  };

  const handleDeleteClick = () => {
    if (!user?.passwordSet && !googleReauthVerified) {
      window.location.href = `${API_BASE}/api/auth/google/reauth`;
      return;
    }
    setShowDeleteModal(true);
  };

  const handleConfirmDeleteAccount = async ({ confirmText, currentPassword }) => {
    try {
      setDeleting(true);
      const data = await apiFetch("/api/auth/delete-account", {
        method: "DELETE",
        body: JSON.stringify({
          confirmText,
          currentPassword: user?.passwordSet ? currentPassword : undefined,
        }),
      });
      setShowDeleteModal(false);
      setUser(null);
      toast.success(data.message || "Your account has been permanently deleted.");
      navigate("/", { replace: true });
    } catch (err) {
      if (err.code === "REAUTH_REQUIRED") {
        setShowDeleteModal(false);
        setGoogleReauthVerified(false);
        toast.warning("Please verify with Google first.");
        window.location.href = `${API_BASE}/api/auth/google/reauth`;
        return;
      }
      toast.error(err.message || "Failed to delete account.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <UserPortalLayout
      title="Account Settings"
      subtitle="Manage your login details, connected Google account, and account lifecycle."
    >
      <section className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-[#8bc53f]/15 text-[#8bc53f] flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold">
              {user?.passwordSet ? "Change Password" : "Set Account Password"}
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {user?.passwordSet
                ? "Update your password to keep your account secure."
                : "You currently sign in with Google only. Set a password to enable email/password login and allow disconnecting Google."}
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4 mt-5 max-w-lg">
          {user?.passwordSet && (
            <div>
              <label className="block text-xs font-semibold mb-1.5">Current Password</label>
              <input
                type={showPw ? "text" : "password"}
                value={pwForm.currentPassword}
                onChange={(e) =>
                  setPwForm((p) => ({ ...p, currentPassword: e.target.value }))
                }
                required
                className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm focus:outline-none focus:border-[#8bc53f]"
              />
            </div>
          )}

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
                className="w-full pl-4 pr-11 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm focus:outline-none focus:border-[#8bc53f]"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#8bc53f]"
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
              className="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm focus:outline-none focus:border-[#8bc53f]"
            />
          </div>

          <button
            type="submit"
            disabled={pwSaving}
            className="px-5 py-2.5 rounded-xl bg-[#8bc53f] text-black font-bold text-sm hover:opacity-90 transition disabled:opacity-50"
          >
            {pwSaving
              ? "Saving..."
              : user?.passwordSet
                ? "Update Password"
                : "Set Password"}
          </button>
        </form>
      </section>

      <section className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center shrink-0">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold">Google Authentication</h2>
                {user?.googleConnected && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#8bc53f]/15 text-[#8bc53f]">
                    <CheckCircle2 className="w-3 h-3" />
                    Connected
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-xl">
                {user?.googleConnected
                  ? "Your ScrollFuel account is linked to Google Sign-In. Disconnecting Google login keeps your ScrollFuel account intact."
                  : "Connect your Google account for faster one-click sign-in."}
              </p>
              {user?.googleConnected && !user?.passwordSet && (
                <p className="text-xs text-[#ffc93b] font-semibold mt-2">
                  Set a password above before disconnecting Google so you don&apos;t lose access.
                </p>
              )}
            </div>
          </div>

          {user?.googleConnected ? (
            <button
              type="button"
              onClick={handleDisconnectGoogleClick}
              disabled={!user?.passwordSet}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-amber-500/50 text-amber-600 dark:text-[#ffc93b] font-bold text-xs hover:bg-amber-500/10 transition shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Unlink className="w-4 h-4" />
              Disconnect Google Account
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLinkGoogle}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 hover:border-[#8bc53f] font-bold text-xs transition shrink-0"
            >
              Link Google Account
            </button>
          )}
        </div>
      </section>

      <section className="bg-red-500/5 border border-red-500/30 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-500/15 text-red-500 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-red-600 dark:text-red-400">
                Delete My Account
              </h2>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 max-w-xl">
                Permanently delete your ScrollFuel account and revoke all active sessions. This action is irreversible and separate from disconnecting Google login.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDeleteClick}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition shrink-0"
          >
            <Trash2 className="w-4 h-4" />
            {!user?.passwordSet && !googleReauthVerified
              ? "Verify Google & Delete Account"
              : "Delete My Account"}
          </button>
        </div>
      </section>

      <ConfirmModal
        open={showDisconnectModal}
        title="Disconnect Google Login?"
        description="You will no longer be able to sign in with Google unless you re-link it later. You can continue logging in using your email and password."
        confirmLabel="Disconnect Google"
        variant="warning"
        loading={disconnecting}
        onConfirm={handleConfirmDisconnectGoogle}
        onClose={() => setShowDisconnectModal(false)}
      />

      <ConfirmModal
        open={showDeleteModal}
        title="Permanently Delete ScrollFuel Account?"
        description="All of your account data and active sessions will be permanently removed. This cannot be undone."
        confirmLabel="Delete My Account"
        variant="danger"
        requireText="DELETE"
        requirePassword={Boolean(user?.passwordSet)}
        loading={deleting}
        onConfirm={handleConfirmDeleteAccount}
        onClose={() => setShowDeleteModal(false)}
      />
    </UserPortalLayout>
  );
}
