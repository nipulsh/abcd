import { ShieldAlert } from "lucide-react";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { NotImplemented } from "@/components/admin/NotImplemented";

export function SecurityPage() {
  return (
    <AdminLayout title="Security" subtitle="Risk signals and suspicious activity">
      <NotImplemented
        icon={ShieldAlert}
        title="No security alerts API yet"
        description="Risk signals and audit events are not yet exposed by the backend. Wire this page once those endpoints land."
      />
    </AdminLayout>
  );
}
