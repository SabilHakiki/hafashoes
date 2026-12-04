import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import LoadingScreen from "./LoadingScreen";

export default function CourierRoute({ children }) {
  const { currentUser, loading } = useAuth();

  if (loading) {
    return <LoadingScreen label="Memeriksa akses..." />;
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (!["admin", "kurir"].includes(currentUser.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
