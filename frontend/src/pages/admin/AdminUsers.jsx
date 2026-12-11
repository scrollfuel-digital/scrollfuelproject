import React, { useCallback, useEffect, useState } from "react";
import {
  Users,
  UserCheck,
  Search,
  Eye,
  Trash2,
  Shield,
  Power,
  Plus,
  X,
  Lock,
} from "lucide-react";
import Breadcrumb from "../../components/ui/Breadcrumb";
import Pagination from "../../components/ui/Pagination";
import ConfirmModal from "../../components/ui/ConfirmModal";
import Loader from "../../components/ui/Loader";
import PasswordStrengthMeter, { evaluatePassword } from "../../components/auth/PasswordStrengthMeter";
import { apiFetch } from "../../utils/api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";

export default function AdminUsers() {
  const { user: currentAdmin } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [summary, setSummary] = useState({
    totalUsers: 0,
    activeUsers: 0,
    googleUsers: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [selectedUser, setSelectedUser] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  // Create Admin Modal
  const [showCreateAdmin, setShowCreateAdmin] = useState(false);
  const [adminForm, setAdminForm] = useState({ name: "", email: "", password: "" });
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(page),
        limit: "8",
        role: roleFilter,
        status: statusFilter,
      });
      if (debouncedSearch) params.set("search", debouncedSearch);

      const data = await apiFetch(`/api/admin/users?${params.toString()}`);
      setUsers(data.users || []);
      setTotalPages(data.pagination?.totalPages || 1);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      toast.error(err.message || "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [page, roleFilter, statusFilter, debouncedSearch, toast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleToggleStatus = async (u) => {
    try {
      setTogglingId(u.id);
      const data = await apiFetch(`/api/admin/users/${u.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      toast.success(data.message);
      fetchUsers();
    } catch (err) {
      toast.error(err.message || "Unable to update account status.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const data = await apiFetch(`/api/admin/users/${deleteTarget.id}`, {
        method: "DELETE",
      });
      toast.success(data.message || "User deleted.");
      setDeleteTarget(null);
      fetchUsers();
    } catch (err) {
      toast.error(err.message || "Failed to delete user.");
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    const { isStrong } = evaluatePassword(adminForm.password);
    if (!isStrong) {
      return toast.error("Admin password must meet all strength requirements.");
    }

    try {
      setCreatingAdmin(true);
      const data = await apiFetch("/api/admin/users/create-admin", {
        method: "POST",
        body: JSON.stringify({
          name: adminForm.name.trim(),
          email: adminForm.email.trim(),
          password: adminForm.password,
        }),
      });
      toast.success(data.message || "Administrator created.");
      setShowCreateAdmin(false);
      setAdminForm({ name: "", email: "", password: "" });
      fetchUsers();
    } catch (err) {
      toast.error(err.message || "Failed to create administrator.");
    } finally {
      setCreatingAdmin(false);
    }
  };

  const formatDate = (val) => {
    if (!val) return "Never";
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString();
  };

  const formatAuthMethod = (u) => {
    const providers = u.authProviders || [];
    if (providers.includes("google") && providers.includes("email")) return "Email + Google";
    if (providers.includes("google")) return "Google";
    return "Email";
  };

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: "Dashboard", link: "/admin/dashboard" },
          { label: "Users" },
        ]}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            User Management
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
            View registered accounts, authentication methods, and manage account status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateAdmin(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#8bc53f] text-black text-sm font-bold hover:opacity-90 transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Administrator
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Total Users
            </p>
            <p className="text-3xl font-extrabold mt-1">{summary.totalUsers}</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#8bc53f]/15 text-[#8bc53f] flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Active Users
            </p>
            <p className="text-3xl font-extrabold mt-1">{summary.activeUsers}</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Google-Connected
            </p>
            <p className="text-3xl font-extrabold mt-1">{summary.googleUsers ?? 0}</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#ffc93b]/15 text-[#ffc93b] flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-800 rounded-2xl p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by user name or email..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-sm focus:outline-none focus:border-[#8bc53f]"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-sm font-medium focus:outline-none focus:border-[#8bc53f]"
        >
          <option value="ALL">All Roles</option>
          <option value="USER">USER</option>
          <option value="ADMIN">ADMIN</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-sm font-medium focus:outline-none focus:border-[#8bc53f]"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead className="bg-[#8bc53f] text-black text-xs uppercase tracking-wider">
              <tr>
                <th className="p-4 font-bold">User</th>
                <th className="p-4 font-bold">Email</th>
                <th className="p-4 font-bold">Role</th>
                <th className="p-4 font-bold">Auth Method</th>
                <th className="p-4 font-bold">Status</th>
                <th className="p-4 font-bold">Registered</th>
                <th className="p-4 font-bold">Last Login</th>
                <th className="p-4 font-bold">Password</th>
                <th className="p-4 font-bold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12">
                    <div className="flex justify-center">
                      <Loader />
                    </div>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-gray-500">
                    No users matched your search or filter criteria.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr
                    key={u.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-900/60 transition"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-[#8bc53f]/20 text-[#8bc53f] font-bold flex items-center justify-center text-xs shrink-0">
                          {u.name?.[0]?.toUpperCase() || "U"}
                        </div>
                        <span className="font-semibold text-gray-900 dark:text-white">
                          {u.name}
                        </span>
                      </div>
                    </td>
                    <td className="p-4 text-gray-600 dark:text-gray-300">{u.email}</td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          u.role === "ADMIN"
                            ? "bg-[#ffc93b]/20 text-[#ffc93b]"
                            : "bg-[#8bc53f]/15 text-[#8bc53f]"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="p-4 text-xs font-medium text-gray-600 dark:text-gray-300">
                      {formatAuthMethod(u)}
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          u.isActive
                            ? "bg-emerald-500/15 text-emerald-500"
                            : "bg-red-500/15 text-red-500"
                        }`}
                      >
                        {u.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="p-4 text-xs text-gray-500">{formatDate(u.createdAt)}</td>
                    <td className="p-4 text-xs text-gray-500">{formatDate(u.lastLogin)}</td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          u.passwordSet
                            ? "bg-gray-200/70 dark:bg-gray-800 text-gray-800 dark:text-gray-200"
                            : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                        }`}
                      >
                        <Lock className="w-3 h-3" />
                        {u.passwordSet ? "Set (••••••)" : "Not Set"}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedUser(u)}
                          title="View Details"
                          className="p-2 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-[#8bc53f] hover:text-[#8bc53f] transition"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(u)}
                          disabled={togglingId === u.id || u.id === currentAdmin?.id}
                          title={u.isActive ? "Deactivate User" : "Activate User"}
                          className={`p-2 rounded-lg border transition disabled:opacity-40 disabled:cursor-not-allowed ${
                            u.isActive
                              ? "border-amber-500/40 text-amber-500 hover:bg-amber-500/10"
                              : "border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10"
                          }`}
                        >
                          <Power className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(u)}
                          disabled={u.id === currentAdmin?.id}
                          title="Delete User"
                          className="p-2 rounded-lg border border-red-500/40 text-red-500 hover:bg-red-500/10 transition disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && totalPages > 1 && (
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            setCurrentPage={setPage}
          />
        )}
      </div>

      {/* View User Details Modal */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-[1000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedUser(null)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold">User Information</h2>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-gray-500">Full Name</p>
                <p className="font-semibold">{selectedUser.name}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Email</p>
                <p className="font-semibold break-all">{selectedUser.email}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Role</p>
                <p className="font-semibold">{selectedUser.role}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Authentication Method</p>
                <p className="font-semibold">{formatAuthMethod(selectedUser)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Account Status</p>
                <p className="font-semibold">
                  {selectedUser.isActive ? "Active" : "Inactive"}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Email Verified</p>
                <p className="font-semibold">
                  {selectedUser.isVerified ? "Verified" : "Unverified"}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Password</p>
                <p className="font-semibold">
                  {selectedUser.passwordSet ? "•••••••• (Set)" : "Not Set"}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Last Login</p>
                <p className="font-semibold">
                  {selectedUser.lastLogin
                    ? new Date(selectedUser.lastLogin).toLocaleString()
                    : "Never"}
                </p>
              </div>
              {selectedUser.company && (
                <div className="sm:col-span-2">
                  <p className="text-xs text-gray-500">Company</p>
                  <p className="font-semibold">{selectedUser.company}</p>
                </div>
              )}
              {selectedUser.bio && (
                <div className="sm:col-span-2">
                  <p className="text-xs text-gray-500">Bio</p>
                  <p className="text-gray-600 dark:text-gray-300">{selectedUser.bio}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Admin Modal */}
      {showCreateAdmin && (
        <div
          className="fixed inset-0 z-[1000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowCreateAdmin(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">Create Administrator</h2>
              <button
                type="button"
                onClick={() => setShowCreateAdmin(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateAdmin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Name</label>
                <input
                  type="text"
                  value={adminForm.name}
                  onChange={(e) =>
                    setAdminForm((p) => ({ ...p, name: e.target.value }))
                  }
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-sm focus:outline-none focus:border-[#8bc53f]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Admin Email</label>
                <input
                  type="email"
                  value={adminForm.email}
                  onChange={(e) =>
                    setAdminForm((p) => ({ ...p, email: e.target.value }))
                  }
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-sm focus:outline-none focus:border-[#8bc53f]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Password</label>
                <input
                  type="password"
                  value={adminForm.password}
                  onChange={(e) =>
                    setAdminForm((p) => ({ ...p, password: e.target.value }))
                  }
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 text-sm focus:outline-none focus:border-[#8bc53f]"
                />
                <PasswordStrengthMeter password={adminForm.password} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateAdmin(false)}
                  className="px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingAdmin}
                  className="px-5 py-2 rounded-xl bg-[#8bc53f] text-black text-xs font-bold hover:opacity-90 disabled:opacity-50"
                >
                  {creatingAdmin ? "Creating..." : "Create Admin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete User Confirmation Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete User Account?"
        description={`Are you sure you want to permanently delete ${deleteTarget?.name} (${deleteTarget?.email})? This action cannot be undone.`}
        confirmLabel="Delete User"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
