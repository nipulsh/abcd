import { Users } from "lucide-react";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { NotImplemented } from "@/components/admin/NotImplemented";

export function CustomersPage() {
  return (
    <AdminLayout title="Customers" subtitle="Registered shoppers">
      <NotImplemented
        icon={Users}
        title="No customers API yet"
        description="There is no REST user resource on the backend. This page will populate once shopper accounts are exposed."
      />
    </AdminLayout>
  );
}
