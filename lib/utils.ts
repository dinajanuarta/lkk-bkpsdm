import { BULAN_LIST } from "./constants";

export const formatRupiah = (val: string | number): string => {
  return Number(val || 0).toLocaleString("id-ID");
};

export const hitungPersentase = (realisasi: string | number, target: string | number): string => {
  const t = Number(target);
  const r = Number(realisasi);
  return t > 0 ? ((r / t) * 100).toFixed(2) : "0.00";
};

export const cekBulanTerkunci = (
  namaBulan: string, 
  lockedPeriods: string[], 
  tahun: string = "2026"
): boolean => {
  const now = new Date();
  const currentMonthIndex = now.getMonth();
  const currentYear = now.getFullYear();
  const selectedMonthIndex = (BULAN_LIST as readonly string[]).indexOf(namaBulan);
  const selectedYear = Number(tahun);

  const isPast = (selectedYear < currentYear) || (selectedYear === currentYear && selectedMonthIndex < currentMonthIndex);
  const monthIndexStr = (selectedMonthIndex + 1).toString().padStart(2, "0");
  const periodKey = `${tahun}-${monthIndexStr}`;
  const isManuallyLocked = lockedPeriods.includes(periodKey);

  return isPast || isManuallyLocked;
};
