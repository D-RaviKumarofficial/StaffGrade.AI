import { Navigate, Outlet } from "react-router-dom";
import { useApp } from "../store/AppContext";
import { homePath } from "../lib/routes";
import type { Role } from "../types";

export function ProtectedRoute({ roles }: { roles: Role[] }) {
  const { currentUser } = useApp();

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (!roles.includes(currentUser.role)) {
    return <Navigate to={homePath(currentUser.role)} replace />;
  }

  return <Outlet />;
}
