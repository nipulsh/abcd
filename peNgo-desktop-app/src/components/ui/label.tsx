import * as LabelPrimitive from "@radix-ui/react-label";
import { forwardRef, type ElementRef, type ComponentPropsWithoutRef } from "react";

import { cn } from "@/lib/utils";

export const Label = forwardRef<
  ElementRef<typeof LabelPrimitive.Root>,
  ComponentPropsWithoutRef<typeof LabelPrimitive.Root>
>(({ className, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn("text-sm font-medium leading-none text-zinc-800 dark:text-zinc-200", className)}
    {...props}
  />
));
Label.displayName = LabelPrimitive.Root.displayName;
