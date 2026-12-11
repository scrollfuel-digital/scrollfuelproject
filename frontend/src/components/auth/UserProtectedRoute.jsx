import React from "react";
import { Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";

export default function UserProtectedRoute({ children }) {
  return (
    <ProtectedRoute
      allowedRoles={["USER"]}
      redirectTo="/login"
      renderUnauthorized={(user) => {
        if (user?.role === "ADMIN") {
          return <Navigate to="/admin/dashboard" replace />;
        }
        return <Navigate to="/login" replace />;
      }}
    >
      {children}
    </ProtectedRoute>
  );
}
