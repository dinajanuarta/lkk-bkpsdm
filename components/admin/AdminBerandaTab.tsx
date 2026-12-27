"use client";

import { useEffect, useState } from "react";
import { MasterData, RealisasiItem } from "@/types/lkk";
import { BULAN_LIST } from "@/lib/constants";
import { getCurrentUser, getNamaBidang } from "@/lib/auth";

type CatatanBulananMap = Record<string, { permasalahan: string; upaya: string }>;

interface AdminBerandaTabProps {
  totalTargetKeseluruhan: number;
  totalRealisasiKeseluruhan: number;
  persenTotalBidang: string;
  totalProgram?: number;
  totalSubkegiatan?: number;
  totalAnggaran?: number;
  daftarTarget: MasterData[];
  riwayat: RealisasiItem[];
  catatanBulanan: CatatanBulananMap;
}

const SEMUA_BULAN = "Semua";

export default function AdminBerandaTab({
  totalTargetKeseluruhan,
  totalRealisasiKeseluruhan,
  persenTotalBidang,
  totalProgram,
  totalSubkegiatan,
  totalAnggaran,
  daftarTarget,
  riwayat,
  catatanBulanan,
}: AdminBerandaTabProps) {
  const [bulanFilter, setBulanFilter] = useState<string>(SEMUA_BULAN);

  const [infoSambutan, setInfoSambutan] = useState({
    namaBidang: "Bidang",
    tahun: "",
    bulan: "",
  });

  useEffect(() => {
    const user = getCurrentUser();

    const namaBidang =
      user?.bidang_nama ||
      (user?.bidang_id ? getNamaBidang(user.bidang_id) : "Bidang");

    const sekarang = new Date();

    const namaBulan = sekarang.toLocaleDateString("id-ID", {
      month: "long",
    });

    setInfoSambutan({
      namaBidang,
      tahun: String(sekarang.getFullYear()),
      bulan: namaBulan.charAt(0).toUpperCase() + namaBulan.slice(1),
    });
  }, []);

  const labelPeriode = bulanFilter === SEMUA_BULAN ? "Semua Bulan" : bulanFilter;

  const formatAngka = (nilai: number) =>
    new Intl.NumberFormat("id-ID", {
      maximumFractionDigits: 0,
    }).format(nilai);

  const formatPersentase = (nilai: string) => {
    const angkaPersen = Number(nilai);

    if (!Number.isFinite(angkaPersen)) return "0,00%";

    return `${angkaPersen.toLocaleString("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}%`;
  };

  const formatRupiah = (nilai: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(nilai);

  // Rekap hanya menampilkan Sub Kegiatan sesuai bulan yang dipilih.
  const rows = daftarTarget
    .filter((target) => target.tipe === "subkegiatan")
    .map((target) => {
      const realisasiTerpilih = riwayat.filter(
        (r) =>
          r.target_id === target.id &&
          (bulanFilter === SEMUA_BULAN || r.bulan === bulanFilter)
      );

      const totalRealisasi = realisasiTerpilih.reduce(
        (sum, r) => sum + Number(r.volume),
        0
      );

      return {
        target,
        totalRealisasi,
        adaData: realisasiTerpilih.length > 0,
      };
    });

  const totalRealisasiTabel = rows.reduce((sum, r) => sum + r.totalRealisasi, 0);

  // Catatan evaluasi sesuai bulan yang dipilih
  const bulanDenganCatatan = BULAN_LIST.filter(
    (b) => catatanBulanan[b] && (bulanFilter === SEMUA_BULAN || b === bulanFilter)
  );

  const tampilkanKartuTambahan =
    totalProgram !== undefined &&
    totalSubkegiatan !== undefined &&
    totalAnggaran !== undefined;

  return (
    <div className="space-y-6">
      {/* KARTU SAMBUTAN */}
      <div className="relative isolate overflow-hidden bg-[#1D4ED8] text-white rounded-xl shadow-sm p-5 sm:p-6 space-y-3">
        {/* Motif dekoratif */}
        <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full border border-white/10 bg-white/[0.04]" />
        <div className="absolute -right-4 -top-10 h-44 w-44 rounded-full border border-white/15 bg-white/[0.05]" />
        <div className="absolute right-10 -bottom-20 h-48 w-48 rounded-full border border-white/10 bg-blue-300/[0.08] blur-sm" />

        <div className="relative z-10">
          <span className="inline-block text-xs font-semibold tracking-wide text-blue-100 bg-white/10 border border-white/20 rounded-md px-3 py-1">
            TAHUN ANGGARAN {infoSambutan.tahun}
          </span>
        </div>

        <div className="relative z-10 space-y-2">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-white">
            Selamat datang, Admin {infoSambutan.namaBidang}!
          </h2>

          <p className="text-sm md:text-base text-blue-100">
            Berikut ringkasan kinerja Bidang {infoSambutan.namaBidang} hingga{" "}
            {infoSambutan.bulan} {infoSambutan.tahun}.
          </p>
        </div>
      </div>

      {/* KARTU STATISTIK */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="bg-blue-50 border border-blue-200 p-4 sm:p-6 rounded-xl shadow-sm">
          <h3 className="text-blue-800 text-sm font-semibold">Total Target Volume</h3>
          <p className="text-2xl sm:text-3xl font-bold text-blue-900 mt-2">
            {formatAngka(totalTargetKeseluruhan)}
          </p>
        </div>

        <div className="bg-green-50 border border-green-200 p-4 sm:p-6 rounded-xl shadow-sm">
          <h3 className="text-green-800 text-sm font-semibold">Total Realisasi Volume</h3>
          <p className="text-2xl sm:text-3xl font-bold text-green-900 mt-2">
            {formatAngka(totalRealisasiKeseluruhan)}
          </p>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 p-4 sm:p-6 rounded-xl shadow-sm">
          <h3 className="text-yellow-800 text-sm font-semibold">Persentase Capaian</h3>
          <p className="text-2xl sm:text-3xl font-bold text-yellow-900 mt-2">
            {formatPersentase(persenTotalBidang)}
          </p>
        </div>

        {tampilkanKartuTambahan && (
          <>
            <div className="bg-purple-50 border border-purple-200 p-4 sm:p-6 rounded-xl shadow-sm">
              <h3 className="text-purple-800 text-sm font-semibold">Total Program</h3>
              <p className="text-2xl sm:text-3xl font-bold text-purple-900 mt-2">{totalProgram}</p>
            </div>

            <div className="bg-indigo-50 border border-indigo-200 p-4 sm:p-6 rounded-xl shadow-sm">
              <h3 className="text-indigo-800 text-sm font-semibold">Total Subkegiatan</h3>
              <p className="text-2xl sm:text-3xl font-bold text-indigo-900 mt-2">{totalSubkegiatan}</p>
            </div>

            <div className="bg-orange-50 border border-orange-200 p-4 sm:p-6 rounded-xl shadow-sm">
              <h3 className="text-orange-800 text-sm font-semibold">Total Anggaran</h3>
              <p className="text-xl sm:text-2xl font-bold text-orange-900 mt-2 break-words">{formatRupiah(totalAnggaran)}</p>
            </div>
          </>
        )}
      </div>

      {/* TABEL REKAPITULASI REALISASI */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden mt-8">
        <div className="p-4 border-b bg-gray-50 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h3 className="font-bold text-gray-800">Rekapitulasi Realisasi</h3>
            <p className="text-xs text-gray-500">Periode: {labelPeriode}</p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="filter-bulan" className="text-sm font-medium text-gray-600">
              Pilih Bulan:
            </label>
            <select
              id="filter-bulan"
              value={bulanFilter}
              onChange={(e) => setBulanFilter(e.target.value)}
              className="border border-gray-300 rounded p-2 text-sm outline-none focus:ring-2 focus:ring-[#1D4ED8] cursor-pointer"
            >
              <option value={SEMUA_BULAN}>Semua Bulan</option>
              {BULAN_LIST.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-xs text-left border-collapse">
            <thead className="bg-[#1D4ED8] text-white">
              <tr>
                <th className="border border-blue-800 p-2 text-center w-10 font-semibold">No</th>
                <th className="border border-blue-800 p-2 w-36 font-semibold">Kode Rekening</th>
                <th className="border border-blue-800 p-2 w-56 font-semibold">Sub Kegiatan</th>
                <th className="border border-blue-800 p-2 min-w-[200px] font-semibold">Indikator/Tolok Ukur Kinerja</th>
                <th className="border border-blue-800 p-2 text-center w-16 font-semibold">Target</th>
                <th className="border border-blue-800 p-2 text-center w-20 font-semibold">Satuan</th>
                <th className="border border-blue-800 p-2 text-center w-28 font-semibold">
                  Realisasi
                  <span className="block text-[10px] font-normal">({labelPeriode})</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="border border-gray-200 p-8 text-center text-gray-500 bg-white">
                    Belum ada target yang tersedia. Pastikan Super Admin sudah menginput dan mengunci target.
                  </td>
                </tr>
              ) : (
                rows.map(({ target, totalRealisasi, adaData }, index) => (
                  <tr key={target.id} className="hover:bg-gray-50 bg-white align-top">
                    <td className="border border-gray-200 p-2 text-center text-gray-600">{index + 1}</td>
                    <td className="border border-gray-200 p-2 text-center font-mono text-gray-600">{target.kode || "-"}</td>
                    <td className="border border-gray-200 p-2 text-gray-700 font-medium">{target.nama}</td>
                    <td className="border border-gray-200 p-2 text-gray-700">{target.indikator}</td>
                    <td className="border border-gray-200 p-2 text-center font-bold text-gray-800">
                      {formatAngka(Number(target.targetVolume))}
                    </td>
                    <td className="border border-gray-200 p-2 text-center text-gray-600">{target.satuan}</td>
                    <td
                      className={`border border-gray-200 p-2 text-center font-bold ${
                        adaData ? "text-[#1D4ED8] bg-blue-50" : "text-gray-400"
                      }`}
                    >
                      {adaData ? formatAngka(totalRealisasi) : "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {rows.length > 0 && (
              <tfoot>
                <tr className="bg-[#FBCFE8] font-bold text-gray-800">
                  <td colSpan={6} className="border border-gray-200 p-3 text-center text-sm uppercase tracking-wide">
                    Jumlah Total Bidang
                  </td>
                  <td className="border border-gray-200 p-2 text-center text-sm">
                    {formatAngka(totalRealisasiTabel)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* CATATAN EVALUASI KINERJA */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-4 sm:p-6 space-y-4">
        <div>
          <h3 className="font-bold text-lg text-[#1D4ED8]">Catatan Evaluasi Kinerja</h3>
          <p className="text-xs text-gray-500">Periode: {labelPeriode}</p>
        </div>

        {bulanDenganCatatan.length === 0 ? (
          <p className="text-sm text-gray-500">
            {bulanFilter === SEMUA_BULAN
              ? "Belum ada catatan evaluasi yang diinput."
              : `Belum ada catatan evaluasi untuk bulan ${bulanFilter}.`}
          </p>
        ) : (
          bulanDenganCatatan.map((bulan) => (
            <div key={bulan} className="border border-gray-200 rounded-lg p-4 space-y-3">
              <p className="text-sm font-bold text-gray-800">{bulan}</p>
              <div>
                <p className="text-xs font-bold text-gray-600 mb-1">
                  PERMASALAHAN ATAU FAKTOR PENGHAMBAT KEBERHASILAN PENCAPAIAN KINERJA :
                </p>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">
                  {catatanBulanan[bulan].permasalahan || "-"}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold text-gray-600 mb-1">
                  UPAYA TINDAK LANJUT YANG TELAH DILAKUKAN :
                </p>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">
                  {catatanBulanan[bulan].upaya || "-"}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}