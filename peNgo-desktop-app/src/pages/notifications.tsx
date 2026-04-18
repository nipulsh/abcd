import { Bell } from "lucide-react";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { NotImplemented } from "@/components/admin/NotImplemented";

export function NotificationsPage() {
  return (
    <AdminLayout title="Notifications" subtitle="Send campaigns to customers">
      <NotImplemented
        icon={Bell}
        title="No campaigns API yet"
        description="Outbound notifications and campaign history are not yet exposed by the backend."
      />
    </AdminLayout>
  );
}
