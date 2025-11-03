import { Decimal } from "@prisma/client/runtime/library";

// ==========================================
// VOLUME CALCULATIONS
// ==========================================

/**
 * Calculate jumlah_volume for a single volume detail
 * Formula: jumlah × volume
 */
export function calculateJumlahVolume(
  jumlah: number | Decimal,
  volume: number | Decimal
): number {
  const j = typeof jumlah === "number" ? jumlah : Number(jumlah);
  const v = typeof volume === "number" ? volume : Number(volume);
  return j * v;
}

/**
 * Calculate total volume from multiple volume details
 * Formula: Σ(jumlah_volume)
 */
export function calculateTotalVolume(
  volumeDetails: Array<{ jumlah_volume: number | Decimal }>
): number {
  return volumeDetails.reduce((sum, detail) => {
    const jv = typeof detail.jumlah_volume === "number" 
      ? detail.jumlah_volume 
      : Number(detail.jumlah_volume);
    return sum + jv;
  }, 0);
}

// ==========================================
// RAB ITEM CALCULATIONS
// ==========================================

/**
 * Calculate jumlah_biaya for a RAB item
 * Formula: harga_satuan × volume_total
 */
export function calculateJumlahBiaya(
  harga_satuan: number | Decimal,
  volume_total: number | Decimal
): number {
  const hs = typeof harga_satuan === "number" ? harga_satuan : Number(harga_satuan);
  const vt = typeof volume_total === "number" ? volume_total : Number(volume_total);
  return hs * vt;
}

// ==========================================
// RAB TOTALS CALCULATIONS
// ==========================================

export interface RABTotals {
  subtotal: number;
  ppn: number;
  ppn_percentage: number;
  grand_total: number;
}

/**
 * Calculate RAB totals (subtotal, PPN, grand total)
 * Formula:
 * - Subtotal = Σ(jumlah_biaya)
 * - PPN = Subtotal × (ppn_percentage / 100)
 * - Grand Total = Subtotal + PPN
 */
export function calculateRABTotals(
  rabItems: Array<{ jumlah_biaya: number | Decimal }>,
  ppn_percentage: number = 11
): RABTotals {
  const subtotal = rabItems.reduce((sum, item) => {
    const jb = typeof item.jumlah_biaya === "number" 
      ? item.jumlah_biaya 
      : Number(item.jumlah_biaya);
    return sum + jb;
  }, 0);

  const ppn = subtotal * (ppn_percentage / 100);
  const grand_total = subtotal + ppn;

  return {
    subtotal,
    ppn,
    ppn_percentage,
    grand_total,
  };
}

// ==========================================
// AHS CALCULATIONS
// ==========================================

export interface AHSBreakdown {
  upah_subtotal: number;
  bahan_subtotal: number;
  alat_subtotal: number;
  subtotal: number;
  jasa_kontraktor: number;
  jasa_kontraktor_percentage: number;
  total_unit_price: number;
}

/**
 * Calculate AHS unit price from components
 * Formula: Σ(resource.price × coefficient) per type
 * Subtotal = Upah + Bahan + Alat
 * Jasa Kontraktor = Subtotal × (jasa_percentage / 100)
 * Total = Subtotal + Jasa Kontraktor
 */
export function calculateAHSUnitPrice(
  components: Array<{
    resource: { type: string; price: number | Decimal };
    coefficient: number | Decimal;
  }>,
  jasa_kontraktor_percentage: number = 10
): AHSBreakdown {
  let upah_subtotal = 0;
  let bahan_subtotal = 0;
  let alat_subtotal = 0;

  components.forEach((comp) => {
    const price = typeof comp.resource.price === "number" 
      ? comp.resource.price 
      : Number(comp.resource.price);
    const coef = typeof comp.coefficient === "number" 
      ? comp.coefficient 
      : Number(comp.coefficient);
    const component_price = price * coef;

    if (comp.resource.type === "UPAH") {
      upah_subtotal += component_price;
    } else if (comp.resource.type === "BAHAN") {
      bahan_subtotal += component_price;
    } else if (comp.resource.type === "ALAT") {
      alat_subtotal += component_price;
    }
  });

  const subtotal = upah_subtotal + bahan_subtotal + alat_subtotal;
  const jasa_kontraktor = subtotal * (jasa_kontraktor_percentage / 100);
  const total_unit_price = subtotal + jasa_kontraktor;

  return {
    upah_subtotal,
    bahan_subtotal,
    alat_subtotal,
    subtotal,
    jasa_kontraktor,
    jasa_kontraktor_percentage,
    total_unit_price,
  };
}

// ==========================================
// FORMATTING HELPERS
// ==========================================

/**
 * Format number as Indonesian Rupiah
 */
export function formatRupiah(amount: number | Decimal): string {
  const num = typeof amount === "number" ? amount : Number(amount);
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
}

/**
 * Format number with thousand separators (no currency)
 */
export function formatNumber(num: number | Decimal): string {
  const n = typeof num === "number" ? num : Number(num);
  return new Intl.NumberFormat("id-ID").format(n);
}

/**
 * Round to 2 decimal places
 */
export function roundToTwo(num: number): number {
  return Math.round(num * 100) / 100;
}

/**
 * Round to 3 decimal places (for volumes)
 */
export function roundToThree(num: number): number {
  return Math.round(num * 1000) / 1000;
}