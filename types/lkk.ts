export type MasterDataTipe = "program" | "kegiatan" | "subkegiatan";

export interface MasterData {
  id: string;
  parent_id: string | null;
  bidang_id: string;
  // Urusan hanya diisi pada program (kegiatan & sub kegiatan mengikuti programnya)
  urusan_id?: string;
  tipe: MasterDataTipe;
  kode: string;
  nama: string;
  indikator: string;
  targetAnggaran: string;
  targetVolume: string;
  satuan: string;
  realisasiAnggaran: string;
  isLocked: boolean;
  kode_rekening?: string;
  nama_subkegiatan?: string;
  nama_program?: string;
}

export interface Bidang {
  id: string;
  nama: string;
}

export interface Urusan {
  id: string;
  nama: string;
}

export interface RealisasiItem {
  id: string;
  target_id: string;
  nama_indikator?: string;
  bulan: string;
  volume: string;
  penjelasanFisik?: string;
  timestamp?: string;
}

export interface CatatanEvaluasi {
  permasalahan: string;
  upaya: string;
}

export interface AdminAccount {
  id: string;
  username: string;
  password?: string;
  bidang_id: string;
}

export interface ActivityLog {
  id: string;
  waktu: string;
  user: string;
  aksi: string;
  detail: string;
}

export type TriwulanFilter = "Semua" | "TW1" | "TW2" | "TW3" | "TW4";

export interface MasterFormData {
  bidang_id: string;
  program_id: string;
  kegiatan_id: string;
  kode: string;
  nama: string;
  indikator: string;
  targetVol: string;
  satuan: string;
  targetAnggaran: string;
}
