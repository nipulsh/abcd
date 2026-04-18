import { Star } from "lucide-react";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { NotImplemented } from "@/components/admin/NotImplemented";

export function ReviewsPage() {
  return (
    <AdminLayout title="Reviews" subtitle="Customer feedback on your products">
      <NotImplemented
        icon={Star}
        title="No reviews API yet"
        description="Product reviews are not yet exposed by the backend. This page will list and moderate reviews once /reviews routes are added."
      />
    </AdminLayout>
  );
}
