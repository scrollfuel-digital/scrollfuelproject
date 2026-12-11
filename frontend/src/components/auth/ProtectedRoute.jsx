import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export function AuthScreenLoader() {
  return (
    <div className="flex items-center justify-center w-full min-h-screen bg-white dark:bg-black">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-gray-300 border-t-[#8bc53f] rounded-full animate-spin" />
        <span className="text-xs font-semibold uppercase tracking-widest text-gray-500">
          Verifying session...
        </span>
      </div>
    </div>
  );
}

export default function ProtectedRoute({
  children,
  allowedRoles,
  redirectTo = "/admin/login",
  renderUnauthorized,
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AuthScreenLoader />;
  }

  if (!user) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (typeof renderUnauthorized === "function") {
      return renderUnauthorized(user);
    }
    return <Navigate to="/" replace />;
  }

  return children;
}
