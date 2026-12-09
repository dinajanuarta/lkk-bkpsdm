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
  perItem: Record<string, Kinerja>;    // key = id program/kegiatan/sub kegiatan/indikator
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

// ambilVolume(idSub) = total realisasi volume sebuah sub kegiatan/indikator pada periode yang dipilih
export const hitungKinerja = (
  data: MasterData[],
  ambilVolume: (idSub: string) => number
): HasilKinerja => {
  const perItem: Record<string, Kinerja> = {};

  // 0) Indikator tambahan di bawah sub kegiatan (bila ada)
  data
    .filter(d => d.tipe === "indikator")
    .forEach(ind => {
      const targetAnggaran = Number(ind.targetAnggaran || 0);
      const realisasiAnggaran = Number(ind.realisasiAnggaran || 0);
      const targetVolume = Number(ind.targetVolume || 0);
      const realisasiVolume = ambilVolume(ind.id);
      perItem[ind.id] = {
        targetAnggaran,
        realisasiAnggaran,
        targetVolume,
        realisasiVolume,
        satuan: ind.satuan,
        persenKeuangan: persen(realisasiAnggaran, targetAnggaran),
        persenOutput: persen(realisasiVolume, targetVolume),
        adaData: true,
      };
    });

  // 1) Sub kegiatan (dasar perhitungan)
  data
    .filter(d => d.tipe === "subkegiatan")
    .forEach(s => {
      const extraIndikator = data
        .filter(d => d.tipe === "indikator" && d.parent_id === s.id)
        .map(ind => perItem[ind.id])
        .filter(Boolean);

      const ownTargetAnggaran = Number(s.targetAnggaran || 0);
      const ownRealisasiAnggaran = Number(s.realisasiAnggaran || 0);
      const targetVolume = Number(s.targetVolume || 0);
      const realisasiVolume = ambilVolume(s.id);

      const targetAnggaran =
        ownTargetAnggaran + extraIndikator.reduce((sum, x) => sum + x.targetAnggaran, 0);
      const realisasiAnggaran =
        ownRealisasiAnggaran + extraIndikator.reduce((sum, x) => sum + x.realisasiAnggaran, 0);

      const ownPersenOutput = persen(realisasiVolume, targetVolume);
      const combinedPersenOutput =
        extraIndikator.length > 0
          ? rataRata([ownPersenOutput, ...extraIndikator.map(x => x.persenOutput)])
          : ownPersenOutput;

      perItem[s.id] = {
        targetAnggaran,
        realisasiAnggaran,
        targetVolume,
        realisasiVolume,
        satuan: s.satuan,
        persenKeuangan: persen(realisasiAnggaran, targetAnggaran),
        persenOutput: combinedPersenOutput,
        adaData: true,
      };
    });

  // 2) Kegiatan = gabungan sub kegiatannya
  data
    .filter(d => d.tipe === "kegiatan")
    .forEach(k => {
      const anak = data
        .filter(d => d.tipe === "subkegiatan" && d.parent_id === k.id)
        .map(s => perItem[s.id])
        .filter(Boolean);
      perItem[k.id] = gabung(anak);
    });

  // 3) Program = gabungan kegiatannya
  data
    .filter(d => d.tipe === "program")
    .forEach(p => {
      const anak = data
        .filter(d => d.tipe === "kegiatan" && d.parent_id === p.id)
        .map(k => perItem[k.id])
        .filter(Boolean);
      perItem[p.id] = gabung(anak);
    });

  // 4) Urusan = KOSONGKAN (0) agar diisi manual lewat tombol Edit
  const perUrusan: Record<string, Kinerja> = {};
  DAFTAR_URUSAN.forEach(u => {
    perUrusan[u.id] = {
      targetAnggaran: 0,
      realisasiAnggaran: 0,
      targetVolume: null,
      realisasiVolume: null,
      satuan: "",
      persenKeuangan: 0,
      persenOutput: 0,
      adaData: false,
    };
  });

  // 5) Total = KOSONGKAN (0) agar diisi manual lewat tombol Edit
  const total: Kinerja = {
    targetAnggaran: 0,
    realisasiAnggaran: 0,
    targetVolume: 100,
    realisasiVolume: 0,
    satuan: "%",
    persenKeuangan: 0,
    persenOutput: 0,
    adaData: false,
  };

  return { perItem, perUrusan, total };
};