import { BULAN_LIST } from "./constants";

export const formatRupiah = (val: string | number): string => {
  return Number(val || 0).toLocaleString("id-ID");
};

export const hitungPersentase = (realisasi: string | number, target: string | number): string => {
  const t = Number(target);
  const r = Number(realisasi);
  return t > 0 ? ((r / t) * 100).toFixed(2) : "0.00";
};

// FUNGSI BARU: Hanya mengecek apakah periode sudah dikunci manual oleh Super Admin
export const cekBulanTerkunci = (
  namaBulan: string, 
  lockedPeriods: string[], 
  tahun: string = "2026"
): boolean => {
  const selectedMonthIndex = (BULAN_LIST as readonly string[]).indexOf(namaBulan);
  const monthIndexStr = (selectedMonthIndex + 1).toString().padStart(2, "0");
  const periodKey = `${tahun}-${monthIndexStr}`;
  
  // Hanya return TRUE jika Super Admin mengunci manual periode ini
  return lockedPeriods.includes(periodKey);
};
