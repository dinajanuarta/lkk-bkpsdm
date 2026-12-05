import { MasterData } from "@/types/lkk";
import { DAFTAR_URUSAN, cariUrusanId } from "@/lib/constants";

// Satu baris kinerja (dipakai untuk sub kegiatan, kegiatan, program, urusan, dan total)
export interface Kinerja {
  targetAnggaran: number;
  realisasiAnggaran: number;
  targetVolume: number | null;     // null = tidak ada (baris urusan)
  realisasiVolume: number | null;
  satuan: string;
  persenKeuangan: number;          // realisasi anggaran / target anggaran × 100
  persenOutput: number;            // capaian outcome/output
  adaData: boolean;                // punya turunan (dipakai untuk rata-rata induknya)
}

export interface HasilKinerja {
  perItem: Record<string, Kinerja>;    // key = id program/kegiatan/sub kegiatan
  perUrusan: Record<string, Kinerja>;  // key = id urusan (mis. "5.03")
  total: Kinerja;                      // jumlah seluruh urusan
}

const persen = (bagian: number, total: number) => (total > 0 ? (bagian / total) * 100 : 0);
const rataRata = (angka: number[]) =>
  angka.length > 0 ? angka.reduce((sum, x) => sum + x, 0) / angka.length : 0;

// Menggabungkan baris-baris turunan menjadi satu baris induk:
// - anggaran (target & realisasi) = dijumlahkan
// - capaian output = rata-rata capaian output turunannya
// - target volume = 100 dan satuan "%", sehingga realisasi volume = capaian output
// - baris urusan tidak punya volume dan satuan
const gabung = (anak: Kinerja[], tanpaVolume = false): Kinerja => {
  const targetAnggaran = anak.reduce((sum, a) => sum + a.targetAnggaran, 0);
  const realisasiAnggaran = anak.reduce((sum, a) => sum + a.realisasiAnggaran, 0);
  const output = rataRata(anak.filter(a => a.adaData).map(a => a.persenOutput));
  return {
    targetAnggaran,
    realisasiAnggaran,
    targetVolume: tanpaVolume ? null : 100,
    realisasiVolume: tanpaVolume ? null : output,
    satuan: tanpaVolume ? "" : "%",
    persenKeuangan: persen(realisasiAnggaran, targetAnggaran),
    persenOutput: output,
    adaData: anak.length > 0,
  };
};

// ambilVolume(idSub) = total realisasi volume sebuah sub kegiatan pada periode yang dipilih
export const hitungKinerja = (
  data: MasterData[],
  ambilVolume: (idSub: string) => number
): HasilKinerja => {
  const perItem: Record<string, Kinerja> = {};

  // 1) Sub kegiatan (dasar perhitungan)
  data
    .filter(d => d.tipe === "subkegiatan")
    .forEach(s => {
      const targetAnggaran = Number(s.targetAnggaran || 0);
      const realisasiAnggaran = Number(s.realisasiAnggaran || 0);
      const targetVolume = Number(s.targetVolume || 0);
      const realisasiVolume = ambilVolume(s.id);
      perItem[s.id] = {
        targetAnggaran,
        realisasiAnggaran,
        targetVolume,
        realisasiVolume,
        satuan: s.satuan,
        persenKeuangan: persen(realisasiAnggaran, targetAnggaran),
        persenOutput: persen(realisasiVolume, targetVolume),
        adaData: true,
      };
    });

  // 2) Kegiatan = gabungan sub kegiatannya
  data
    .filter(d => d.tipe === "kegiatan")
    .forEach(k => {
      const anak = data
        .filter(d => d.tipe === "subkegiatan" && d.parent_id === k.id)
        .map(s => perItem[s.id]);
      perItem[k.id] = gabung(anak);
    });

  // 3) Program = gabungan kegiatannya
  data
    .filter(d => d.tipe === "program")
    .forEach(p => {
      const anak = data
        .filter(d => d.tipe === "kegiatan" && d.parent_id === p.id)
        .map(k => perItem[k.id]);
      perItem[p.id] = gabung(anak);
    });

  // 4) Urusan = gabungan program pada urusan tersebut (semua bidang)
  const perUrusan: Record<string, Kinerja> = {};
  DAFTAR_URUSAN.forEach(u => {
    const anak = data
      .filter(d => d.tipe === "program" && cariUrusanId(d) === u.id)
      .map(p => perItem[p.id]);
    perUrusan[u.id] = gabung(anak, true);
  });

  // 5) Total = gabungan seluruh urusan yang punya data
  const total = gabung(Object.values(perUrusan).filter(u => u.adaData));

  return { perItem, perUrusan, total };
};
