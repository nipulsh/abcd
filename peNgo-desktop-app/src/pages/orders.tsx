import { AdminLayout } from "@/components/admin/AdminLayout";
import { TransactionWorkspace } from "@/components/transactions/TransactionWorkspace";

export function OrdersPage() {
  return (
    <AdminLayout title="Orders & transactions" subtitle="Lookup and update transactions (ScanPay API)">
      <TransactionWorkspace showWebhook={false} />
    </AdminLayout>
  );
}
