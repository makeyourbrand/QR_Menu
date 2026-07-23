import { useAuth } from "@/lib/auth-context";
import { Redirect } from "wouter";

interface AdminRouteGuardProps {
  component: React.ComponentType;
}

export default function AdminRouteGuard({ component: Component }: AdminRouteGuardProps) {
  const { user, isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#2C5F2D]"></div>
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/auth" />;
  }

  if (!isAdmin) {
    return <Redirect to="/dashboard" />;
  }

  return <Component />;
}
