import AdminProtectedRoute from "../auth/AdminProtectedRoute";

export default function ProtectedRoute({ children }) {
  return <AdminProtectedRoute>{children}</AdminProtectedRoute>;
}
