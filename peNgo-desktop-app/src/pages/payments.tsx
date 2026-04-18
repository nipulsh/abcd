import { AdminLayout } from "@/components/admin/AdminLayout";
import { TransactionWorkspace } from "@/components/transactions/TransactionWorkspace";

export function PaymentsPage() {
  return (
    <AdminLayout title="Payments" subtitle="Transaction lookup and payment webhook (ScanPay API)">
      <TransactionWorkspace showWebhook />
    </AdminLayout>
  );
}
