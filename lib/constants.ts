import { Bidang, Urusan } from "@/types/lkk";

export const DAFTAR_BIDANG: Bidang[] = [
  { id: "BID001", nama: "Sekretariat" },
  { id: "BID002", nama: "Mutasi & Penghargaan" },
  { id: "BID003", nama: "PPI" },
  { id: "BID004", nama: "PKAP" },
  { id: "BID005", nama: "PKA" },
];

// Urusan pemerintahan (kode mengikuti awalan kode program, mis. 5.03.01 → 5.03)
export const DAFTAR_URUSAN: Urusan[] = [
  { id: "5.03", nama: "Kepegawaian" },
  { id: "5.04", nama: "Pendidikan dan Pelatihan" },
];

// Urusan sebuah program: pakai urusan_id bila ada, jika tidak ditebak dari awalan kode
// (supaya data lama yang belum punya urusan_id tetap terbaca)
export const cariUrusanId = (item: { urusan_id?: string; kode: string }): string =>
  item.urusan_id || DAFTAR_URUSAN.find(u => item.kode.startsWith(u.id))?.id || "";

// Apakah program ini cocok dengan urusan yang dipilih?
// Tanpa pilihan urusan, semua cocok. Program yang urusannya tidak dikenal ikut tampil.
export const cocokUrusan = (item: { urusan_id?: string; kode: string }, urusanId: string): boolean => {
  if (!urusanId) return true;
  const urusanItem = cariUrusanId(item);
  return urusanItem === "" || urusanItem === urusanId;
};

export const BULAN_LIST = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni", 
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
] as const;

export type NamaBulan = typeof BULAN_LIST[number];

export const TRIWULAN_MAP: Record<string, readonly string[]> = {
  "TW1": ["Januari", "Februari", "Maret"],
  "TW2": ["April", "Mei", "Juni"],
  "TW3": ["Juli", "Agustus", "September"],
  "TW4": ["Oktober", "November", "Desember"],
};