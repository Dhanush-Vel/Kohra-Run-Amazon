import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// /components/ui and @/lib/utils are standard shadcn conventions so CLI & @/components/ui/* imports resolve predictably.
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
