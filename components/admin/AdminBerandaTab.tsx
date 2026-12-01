"use client";

import { useState } from "react";
import { MasterData, RealisasiItem } from "@/types/lkk";
import { BULAN_LIST } from "@/lib/constants";

// Catatan evaluasi disimpan per bulan: { "November": { permasalahan, upaya }, ... }
type CatatanBulananMap = Record<string, { permasalahan: string; upaya: string }>;

interface AdminBerandaTabProps {
  totalTargetKeseluruhan: number;
  totalRealisasiKeseluruhan: number;
  persenTotalBidang: string;
  daftarTarget: MasterData[];
  riwayat: RealisasiItem[];
  catatanBulanan: CatatanBulananMap;
}

const SEMUA_BULAN = "Semua";

export default function AdminBerandaTab({
  totalTargetKeseluruhan,
  totalRealisasiKeseluruhan,
  persenTotalBidang,
  daftarTarget,
  riwayat,
  catatanBulanan,
}: AdminBerandaTabProps) {
  const [bulanFilter, setBulanFilter] = useState<string>(SEMUA_BULAN);
  const labelPeriode = bulanFilter === SEMUA_BULAN ? "Semua Bulan" : bulanFilter;

  // Rekap per sub kegiatan sesuai bulan yang dipilih
  const rows = daftarTarget.map((target) => {
    const realisasiTerpilih = riwayat.filter(
      (r) => r.target_id === target.id && (bulanFilter === SEMUA_BULAN || r.bulan === bulanFilter)
    );
    const totalRealisasi = realisasiTerpilih.reduce((sum, r) => sum + Number(r.volume), 0);
    return { target, totalRealisasi, adaData: realisasiTerpilih.length > 0 };
  });

  const totalRealisasiTabel = rows.reduce((sum, r) => sum + r.totalRealisasi, 0);

  // Catatan evaluasi sesuai bulan yang dipilih (urut Januari → Desember)
  const bulanDenganCatatan = BULAN_LIST.filter(
    (b) => catatanBulanan[b] && (bulanFilter === SEMUA_BULAN || b === bulanFilter)
  );

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-[#1e3a8a]">Dashboard Admin Bidang</h2>

      {/* KARTU STATISTIK */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-blue-50 border border-blue-200 p-6 rounded-xl shadow-sm">
          <h3 className="text-blue-800 text-sm font-semibold">Total Target Volume</h3>
          <p className="text-3xl font-bold text-blue-900 mt-2">{totalTargetKeseluruhan}</p>
        </div>
        <div className="bg-green-50 border border-green-200 p-6 rounded-xl shadow-sm">
          <h3 className="text-green-800 text-sm font-semibold">Total Realisasi Volume</h3>
          <p className="text-3xl font-bold text-green-900 mt-2">{totalRealisasiKeseluruhan}</p>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 p-6 rounded-xl shadow-sm">
          <h3 className="text-yellow-800 text-sm font-semibold">Persentase Capaian</h3>
          <p className="text-3xl font-bold text-yellow-900 mt-2">{persenTotalBidang}%</p>
        </div>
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
          <table className="w-full text-xs text-left border-collapse">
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
                    <td className="border border-gray-200 p-2 text-center font-bold text-gray-800">{target.targetVolume}</td>
                    <td className="border border-gray-200 p-2 text-center text-gray-600">{target.satuan}</td>
                    <td
                      className={`border border-gray-200 p-2 text-center font-bold ${
                        adaData ? "text-[#1D4ED8] bg-blue-50" : "text-gray-400"
                      }`}
                    >
                      {adaData ? totalRealisasi : "-"}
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
                  <td className="border border-gray-200 p-2 text-center text-sm">{totalRealisasiTabel}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* CATATAN EVALUASI KINERJA (sesuai bulan yang dipilih) */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6 space-y-4">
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