"use client";

import { RealisasiItem } from "@/types/lkk";

interface AdminBerandaTabProps {
  totalTargetKeseluruhan: number;
  totalRealisasiKeseluruhan: number;
  persenTotalBidang: string;
  riwayat: RealisasiItem[];
}

export default function AdminBerandaTab({
  totalTargetKeseluruhan,
  totalRealisasiKeseluruhan,
  persenTotalBidang,
  riwayat,
}: AdminBerandaTabProps) {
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

      {/* TABEL RINGKASAN REALISASI */}
      <div className="bg-white border rounded-xl shadow-sm overflow-hidden mt-8">
        <div className="p-4 border-b bg-gray-50">
          <h3 className="font-bold text-gray-800">Ringkasan Realisasi Tersimpan</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-gray-100 text-gray-700">
              <tr>
                <th className="border p-3">Indikator</th>
                <th className="border p-3">Bulan</th>
                <th className="border p-3 text-center">Volume</th>
                <th className="border p-3">Penjelasan Fisik</th>
                <th className="border p-3">Waktu Input</th>
              </tr>
            </thead>
            <tbody>
              {riwayat.length === 0 ? (
                <tr>
                  <td colSpan={5} className="border p-6 text-center text-gray-500">
                    Belum ada realisasi yang diinput.
                  </td>
                </tr>
              ) : (
                riwayat.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="border p-3 font-medium">{r.nama_indikator}</td>
                    <td className="border p-3">{r.bulan}</td>
                    <td className="border p-3 text-center font-bold">{r.volume}</td>
                    <td className="border p-3">{r.penjelasanFisik || "-"}</td>
                    <td className="border p-3 text-xs text-gray-500">{r.timestamp}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
