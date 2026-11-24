"use client";

import { MasterData } from "@/types/lkk";
import { DAFTAR_BIDANG } from "@/lib/constants";
import { formatRupiah, hitungPersentase } from "@/lib/utils";

interface BerandaTabProps {
  dataList: MasterData[];
  filterBidang: string;
  setFilterBidang: (val: string) => void;
  filterTriwulan: string;
  setFilterTriwulan: (val: string) => void;
  getNamaBidang: (id: string) => string;
}

export default function BerandaTab({
  dataList,
  filterBidang,
  setFilterBidang,
  filterTriwulan,
  setFilterTriwulan,
  getNamaBidang,
}: BerandaTabProps) {
  const totalProgram = dataList.filter(d => d.tipe === "program").length;
  const totalSubkegiatan = dataList.filter(d => d.tipe === "subkegiatan").length;
  const totalAnggaran = dataList
    .filter(d => d.tipe === "subkegiatan")
    .reduce((sum, d) => sum + Number(d.targetAnggaran), 0);

  const filteredSubkegiatan = dataList.filter(
    d => d.tipe === "subkegiatan" && (filterBidang === "" || d.bidang_id === filterBidang)
  );

  return (
    <div className="space-y-8">
      {/* KARTU STATISTIK */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 print:hidden">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h3 className="text-gray-500 text-sm font-medium">Total Program</h3>
          <p className="text-3xl font-bold text-[#1D4ED8] mt-2">{totalProgram}</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h3 className="text-gray-500 text-sm font-medium">Total Subkegiatan</h3>
          <p className="text-3xl font-bold text-red-500 mt-2">{totalSubkegiatan}</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h3 className="text-gray-500 text-sm font-medium">Total Anggaran</h3>
          <p className="text-3xl font-bold text-emerald-600 mt-2">
            Rp {formatRupiah(totalAnggaran)}
          </p>
        </div>
      </div>

      {/* TABEL REKAPITULASI (Desain Baru) */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <div>
            <h3 className="font-bold text-gray-800 text-lg">Rekapitulasi Realisasi Seluruh Bidang</h3>
            <p className="text-sm text-gray-500 mt-1">Data terintegrasi dari input Admin Bidang.</p>
          </div>
          <div className="flex gap-2">
            <select 
              value={filterTriwulan} 
              onChange={(e) => setFilterTriwulan(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-gray-50"
            >
              <option value="Semua">Semua Triwulan</option>
              <option value="TW1">Triwulan 1 (Jan-Mar)</option>
              <option value="TW2">Triwulan 2 (Apr-Jun)</option>
              <option value="TW3">Triwulan 3 (Jul-Sep)</option>
              <option value="TW4">Triwulan 4 (Okt-Des)</option>
            </select>
            <select 
              value={filterBidang} 
              onChange={(e) => setFilterBidang(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-gray-50"
            >
              <option value="">Semua Bidang</option>
              {DAFTAR_BIDANG.map((b) => (
                <option key={b.id} value={b.id}>{b.nama}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="bg-[#1D4ED8] text-white">
                <th className="border-b border-blue-800 p-3 font-semibold">Bidang</th>
                <th className="border-b border-blue-800 p-3 font-semibold">Program / Kegiatan</th>
                <th className="border-b border-blue-800 p-3 font-semibold">Indikator</th>
                <th className="border-b border-blue-800 p-3 text-right font-semibold">Target Anggaran</th>
                <th className="border-b border-blue-800 p-3 text-right font-semibold">Realisasi Anggaran</th>
                <th className="border-b border-blue-800 p-3 text-center font-semibold">Capaian (%)</th>
                <th className="border-b border-blue-800 p-3 text-center font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredSubkegiatan.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-gray-500">
                    Belum ada data realisasi.
                  </td>
                </tr>
              ) : (
                filteredSubkegiatan.map((row, index) => {
                  const totalAnggaranRealisasi = Number(row.realisasiAnggaran || 0);
                  const persenKeu = hitungPersentase(totalAnggaranRealisasi, row.targetAnggaran);
                  
                  const kegiatan = dataList.find(d => d.id === row.parent_id);
                  const program = dataList.find(d => d.id === kegiatan?.parent_id);

                  return (
                    <tr 
                      key={row.id} 
                      className={`hover:bg-[#FBCFE8]/30 transition-colors ${
                        index % 2 === 0 ? "bg-white" : "bg-gray-50"
                      }`}
                    >
                      <td className="p-3 border-b border-gray-200 font-semibold text-[#1D4ED8]">
                        {getNamaBidang(row.bidang_id)}
                      </td>
                      <td className="p-3 border-b border-gray-200">
                        <div className="font-medium text-gray-800">{program?.nama || "-"}</div>
                        <div className="text-xs text-gray-500 mt-1">{kegiatan?.nama || "-"}</div>
                        <div className="text-xs text-gray-400 italic mt-1">{row.nama}</div>
                      </td>
                      <td className="p-3 border-b border-gray-200 text-gray-600">{row.indikator}</td>
                      <td className="p-3 border-b border-gray-200 text-right text-gray-600">
                        Rp {formatRupiah(row.targetAnggaran)}
                      </td>
                      <td className="p-3 border-b border-gray-200 text-right font-semibold text-emerald-600">
                        Rp {formatRupiah(totalAnggaranRealisasi)}
                      </td>
                      <td className="p-3 border-b border-gray-200 text-center font-bold text-[#1D4ED8]">
                        {persenKeu}%
                      </td>
                      <td className="p-3 border-b border-gray-200 text-center">
                        {row.isLocked ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700">
                            🔒 Terkunci
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                            ✅ Terbuka
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}