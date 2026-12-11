import React, { useEffect, useState } from "react";
import { Save, Mail, CheckCircle2, AlertCircle } from "lucide-react";
import UserPortalLayout from "../../components/userAccount/UserPortalLayout";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { apiFetch } from "../../utils/api";

export default function UserProfile() {
  const { user, setUser } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    name: "",
    phone: "",
    company: "",
    bio: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || "",
        phone: user.phone || "",
        company: user.company || "",
        bio: user.bio || "",
      });
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      return toast.error("Name must be at least 2 characters.");
    }

    try {
      setSaving(true);
      const data = await apiFetch("/api/auth/profile", {
        method: "PUT",
        body: JSON.stringify({
          name: form.name.trim(),
          phone: form.phone.trim(),
          company: form.company.trim(),
          bio: form.bio.trim(),
        }),
      });
      setUser(data.user);
      toast.success(data.message || "Profile updated.");
    } catch (err) {
      toast.error(err.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <UserPortalLayout
      title="Your Profile"
      subtitle="View your registered email and update your profile information."
    >
      <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-6 sm:p-8">
        <div className="mb-6 p-4 rounded-2xl bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <Mail className="w-5 h-5 text-[#8bc53f] shrink-0" />
            <div>
              <p className="text-xs font-semibold text-gray-500">Registered Email</p>
              <p className="text-sm font-bold">{user?.email}</p>
            </div>
          </div>
          {user?.isVerified ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#8bc53f]/15 text-[#8bc53f] self-start sm:self-auto">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Verified
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#ffc93b]/15 text-[#ffc93b] self-start sm:self-auto">
              <AlertCircle className="w-3.5 h-3.5" />
              Unverified
            </span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Full Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                required
                className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm focus:outline-none focus:border-[#8bc53f]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Phone Number</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="+91 ..."
                className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm focus:outline-none focus:border-[#8bc53f]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Company / Brand</label>
            <input
              type="text"
              value={form.company}
              onChange={(e) => setForm((p) => ({ ...p, company: e.target.value }))}
              placeholder="Your company or brand name"
              className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm focus:outline-none focus:border-[#8bc53f]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Bio</label>
            <textarea
              rows={4}
              value={form.bio}
              onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
              placeholder="Tell us a little about yourself or your business goals..."
              maxLength={500}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm focus:outline-none focus:border-[#8bc53f]"
            />
            <p className="text-[11px] text-gray-500 mt-1 text-right">
              {form.bio.length}/500
            </p>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#8bc53f] text-black font-bold text-sm hover:opacity-90 transition disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving Changes..." : "Save Profile"}
          </button>
        </form>
      </div>
    </UserPortalLayout>
  );
}
