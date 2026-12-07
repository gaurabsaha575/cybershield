import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: "default" | "secondary" | "outline" | "low" | "medium" | "high" | "critical";
}) {
  const styles: Record<string, string> = {
    default: "bg-primary text-primary-foreground",
    secondary: "bg-secondary text-secondary-foreground",
    outline: "border border-border text-foreground",
    low: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300 border border-green-300/60",
    medium: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 border border-amber-300/60",
    high: "bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-300 border border-orange-300/60",
    critical: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-300 border border-red-300/60",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        styles[variant],
        className
      )}
      {...props}
    />
  );
}
