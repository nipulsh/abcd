import { Tag } from "lucide-react";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { NotImplemented } from "@/components/admin/NotImplemented";

export function CouponsPage() {
  return (
    <AdminLayout title="Coupons" subtitle="Discount codes for your store">
      <NotImplemented
        icon={Tag}
        title="No coupons API yet"
        description="The ScanPay backend does not expose coupon endpoints. This page will list and manage codes once /coupons routes are added."
      />
    </AdminLayout>
  );
}
