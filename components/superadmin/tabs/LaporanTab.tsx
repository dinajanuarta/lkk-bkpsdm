"use client";

import React from "react";
import { API_ENDPOINTS } from "@/lib/api";
import { MasterData, RealisasiItem } from "@/types/lkk";
import { BULAN_LIST, DAFTAR_BIDANG } from "@/lib/constants";
import { formatRupiah } from "@/lib/utils";

type CatatanBulananMap = Record<
  string,
  { permasalahan: string; upaya: string }
>;

interface LaporanTabProps {
  dataList: MasterData[];
  riwayatRealisasi: RealisasiItem[];
  catatanPerBidang: Record<string, CatatanBulananMap>;
  filterBulan: string;
  setFilterBulan: (val: string) => void;
  filterBidang: string;
  setFilterBidang: (val: string) => void;
  selectedTahun: string;
  setSelectedTahun: (val: string) => void;
}

interface BarisLaporanBE {
  tingkat: string;
  id: string | number | null;
  kode: string | null;
  nama: string | null;
  indikator: string | null;
  target_anggaran: number | string | null;
  target_volume: number | string | null;
  realisasi_anggaran: number | string | null;
  realisasi_volume: number | string | null;
  satuan: string | null;
  capaian_anggaran: number | string | null;
  capaian_outcome: number | string | null;
  rata_rata_capaian: number | string | null;
}

interface LaporanBackend {
  tahun: number;
  bulan: number;
  nama_bulan: string;
  bidang: unknown;
  kode_bidang_urusan: string;
  kode_unit_organisasi: string;
  unit_organisasi: string;
  jumlah_program: number;
  jumlah_kegiatan: number;
  jumlah_sub_kegiatan: number;
  baris: BarisLaporanBE[];
  permasalahan: string | null;
  upaya_tindak_lanjut: string | null;
}

interface LaporanResponse {
  message?: string;
  data?: LaporanBackend;
}

interface NilaiKinerja {
  targetAnggaran: number;
  targetVolume: number;
  realisasiAnggaran: number;
  realisasiVolume: number;
  persenKeuangan: number;
  persenOutput: number;
}

const NILAI_KOSONG: NilaiKinerja = {
  targetAnggaran: 0,
  targetVolume: 0,
  realisasiAnggaran: 0,
  realisasiVolume: 0,
  persenKeuangan: 0,
  persenOutput: 0,
};

// Kode bidang FE diterjemahkan menjadi ID bidang di database BE.
const BIDANG_ID_MAP: Record<string, number> = {
  BID001: 3, // Sekretariat
  BID002: 7, // MP
  BID003: 4, // PPI
  BID004: 8, // PKA
  BID005: 5, // PKAP
};

export default function LaporanTab({
  filterBulan,
  setFilterBulan,
  filterBidang,
  setFilterBidang,
  selectedTahun,
  setSelectedTahun,
}: LaporanTabProps) {
  const [laporanBackend, setLaporanBackend] =
    React.useState<LaporanBackend | null>(null);

  const [loadingLaporan, setLoadingLaporan] = React.useState(false);
  const [loadingDownload, setLoadingDownload] = React.useState<
    "" | "pdf" | "excel"
  >("");
  const [errorLaporan, setErrorLaporan] = React.useState("");

  const tahunTersedia = [
    new Date().getFullYear().toString(),
    (new Date().getFullYear() - 1).toString(),
  ];

  const bulanAngka = Number(filterBulan);
  const bulanValid =
    Number.isInteger(bulanAngka) && bulanAngka >= 1 && bulanAngka <= 12;

  const namaPeriode = bulanValid ? BULAN_LIST[bulanAngka - 1] : "";

  const labelPeriode = namaPeriode.toUpperCase();

  const bidangTerpilihObj = DAFTAR_BIDANG.find(
    (b) => b.id === filterBidang
  );

  const namaBidangLabel = bidangTerpilihObj
    ? bidangTerpilihObj.nama
    : "Semua Bidang";

  const formatDesimal = (val: number | string) =>
    (Number(val) || 0).toLocaleString("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const buatParameterLaporan = React.useCallback(() => {
    const params = new URLSearchParams();

    params.set("tahun", selectedTahun);
    params.set("bulan", String(bulanAngka));

    if (filterBidang) {
      const bidangId = BIDANG_ID_MAP[filterBidang];

      if (!bidangId) {
        throw new Error(
          `ID database untuk bidang ${filterBidang} belum tersedia.`
        );
      }

      params.set("bidang_id", String(bidangId));
    }

    return params;
  }, [selectedTahun, bulanAngka, filterBidang]);

  // ============================================================
  // AMBIL DATA LAPORAN DARI BACKEND
  // ============================================================
  React.useEffect(() => {
    const controller = new AbortController();

    const ambilLaporan = async () => {
      if (
        !bulanValid ||
        !selectedTahun ||
        !Number.isInteger(Number(selectedTahun))
      ) {
        setLaporanBackend(null);
        return;
      }

      try {
        setLoadingLaporan(true);
        setErrorLaporan("");

        const token = localStorage.getItem("lkk_token");

        if (!token) {
          throw new Error(
            "Token login tidak ditemukan. Silakan login kembali."
          );
        }

        const params = buatParameterLaporan();

        const response = await fetch(
          `${API_ENDPOINTS.laporanLkk}?${params.toString()}`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );

        const result = (await response.json()) as LaporanResponse;

        if (!response.ok) {
          throw new Error(
            result.message || "Gagal mengambil data laporan dari server."
          );
        }

        if (!result.data) {
          throw new Error("Data laporan dari server tidak ditemukan.");
        }

        setLaporanBackend(result.data);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setLaporanBackend(null);
        setErrorLaporan(
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat mengambil laporan."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoadingLaporan(false);
        }
      }
    };

    ambilLaporan();

    return () => {
      controller.abort();
    };
  }, [bulanValid, buatParameterLaporan, selectedTahun]);

  // ============================================================
  // DATA RINCIAN LANGSUNG DARI BACKEND
  // ============================================================
  const barisBackend = laporanBackend?.baris ?? [];

  // Baris rincian mengikuti urutan hierarki yang dikirim backend.
  const barisRincian = barisBackend.filter(
    (row) =>
      row.tingkat === "urusan" ||
      row.tingkat === "program" ||
      row.tingkat === "kegiatan" ||
      row.tingkat === "sub_kegiatan"
  );

  const ubahBarisMenjadiKinerja = (
    row?: BarisLaporanBE
  ): NilaiKinerja => {
    if (!row) return { ...NILAI_KOSONG };

    return {
      targetAnggaran: Number(row.target_anggaran ?? 0),
      targetVolume: Number(row.target_volume ?? 0),
      realisasiAnggaran: Number(row.realisasi_anggaran ?? 0),
      realisasiVolume: Number(row.realisasi_volume ?? 0),
      persenKeuangan: Number(row.capaian_anggaran ?? 0),
      persenOutput: Number(row.capaian_outcome ?? 0),
    };
  };

  const totalBackend = barisBackend.find(
    (row) => row.tingkat === "total"
  );

  const totalKinerja = ubahBarisMenjadiKinerja(totalBackend);

  const programsCount = laporanBackend?.jumlah_program ?? 0;
  const kegiatanCount = laporanBackend?.jumlah_kegiatan ?? 0;
  const subkegiatanCount = laporanBackend?.jumlah_sub_kegiatan ?? 0;

  const rataBaris = (k: NilaiKinerja) =>
    (k.persenKeuangan + k.persenOutput) / 2;

  const totalTargetAnggaran = totalKinerja.targetAnggaran;
  const totalRealisasiAnggaran = totalKinerja.realisasiAnggaran;
  const totalPersenKeu = totalKinerja.persenKeuangan;
  const totalPersenOutput = totalKinerja.persenOutput;

  const totalRataRata = totalBackend
    ? Number(totalBackend.rata_rata_capaian ?? rataBaris(totalKinerja))
    : rataBaris(totalKinerja);

  // ============================================================
  // PENOMORAN HIERARKI BERDASARKAN URUTAN DATA BACKEND
  // ============================================================
  const nomorHierarki = React.useMemo(() => {
    const hasil: Record<string, string> = {};

    let nomorProgram = 0;
    let nomorKegiatan = 0;
    let nomorSubKegiatan = 0;

    barisRincian.forEach((row) => {
      if (row.id === null || row.id === undefined) return;

      const id = String(row.id);

      if (row.tingkat === "program") {
        nomorProgram += 1;
        nomorKegiatan = 0;
        nomorSubKegiatan = 0;
        hasil[id] = String(nomorProgram);
      } else if (row.tingkat === "kegiatan") {
        nomorKegiatan += 1;
        nomorSubKegiatan = 0;
        hasil[id] = `${nomorProgram}.${nomorKegiatan}`;
      } else if (row.tingkat === "sub_kegiatan") {
        nomorSubKegiatan += 1;
        hasil[id] =
          `${nomorProgram}.${nomorKegiatan}.${nomorSubKegiatan}`;
      }
    });

    return hasil;
  }, [barisRincian]);

  // CATATAN LAPORAN DARI BACKEND
  const ubahCatatanMenjadiList = (
    value: string | null | undefined
  ): string[] => {
    if (!value || !value.trim()) return ["-"];

    return value
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);
  };

  const faktorPenghambat = ubahCatatanMenjadiList(
    laporanBackend?.permasalahan
  );

  const upayaTindakLanjut = ubahCatatanMenjadiList(
    laporanBackend?.upaya_tindak_lanjut
  );

  const PENANDA_TANGAN = {
    kota: "Singaraja",
    jabatan1: "Kepala Badan Kepegawaian dan Pengembangan SDM",
    jabatan2: "Kabupaten Buleleng",
    nama: "I Made Dwi Adnyana, S.STP.,M.A.P",
    nip: "197612281996011001",
  };

  const TTD_IMAGE_PATH = "/ttd-stempel.png";

  const tanggalCetak = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // ============================================================
  // DOWNLOAD FILE DARI BACKEND
  // ============================================================
  const handleDownload = async (format: "pdf" | "excel") => {
    try {
      if (!bulanValid) {
        alert("Silakan pilih bulan laporan terlebih dahulu.");
        return;
      }

      setLoadingDownload(format);

      const token = localStorage.getItem("lkk_token");

      if (!token) {
        throw new Error(
          "Token login tidak ditemukan. Silakan login kembali."
        );
      }

      const params = buatParameterLaporan();

      const endpoint =
        format === "pdf"
          ? API_ENDPOINTS.laporanLkkPdf
          : API_ENDPOINTS.laporanLkkExcel;

      const response = await fetch(
        `${endpoint}?${params.toString()}`,
        {
          method: "GET",
          headers: {
            Accept:
              format === "pdf"
                ? "application/pdf"
                : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        let pesan = `Gagal mengunduh laporan ${format.toUpperCase()}.`;

        try {
          const result = await response.json();
          pesan = result.message || pesan;
        } catch {
          // Respons bukan JSON.
        }

        throw new Error(pesan);
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      const contentDisposition = response.headers.get(
        "content-disposition"
      );

      const namaFileMatch = contentDisposition?.match(
        /filename\*?=(?:UTF-8''|")?([^";]+)/i
      );

      const namaFileServer = namaFileMatch?.[1]
        ? decodeURIComponent(
            namaFileMatch[1].replace(/"/g, "")
          )
        : null;

      const slugBidang = bidangTerpilihObj
        ? bidangTerpilihObj.nama.replace(
            /[^a-zA-Z0-9]+/g,
            "_"
          )
        : "Semua_Bidang";

      const namaFileDefault =
        `Laporan_LKK_${slugBidang}_${namaPeriode}_${selectedTahun}.${format === "pdf" ? "pdf" : "xlsx"}`;

      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = namaFileServer || namaFileDefault;

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat mengunduh laporan."
      );
    } finally {
      setLoadingDownload("");
    }
  };

  const handleDownloadExcel = () => handleDownload("excel");
  const handleDownloadPDF = () => handleDownload("pdf");

  // ============================================================
  // BARIS PRATINJAU LANGSUNG DARI DATA BACKEND
  // ============================================================
  const renderBarisUrusan = (row: BarisLaporanBE) => {
    const k = ubahBarisMenjadiKinerja(row);

    return (
      <tr
        key={`urusan-${row.id ?? row.kode}`}
        className="bg-white font-bold text-black align-top"
      >
        <td className="border border-black p-1 text-left">
          {row.kode}
        </td>
        <td colSpan={2} className="border border-black p-1 text-left">
          {(row.nama ?? "").toUpperCase()}
        </td>
        <td className="border border-black p-1">
          {row.indikator}
        </td>
        <td className="border border-black p-1 text-right tabular-nums">
          {formatRupiah(k.targetAnggaran)}
        </td>
        <td className="border border-black p-1"></td>
        <td className="border border-black p-1 text-right tabular-nums">
          {formatRupiah(k.realisasiAnggaran)}
        </td>
        <td className="border border-black p-1"></td>
        <td className="border border-black p-1">
          {row.satuan}
        </td>
        <td className="border border-black p-1 text-center tabular-nums">
          {formatDesimal(k.persenKeuangan)}
        </td>
        <td className="border border-black p-1 text-center tabular-nums">
          {formatDesimal(k.persenOutput)}
        </td>
        <td className="border border-black p-1"></td>
        <td className="border border-black p-1"></td>
        <td className="border border-black p-1"></td>
      </tr>
    );
  };

  const renderBarisInduk = (
    row: BarisLaporanBE,
    warna: string,
    tebal: string
  ) => {
    const k = ubahBarisMenjadiKinerja(row);
    const no =
      row.id !== null && row.id !== undefined
        ? nomorHierarki[String(row.id)] || ""
        : "";
    const isProg = row.tingkat === "program";

    return (
      <tr
        key={`${row.tingkat}-${row.id ?? row.kode}`}
        className={`${warna} ${tebal} align-top`}
      >
        <td className="border border-black p-1 print:p-0.5 text-left whitespace-nowrap print:whitespace-normal print:break-all">
          {row.kode}
        </td>
        <td className="border border-black p-1 print:p-0.5 text-center w-10 print:w-auto">
          {no}
        </td>
        <td
          className={`border border-black p-1 print:p-0.5 text-left break-words ${
            isProg ? "uppercase" : ""
          }`}
        >
          {row.nama}
        </td>
        <td className="border border-black p-1 print:p-0.5 text-left break-words">
          {row.indikator}
        </td>
        <td className="border border-black p-1 print:p-0.5 text-right tabular-nums whitespace-nowrap print:whitespace-normal">
          {formatRupiah(k.targetAnggaran)}
        </td>
        <td className="border border-black p-1 print:p-0.5 text-center tabular-nums">
          {formatDesimal(k.targetVolume)}
        </td>
        <td className="border border-black p-1 print:p-0.5 text-right tabular-nums whitespace-nowrap print:whitespace-normal">
          {formatRupiah(k.realisasiAnggaran)}
        </td>
        <td className="border border-black p-1 print:p-0.5 text-center tabular-nums">
          {formatDesimal(k.realisasiVolume)}
        </td>
        <td className="border border-black p-1 print:p-0.5">
          {row.satuan}
        </td>
        <td className="border border-black p-1 print:p-0.5 text-center tabular-nums">
          {formatDesimal(k.persenKeuangan)}
        </td>
        <td className="border border-black p-1 print:p-0.5 text-center tabular-nums">
          {formatDesimal(k.persenOutput)}
        </td>
        <td className="border border-black p-1 print:p-0.5"></td>
        <td className="border border-black p-1 print:p-0.5"></td>
        <td className="border border-black p-1 print:p-0.5"></td>
      </tr>
    );
  };


const renderBarisSub = (row: BarisLaporanBE) => {
  const k = ubahBarisMenjadiKinerja(row);
  const no =
    row.id !== null && row.id !== undefined
      ? nomorHierarki[String(row.id)] || ""
      : "";

  return (
    <tr
      key={`sub_kegiatan-${row.id ?? row.kode}`}
      className="align-top hover:bg-gray-50 bg-white"
    >
      <td className="border border-black p-1 print:p-0.5 text-left whitespace-nowrap print:whitespace-normal print:break-all">
        {row.kode}
      </td>
      <td className="border border-black p-1 print:p-0.5 text-center w-10 print:w-auto">
        {no}
      </td>
      <td className="border border-black p-1 print:p-0.5 text-left break-words">
        {row.nama}
      </td>
      <td className="border border-black p-1 print:p-0.5 text-left break-words">
        {row.indikator}
      </td>
      <td className="border border-black p-1 print:p-0.5 text-right tabular-nums whitespace-nowrap print:whitespace-normal">
        {formatRupiah(k.targetAnggaran)}
      </td>
      <td className="border border-black p-1 print:p-0.5 text-center tabular-nums">
        {formatDesimal(k.targetVolume)}
      </td>
      <td className="border border-black p-1 print:p-0.5 text-right tabular-nums whitespace-nowrap print:whitespace-normal">
        {formatRupiah(k.realisasiAnggaran)}
      </td>
      <td className="border border-black p-1 print:p-0.5 text-center tabular-nums">
        {formatDesimal(k.realisasiVolume)}
      </td>
      <td className="border border-black p-1 print:p-0.5 break-words">
        {row.satuan}
      </td>
      <td className="border border-black p-1 print:p-0.5 text-center tabular-nums">
        {formatDesimal(k.persenKeuangan)}
      </td>
      <td className="border border-black p-1 print:p-0.5 text-center tabular-nums">
        {formatDesimal(k.persenOutput)}
      </td>
      <td className="border border-black p-1 print:p-0.5"></td>
      <td className="border border-black p-1 print:p-0.5 text-left"></td>
      <td className="border border-black p-1 print:p-0.5 text-left"></td>
    </tr>
  );
};

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6 print:border-0 print:shadow-none print:p-0">
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 8mm; }
          #report-preview,
          #report-preview * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #report-preview table {
            width: 100% !important;
            table-layout: fixed !important;
            font-size: 7.5px !important;
          }
          #report-preview th,
          #report-preview td {
            word-break: break-word;
            overflow-wrap: anywhere;
          }
        }
      `}</style>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 print:hidden">
        <div>
          <h3 className="text-lg font-bold text-gray-800">
            Pratinjau & Cetak Laporan ({namaBidangLabel} · {namaPeriode} · {selectedTahun})
          </h3>
          <p className="text-sm text-gray-500">
            Format mengikuti sheet RINCIAN dan dapat diunduh per bidang maupun seluruh bidang.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={selectedTahun}
            onChange={(e) => setSelectedTahun(e.target.value)}
            className="w-full sm:w-auto border border-gray-300 rounded-lg px-3 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-white cursor-pointer"
          >
            {tahunTersedia.map((th) => (
              <option key={th} value={th}>
                Tahun {th}
              </option>
            ))}
          </select>

          <select
            value={filterBidang}
            onChange={(e) => setFilterBidang(e.target.value)}
            className="flex-1 sm:flex-initial min-w-[140px] border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-white cursor-pointer"
          >
            <option value="">Semua Bidang</option>
            {DAFTAR_BIDANG.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nama}
              </option>
            ))}
          </select>

          <select
            value={filterBulan}
            onChange={(e) => setFilterBulan(e.target.value)}
            className="flex-1 sm:flex-initial min-w-[120px] border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-white cursor-pointer"
          >
            {BULAN_LIST.map((b, index) => (
              <option key={b} value={String(index + 1)}>
                {b}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleDownloadExcel}
            disabled={loadingDownload !== "" || loadingLaporan}
            className="w-full sm:w-auto justify-center bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-semibold px-4 py-2 rounded-lg shadow transition flex items-center gap-2 text-sm cursor-pointer"
          >
            📥{" "}
            {loadingDownload === "excel"
              ? "Mengunduh..."
              : `Download Excel${bidangTerpilihObj ? ` (${bidangTerpilihObj.nama})` : ""}`}
          </button>

          <button
            type="button"
            onClick={handleDownloadPDF}
            disabled={loadingDownload !== "" || loadingLaporan}
            className="w-full sm:w-auto justify-center bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold px-4 py-2 rounded-lg shadow transition flex items-center gap-2 text-sm cursor-pointer"
          >
            📄{" "}
            {loadingDownload === "pdf"
              ? "Mengunduh..."
              : "Cetak PDF"}
          </button>
        </div>
      </div>

      {loadingLaporan && (
        <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700 print:hidden">
          Mengambil data laporan dari server...
        </div>
      )}

      {errorLaporan && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 print:hidden">
          {errorLaporan}
        </div>
      )}

      {/* Tabel Pratinjau */}
      <div className="bg-gray-200 p-2 sm:p-4 md:p-6 rounded border overflow-x-auto flex justify-start xl:justify-center print:bg-white print:p-0 print:border-0 print:overflow-visible print:block">
        <div
          id="report-preview"
          className="bg-white shadow-xl p-5 min-w-[1180px] w-full print:shadow-none print:min-w-0 print:w-full print:p-0"
        >
          <div className="text-center mb-4">
            <h1 className="text-sm font-bold uppercase tracking-wide">
              LAPORAN CAPAIAN PELAKSANAAN PROGRAM/KEGIATAN PERANGKAT DAERAH
            </h1>
          </div>

          <div className="flex justify-between items-start text-[10px] mb-3 gap-4">
            <div className="space-y-1">
              <p>
                <strong>KODE BIDANG URUSAN :</strong>{" "}
                {laporanBackend?.kode_bidang_urusan ||
                  "5.03 KEPEGAWAIAN & 5.04 PENDIDIKAN DAN PELATIHAN"}
              </p>
              <p>
                <strong>UNIT ORGANISASI :</strong>{" "}
                {laporanBackend?.unit_organisasi ||
                  "5.03.5.04.0.00.01.0000 BADAN KEPEGAWAIAN DAN PENGEMBANGAN SUMBER DAYA MANUSIA"}
                {bidangTerpilihObj
                  ? ` (${bidangTerpilihObj.nama.toUpperCase()})`
                  : ""}
              </p>
              <p>
                <strong>LAPORAN CAPAIAN BULAN :</strong> {labelPeriode}
              </p>
              <p>
                <strong>RKA/DPA TAHUN ANGGARAN :</strong> {selectedTahun}
              </p>
            </div>

            <div className="border border-black p-2 space-y-1 w-52 bg-gray-50 shrink-0">
              <div className="flex justify-between">
                <span>JUMLAH PROGRAM</span>
                <span className="font-bold">: {programsCount}</span>
              </div>
              <div className="flex justify-between">
                <span>JUMLAH KEGIATAN</span>
                <span className="font-bold">: {kegiatanCount}</span>
              </div>
              <div className="flex justify-between">
                <span>JUMLAH SUB KEGIATAN</span>
                <span className="font-bold">: {subkegiatanCount}</span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full text-[9px] print:text-[7.5px] text-center border-collapse border border-black">
              <colgroup className="hidden print:table-column-group">
                <col style={{ width: "8.5%" }} />
                <col style={{ width: "3.5%" }} />
                <col style={{ width: "16%" }} />
                <col style={{ width: "15.5%" }} />
                <col style={{ width: "8.5%" }} />
                <col style={{ width: "4.5%" }} />
                <col style={{ width: "8.5%" }} />
                <col style={{ width: "4.5%" }} />
                <col style={{ width: "4.5%" }} />
                <col style={{ width: "4.5%" }} />
                <col style={{ width: "4.5%" }} />
                <col style={{ width: "5.5%" }} />
                <col style={{ width: "5.5%" }} />
                <col style={{ width: "6%" }} />
              </colgroup>

              <thead>
                <tr className="bg-[#B7DEE8] text-black">
                  <th rowSpan={2} className="border border-black p-1 print:p-0.5 align-middle w-[110px] print:w-auto">
                    KODE PROGRAM, KEGIATAN &amp; SUB KEGIATAN
                  </th>
                  <th rowSpan={2} colSpan={2} className="border border-black p-1 print:p-0.5 align-middle min-w-[220px] print:min-w-0">
                    NAMA PROGRAM, KEGIATAN &amp; SUB KEGIATAN
                  </th>
                  <th rowSpan={2} className="border border-black p-1 print:p-0.5 align-middle min-w-[200px] print:min-w-0">
                    INDIKATOR/TOLAK UKUR KINERJA
                  </th>
                  <th colSpan={2} className="border border-black p-1 print:p-0.5">
                    TARGET KINERJA
                  </th>
                  <th colSpan={2} className="border border-black p-1 print:p-0.5">
                    REALISASI KINERJA
                  </th>
                  <th rowSpan={2} className="border border-black p-1 print:p-0.5 align-middle">
                    SATUAN
                  </th>
                  <th colSpan={2} className="border border-black p-1 print:p-0.5">
                    CAPAIAN KINERJA (%)
                  </th>
                  <th rowSpan={2} className="border border-black p-1 print:p-0.5 align-middle w-[75px] print:w-auto">
                    KETERANGAN/ RATA-RATA CAPAIAN KINERJA (%)
                  </th>
                  <th rowSpan={2} className="border border-black p-1 print:p-0.5 align-middle bg-white min-w-[100px] print:min-w-0">
                    Penjelasan Realisasi Keuangan
                  </th>
                  <th rowSpan={2} className="border border-black p-1 print:p-0.5 align-middle bg-white min-w-[100px] print:min-w-0">
                    Penjelasan Realisasi Fisik
                  </th>
                </tr>

                <tr className="bg-[#B7DEE8] text-black">
                  <th className="border border-black p-1">
                    ANGGARAN (Rp)
                  </th>
                  <th className="border border-black p-1">
                    KOEFISIEN/ VOLUME
                  </th>
                  <th className="border border-black p-1">
                    ANGGARAN (Rp)*
                  </th>
                  <th className="border border-black p-1">
                    KOEFISIEN/ VOLUME*
                  </th>
                  <th className="border border-black p-1">
                    ANGGARAN/ KEUANGAN
                  </th>
                  <th className="border border-black p-1">
                    OUTCOME/ OUTPUT
                  </th>
                </tr>

                <tr className="bg-[#FFFF00] font-bold text-black">
                  <td className="border border-black p-0.5">(1)</td>
                  <td colSpan={2} className="border border-black p-0.5">(2)</td>
                  <td className="border border-black p-0.5">(3)</td>
                  <td colSpan={2} className="border border-black p-0.5">(4)</td>
                  <td colSpan={2} className="border border-black p-0.5">(5)</td>
                  <td className="border border-black p-0.5">(6)</td>
                  <td colSpan={2} className="border border-black p-0.5">
                    (7) = (5)/(4)*100
                  </td>
                  <td className="border border-black p-0.5">(8)</td>
                  <td className="border border-black p-0.5 bg-white"></td>
                </tr>
              </thead>

              <tbody>
                {loadingLaporan ? (
                  <tr>
                    <td
                      colSpan={14}
                      className="border border-black p-6 text-center text-gray-500 bg-white"
                    >
                      Memuat data laporan...
                    </td>
                  </tr>
                ) : errorLaporan ? (
                  <tr>
                    <td
                      colSpan={14}
                      className="border border-black p-6 text-center text-red-600 bg-white"
                    >
                      Data laporan gagal dimuat.
                    </td>
                  </tr>
                ) : barisRincian.length === 0 ? (
                  <tr>
                    <td
                      colSpan={14}
                      className="border border-black p-6 text-center text-gray-500 bg-white"
                    >
                      Belum ada data untuk {namaBidangLabel}.
                    </td>
                  </tr>
                ) : (
                  barisRincian.map((row) => {
                    if (row.tingkat === "urusan") {
                      return renderBarisUrusan(row);
                    }

                    if (row.tingkat === "program") {
                      return renderBarisInduk(
                        row,
                        "bg-[#F79646]",
                        "font-bold"
                      );
                    }

                    if (row.tingkat === "kegiatan") {
                      return renderBarisInduk(
                        row,
                        "bg-[#FDEADA]",
                        "font-semibold"
                      );
                    }

                    if (row.tingkat === "sub_kegiatan") {
                      return renderBarisSub(row);
                    }

                    return null;
                  })
                )}

                <tr className="bg-[#B7DEE8] font-bold">
                  <td
                    colSpan={4}
                    className="border border-black p-1 text-right"
                  >
                    JUMLAH TOTAL
                  </td>
                  <td className="border border-black p-1 text-right tabular-nums">
                    {formatRupiah(totalTargetAnggaran)}
                  </td>
                  <td className="border border-black p-1 text-center tabular-nums">
                    {formatDesimal(100)}
                  </td>
                  <td className="border border-black p-1 text-right tabular-nums">
                    {formatRupiah(totalRealisasiAnggaran)}
                  </td>
                  <td className="border border-black p-1 text-center tabular-nums">
                    {formatDesimal(totalPersenOutput)}
                  </td>
                  <td className="border border-black p-1"></td>
                  <td className="border border-black p-1 text-center tabular-nums">
                    {formatDesimal(totalPersenKeu)}
                  </td>
                  <td className="border border-black p-1 text-center tabular-nums">
                    {formatDesimal(totalPersenOutput)}
                  </td>
                  <td className="border border-black p-1 text-center tabular-nums">
                    {formatDesimal(totalRataRata)}
                  </td>
                  <td className="border border-black p-1 bg-white"></td>
                  <td className="border border-black p-1 bg-white"></td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="border border-black border-t-0 p-1.5 text-[9px] space-y-1">
            <p className="font-bold">
              FAKTOR PENGHAMBAT KEBERHASILAN PENCAPAIAN KINERJA :
            </p>

            {faktorPenghambat.map((t, i) => (
              <p key={i} className="whitespace-pre-wrap">
                {i + 1}. {t}
              </p>
            ))}

            <p className="font-bold pt-1">
              UPAYA TINDAK LANJUT YANG TELAH DILAKUKAN PERANGKAT DAERAH :
            </p>

            {upayaTindakLanjut.map((t, i) => (
              <p key={i} className="whitespace-pre-wrap">
                {i + 1}. {t}
              </p>
            ))}
          </div>

          <div className="flex justify-end mt-6 text-[10px] print:break-inside-avoid">
            <div className="w-80">
              <p>
                {PENANDA_TANGAN.kota}, {tanggalCetak}
              </p>
              <p>{PENANDA_TANGAN.jabatan1}</p>
              <p>{PENANDA_TANGAN.jabatan2}</p>

              <div className="h-24 flex items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={TTD_IMAGE_PATH}
                  alt=""
                  className="h-24 object-contain"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>

              <p className="font-bold underline">
                {PENANDA_TANGAN.nama}
              </p>
              <p>Nip. {PENANDA_TANGAN.nip}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}