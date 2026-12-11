import React from "react";
import { Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";

export default function AdminProtectedRoute({ children }) {
  return (
    <ProtectedRoute
      allowedRoles={["ADMIN"]}
      redirectTo="/"
      renderUnauthorized={(user) => {
        if (user?.role === "USER") {
          return <Navigate to="/dashboard" replace />;
        }
        return <Navigate to="/" replace />;
      }}
    >
      {children}
    </ProtectedRoute>
  );
}
