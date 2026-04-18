import { Link } from "@tanstack/react-router";

import { ThemeSegment } from "@/components/ThemeSegment";
import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-4 bg-zinc-50 px-4 dark:bg-zinc-950">
      <div className="absolute right-4 top-4">
        <ThemeSegment />
      </div>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Page not found</h1>
      <p className="max-w-md text-center text-sm text-zinc-600 dark:text-zinc-400">
        That page does not exist in the SmartCheckout admin console.
      </p>
      <Button asChild>
        <Link to="/">Go home</Link>
      </Button>
    </div>
  );
}
