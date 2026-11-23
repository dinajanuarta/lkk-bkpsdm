import { Bidang } from "@/types/lkk";

export const DAFTAR_BIDANG: Bidang[] = [
  { id: "BID001", nama: "Sekretariat" },
  { id: "BID002", nama: "Mutasi & Penghargaan" },
  { id: "BID003", nama: "PPI" },
  { id: "BID004", nama: "PKAP" },
  { id: "BID005", nama: "PKA" },
];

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
