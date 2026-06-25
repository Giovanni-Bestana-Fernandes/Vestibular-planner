import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { isAdminEmail } from "@/lib/admin";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: ({ context }) => {
    const user = (context as { user?: { email?: string } }).user;
    if (!isAdminEmail(user?.email)) {
      throw redirect({ to: "/dashboard" });
    }
  },
  component: () => <Outlet />,
});
