import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(value: number | string | null | undefined | { toString(): string }): string {
  if (value === null || value === undefined) return "Rp 0";
  let numValue: number;
  if (typeof value === "string") {
    numValue = parseFloat(value);
  } else if (typeof value === "number") {
    numValue = value;
  } else if (typeof value === "object" && "toString" in value) {
    // Handle Prisma Decimal type
    numValue = parseFloat(value.toString());
  } else {
    return "Rp 0";
  }
  if (isNaN(numValue)) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(numValue);
}
