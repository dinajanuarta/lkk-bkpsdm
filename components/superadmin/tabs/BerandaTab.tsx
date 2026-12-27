"use client";

import { useEffect, useState } from "react";
import { BULAN_LIST } from "@/lib/constants";
import { API_ENDPOINTS } from "@/lib/api";
import { formatRupiah } from "@/lib/utils";

type CatatanBulananMap = Record<
  string,
  { permasalahan: string; upaya: string }
>;

type BidangOption = {
  id: number;
  nama_bidang: string;
};

type RealisasiRow = {
  id_target_kinerja: string;
  kode_rekening?: string;
  sub_kegiatan?: {
    nama_sub_kegiatan?: string;
    nama?: string;
  };
  indikator?: {
    nama_indikator?: string;
    nama?: string;
  };
  target?: string | number;
  target_volume?: string | number;
  satuan?: {
    nama_satuan?: string;
    nama?: string;
  };
  realisasi_bulanan?: Record<string, string | null>;
  total_realisasi?: string | number;
};

type KelompokBidang = {
  bidang: {
    id: number;
    nama_bidang: string;
  };
  jumlah_sub_kegiatan: number;
  data: RealisasiRow[];
};

interface BerandaTabProps {
  catatanPerBidang: Record<string, CatatanBulananMap>;
  filterBidang: string;
  setFilterBidang: (val: string) => void;
  selectedTahun: string;

  jumlahProgram: number | null;
  jumlahSubkegiatan: number | null;
  totalAnggaran: number | null;
}

const SEMUA_BULAN = "Semua";
const JUMLAH_KOLOM = 7;

const BULAN_KEY: Record<string, string> = {
  Januari: "januari",
  Februari: "februari",
  Maret: "maret",
  April: "april",
  Mei: "mei",
  Juni: "juni",
  Juli: "juli",
  Agustus: "agustus",
  September: "september",
  Oktober: "oktober",
  November: "november",
  Desember: "desember",
};

const formatAngka = (nilai: number | string | null | undefined) => {
  if (nilai === null || nilai === undefined || nilai === "") return "0";

  const angka = Number(nilai);

  if (!Number.isFinite(angka)) return "0";

  return angka.toLocaleString("id-ID", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  });
};

export default function BerandaTab({
  catatanPerBidang,
  filterBidang,
  setFilterBidang,
  selectedTahun,
  jumlahProgram,
  jumlahSubkegiatan,
  totalAnggaran,
}: BerandaTabProps) {
  const [bulanFilter, setBulanFilter] = useState(SEMUA_BULAN);
  const [daftarBidang, setDaftarBidang] = useState<BidangOption[]>([]);
  const [kelompokBidang, setKelompokBidang] = useState<KelompokBidang[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [tahunBerjalan, setTahunBerjalan] = useState("");

  const labelPeriode =
    bulanFilter === SEMUA_BULAN ? "Semua Bulan" : bulanFilter;

  // Mengambil tahun kalender berjalan setelah komponen dimuat
  useEffect(() => {
    setTahunBerjalan(String(new Date().getFullYear()));
  }, []);

  // Mengambil daftar bidang dari Backend
  useEffect(() => {
    const ambilBidang = async () => {
      try {
        const token = localStorage.getItem("lkk_token");

        const response = await fetch(API_ENDPOINTS.daftarBidang, {
          headers: {
            Accept: "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });

        if (!response.ok) {
          throw new Error("Gagal mengambil daftar bidang.");
        }

        const result = await response.json();
        const data = Array.isArray(result)
          ? result
          : Array.isArray(result.data)
            ? result.data
            : Array.isArray(result.data?.data)
              ? result.data.data
              : [];

        setDaftarBidang(
          data.map((item: any) => ({
            id: Number(item.id),
            nama_bidang: item.nama_bidang,
          }))
        );
      } catch (err) {
        console.error(err);
      }
    };

    ambilBidang();
  }, []);

  // Mengambil rekapitulasi realisasi dari Backend
  useEffect(() => {
    const controller = new AbortController();

    const ambilRekapitulasi = async () => {
      setLoading(true);
      setError("");

      try {
        const token = localStorage.getItem("lkk_token");
        const params = new URLSearchParams({
          tahun: selectedTahun,
        });

        if (filterBidang !== "") {
          params.set("bidang_id", filterBidang);
        }

        const response = await fetch(
          `${API_ENDPOINTS.realisasiTargetBulanan}?${params.toString()}`,
          {
            signal: controller.signal,
            headers: {
              Accept: "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Gagal mengambil data rekapitulasi."
          );
        }

        const data = Array.isArray(result)
          ? result
          : Array.isArray(result.data)
            ? result.data
            : Array.isArray(result.data?.data)
              ? result.data.data
              : [];

        setKelompokBidang(data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        console.error(err);
        setError(
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat mengambil data."
        );
        setKelompokBidang([]);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    ambilRekapitulasi();

    return () => controller.abort();
  }, [selectedTahun, filterBidang]);

  // Menyesuaikan realisasi dengan bulan yang dipilih
  const ambilRealisasi = (row: RealisasiRow) => {
    if (bulanFilter === SEMUA_BULAN) {
      const total = Number(row.total_realisasi ?? 0);

      const adaData = Object.values(row.realisasi_bulanan ?? {}).some(
        (value) => value !== null && value !== undefined
      );

      return { nilai: total, adaData };
    }

    const bulanKey = BULAN_KEY[bulanFilter];
    const nilaiBulan = row.realisasi_bulanan?.[bulanKey] ?? null;

    return {
      nilai: nilaiBulan === null ? 0 : Number(nilaiBulan),
      adaData: nilaiBulan !== null,
    };
  };

  // Total realisasi berdasarkan bulan yang dipilih
  const totalSeluruhBidang = kelompokBidang.reduce(
    (total, kelompok) =>
      total +
      kelompok.data.reduce(
        (subtotal, row) => subtotal + ambilRealisasi(row).nilai,
        0
      ),
    0
  );

  return (
    <div className="space-y-8">
      {/* KARTU SAMBUTAN SUPER ADMIN */}
      <div className="relative isolate overflow-hidden bg-[#1D4ED8] text-white rounded-xl shadow-sm p-5 sm:p-6 space-y-3">        {/* Motif dekoratif background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-36 h-96 w-96 rounded-full border border-white/[0.07]"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-5 -top-28 h-80 w-80 rounded-full border border-white/[0.08]"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-10 -top-16 h-64 w-64 rounded-full border border-white/[0.09]"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -bottom-36 h-72 w-72 rounded-full bg-blue-400/[0.10] blur-2xl"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-1/4 -bottom-24 h-52 w-52 rounded-full bg-sky-300/[0.07] blur-2xl"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[38%] -top-20 h-40 w-40 rounded-full border border-white/[0.06]"
        />

        {/* Konten kartu */}
        <div className="relative z-10">
          <span className="inline-block text-xs font-semibold tracking-wide text-blue-100 bg-white/10 border border-white/20 rounded-md px-3 py-1">
            TAHUN ANGGARAN {tahunBerjalan || "..."}
          </span>
        </div>

        <div className="relative z-10 space-y-2">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-white">
            Selamat datang, Super Admin!
          </h2>

          <p className="text-sm md:text-base text-blue-100">
            Pantau perkembangan kinerja seluruh bidang BKPSDM dalam satu
            tampilan.
          </p>
        </div>
      </div>

      {/* KARTU STATISTIK */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 print:hidden">
        <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-200">
          <h3 className="text-gray-500 text-sm font-medium">
            Total Program
          </h3>
          <p className="text-2xl sm:text-3xl font-bold text-[#1D4ED8] mt-2">
            {jumlahProgram === null ? "-" : jumlahProgram}
          </p>
        </div>

        <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-200">
          <h3 className="text-gray-500 text-sm font-medium">
            Total Subkegiatan
          </h3>
          <p className="text-2xl sm:text-3xl font-bold text-red-500 mt-2">
            {jumlahSubkegiatan === null ? "-" : jumlahSubkegiatan}
          </p>
        </div>

        <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-200 sm:col-span-2 lg:col-span-1">
          <h3 className="text-gray-500 text-sm font-medium">
            Total Anggaran
          </h3>
          <p className="text-2xl sm:text-3xl font-bold text-emerald-600 mt-2 break-words">
            {totalAnggaran === null
              ? "-"
              : `Rp ${formatRupiah(totalAnggaran)}`}
          </p>
        </div>
      </div>

      {/* TABEL REKAPITULASI PER BIDANG */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <div>
            <h3 className="font-bold text-gray-800 text-lg">
              Rekapitulasi Realisasi Seluruh Bidang
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              Data terintegrasi dari input Admin Bidang. Tahun: {selectedTahun}.
              Periode: {labelPeriode}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            <select
              value={bulanFilter}
              onChange={(e) => setBulanFilter(e.target.value)}
              className="flex-1 sm:flex-initial min-w-[140px] border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-gray-50 cursor-pointer"
            >
              <option value={SEMUA_BULAN}>Semua Bulan</option>
              {BULAN_LIST.map((bulan) => (
                <option key={bulan} value={bulan}>
                  {bulan}
                </option>
              ))}
            </select>

            <select
              value={filterBidang}
              onChange={(e) => setFilterBidang(e.target.value)}
              className="flex-1 sm:flex-initial min-w-[140px] border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-gray-50 cursor-pointer"
            >
              <option value="">Semua Bidang</option>
              {daftarBidang.map((bidang) => (
                <option key={bidang.id} value={String(bidang.id)}>
                  {bidang.nama_bidang}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-500">
            Memuat data rekapitulasi...
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-600">
            {error}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full min-w-[760px] text-xs text-left border-collapse">
              <thead className="bg-[#1D4ED8] text-white">
                <tr>
                  <th className="border border-blue-800 p-2 text-center w-10 font-semibold">
                    No
                  </th>
                  <th className="border border-blue-800 p-2 w-36 font-semibold">
                    Kode Rekening
                  </th>
                  <th className="border border-blue-800 p-2 w-56 font-semibold">
                    Sub Kegiatan
                  </th>
                  <th className="border border-blue-800 p-2 min-w-[200px] font-semibold">
                    Indikator/Tolok Ukur Kinerja
                  </th>
                  <th className="border border-blue-800 p-2 text-center w-16 font-semibold">
                    Target
                  </th>
                  <th className="border border-blue-800 p-2 text-center w-20 font-semibold">
                    Satuan
                  </th>
                  <th className="border border-blue-800 p-2 text-center w-28 font-semibold">
                    Realisasi
                    <span className="block text-[10px] font-normal">
                      ({labelPeriode})
                    </span>
                  </th>
                </tr>
              </thead>

              {kelompokBidang.length === 0 ? (
                <tbody>
                  <tr>
                    <td
                      colSpan={JUMLAH_KOLOM}
                      className="border border-gray-200 p-8 text-center text-gray-500"
                    >
                      Belum ada data untuk ditampilkan.
                    </td>
                  </tr>
                </tbody>
              ) : (
                kelompokBidang.map((kelompok) => {
                  const bidang = kelompok.bidang;
                  const rows = kelompok.data ?? [];

                  const subtotal = rows.reduce(
                    (sum, row) => sum + ambilRealisasi(row).nilai,
                    0
                  );

                  const catatanBidang =
                    catatanPerBidang[
                      `BID${String(bidang.id).padStart(3, "0")}`
                    ] ?? {};

                  const bulanDenganCatatan = BULAN_LIST.filter(
                    (bulan) =>
                      catatanBidang[bulan] &&
                      (bulanFilter === SEMUA_BULAN ||
                        bulan === bulanFilter)
                  );

                  return (
                    <tbody key={bidang.id}>
                      <tr className="bg-blue-50">
                        <td
                          colSpan={JUMLAH_KOLOM}
                          className="border border-gray-200 p-2.5 text-sm font-bold text-[#1D4ED8]"
                        >
                          {bidang.nama_bidang}
                          <span className="ml-2 text-xs font-normal text-gray-500">
                            ({rows.length} sub kegiatan)
                          </span>
                        </td>
                      </tr>

                      {rows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={JUMLAH_KOLOM}
                            className="border border-gray-200 p-4 text-center text-gray-500 bg-white"
                          >
                            Belum ada sub kegiatan pada bidang ini.
                          </td>
                        </tr>
                      ) : (
                        rows.map((row, index) => {
                          const realisasi = ambilRealisasi(row);

                          return (
                            <tr
                              key={row.id_target_kinerja}
                              className="hover:bg-gray-50 bg-white align-top"
                            >
                              <td className="border border-gray-200 p-2 text-center text-gray-600">
                                {index + 1}
                              </td>
                              <td className="border border-gray-200 p-2 text-center font-mono text-gray-600">
                                {row.kode_rekening || "-"}
                              </td>
                              <td className="border border-gray-200 p-2 text-gray-700 font-medium">
                                {row.sub_kegiatan?.nama_sub_kegiatan ??
                                  row.sub_kegiatan?.nama ??
                                  "-"}
                              </td>
                              <td className="border border-gray-200 p-2 text-gray-700">
                                {row.indikator?.nama_indikator ??
                                  row.indikator?.nama ??
                                  "-"}
                              </td>
                              <td className="border border-gray-200 p-2 text-center font-bold text-gray-800">
                                {formatAngka(row.target ?? row.target_volume)}
                              </td>
                              <td className="border border-gray-200 p-2 text-center text-gray-600">
                                {row.satuan?.nama_satuan ??
                                  row.satuan?.nama ??
                                  "-"}
                              </td>
                              <td
                                className={`border border-gray-200 p-2 text-center font-bold ${
                                  realisasi.adaData
                                    ? "text-[#1D4ED8] bg-blue-50"
                                    : "text-gray-400"
                                }`}
                              >
                                {realisasi.adaData
                                  ? formatAngka(realisasi.nilai)
                                  : "-"}
                              </td>
                            </tr>
                          );
                        })
                      )}

                      {/* TOTAL PER BIDANG */}
                      <tr className="bg-[#FBCFE8] font-bold text-gray-800">
                        <td
                          colSpan={6}
                          className="border border-gray-200 p-2.5 text-center text-xs uppercase tracking-wide"
                        >
                          Jumlah Total Realisasi — {bidang.nama_bidang}
                        </td>
                        <td className="border border-gray-200 p-2 text-center text-sm">
                          {formatAngka(subtotal)}
                        </td>
                      </tr>

                      {/* CATATAN EVALUASI */}
                      <tr>
                        <td
                          colSpan={JUMLAH_KOLOM}
                          className="border border-gray-200 p-4 bg-white"
                        >
                          <p className="text-sm font-bold text-[#1D4ED8] mb-3">
                            Catatan Evaluasi Kinerja
                            <span className="ml-2 text-xs font-normal text-gray-500">
                              ({labelPeriode})
                            </span>
                          </p>

                          {bulanDenganCatatan.length === 0 ? (
                            <p className="text-sm text-gray-500">
                              {bulanFilter === SEMUA_BULAN
                                ? "Belum ada catatan evaluasi dari bidang ini."
                                : `Belum ada catatan evaluasi bulan ${bulanFilter} dari bidang ini.`}
                            </p>
                          ) : (
                            <div className="space-y-3">
                              {bulanDenganCatatan.map((bulan) => (
                                <div
                                  key={bulan}
                                  className="border border-gray-200 rounded-lg p-3 space-y-2"
                                >
                                  <p className="text-sm font-bold text-gray-800">
                                    {bulan}
                                  </p>
                                  <div>
                                    <p className="text-xs font-bold text-gray-600 mb-1">
                                      PERMASALAHAN ATAU FAKTOR PENGHAMBAT KEBERHASILAN PENCAPAIAN KINERJA :
                                    </p>
                                    <p className="text-sm text-gray-700 whitespace-pre-wrap">
                                      {catatanBidang[bulan].permasalahan || "-"}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-xs font-bold text-gray-600 mb-1">
                                      UPAYA TINDAK LANJUT YANG TELAH DILAKUKAN :
                                    </p>
                                    <p className="text-sm text-gray-700 whitespace-pre-wrap">
                                      {catatanBidang[bulan].upaya || "-"}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    </tbody>
                  );
                })
              )}

              {kelompokBidang.length > 1 && (
                <tfoot>
                  <tr className="bg-[#1D4ED8] font-bold text-white">
                    <td
                      colSpan={6}
                      className="border border-blue-800 p-3 text-center text-sm uppercase tracking-wide"
                    >
                      Jumlah Total Seluruh Bidang
                    </td>
                    <td className="border border-blue-800 p-2 text-center text-sm">
                      {formatAngka(totalSeluruhBidang)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
      </div>
    </div>
  );
}