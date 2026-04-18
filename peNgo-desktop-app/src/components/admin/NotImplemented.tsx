import type { LucideIcon } from "lucide-react";
import { Construction } from "lucide-react";

export function NotImplemented({
  icon: Icon = Construction,
  title,
  description,
}: {
  icon?: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center dark:border-zinc-700 dark:bg-zinc-900">
      <Icon className="mx-auto h-8 w-8 text-zinc-400" />
      <h3 className="mt-3 text-sm font-semibold text-zinc-900 dark:text-zinc-50">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-zinc-600 dark:text-zinc-400">{description}</p>
    </div>
  );
}
