import { Monitor } from "lucide-react";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { NotImplemented } from "@/components/admin/NotImplemented";

export function KioskPage() {
  return (
    <AdminLayout title="Kiosk activity" subtitle="Receipts, scans, and device logs">
      <NotImplemented
        icon={Monitor}
        title="No kiosk telemetry API yet"
        description="Kiosk and device events are not yet exposed by the backend. This page will stream activity once those endpoints exist."
      />
    </AdminLayout>
  );
}
