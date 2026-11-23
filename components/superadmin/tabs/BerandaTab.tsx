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
          <p className="text-3xl font-bold text-[#1e3a8a] mt-2">{totalProgram}</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h3 className="text-gray-500 text-sm font-medium">Total Subkegiatan</h3>
          <p className="text-3xl font-bold text-red-600 mt-2">{totalSubkegiatan}</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <h3 className="text-gray-500 text-sm font-medium">Total Anggaran</h3>
          <p className="text-3xl font-bold text-green-600 mt-2">
            Rp {formatRupiah(totalAnggaran)}
          </p>
        </div>
      </div>

      {/* TABEL REKAPITULASI SELURUH BIDANG */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-gray-800 text-lg">Rekapitulasi Realisasi Seluruh Bidang</h3>
          <div className="flex gap-2">
            <select 
              value={filterTriwulan} 
              onChange={(e) => setFilterTriwulan(e.target.value)}
              className="border border-gray-300 rounded p-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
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
              className="border border-gray-300 rounded p-1.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Semua Bidang</option>
              {DAFTAR_BIDANG.map((b) => (
                <option key={b.id} value={b.id}>{b.nama}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto border border-gray-200 rounded">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-[#1e3a8a] text-white">
                <th className="border p-2">BIDANG</th>
                <th className="border p-2">PROGRAM / KEGIATAN</th>
                <th className="border p-2">INDIKATOR</th>
                <th className="border p-2 text-right">TARGET ANGGARAN</th>
                <th className="border p-2 text-right">REALISASI ANGGARAN</th>
                <th className="border p-2 text-center">CAPAIAN (%)</th>
                <th className="border p-2 text-center">STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filteredSubkegiatan.length === 0 ? (
                <tr>
                  <td colSpan={7} className="border p-4 text-center text-gray-500">
                    Belum ada data realisasi.
                  </td>
                </tr>
              ) : (
                filteredSubkegiatan.map((row) => {
                  const totalAnggaran = Number(row.realisasiAnggaran || 0);
                  const persenKeu = hitungPersentase(totalAnggaran, row.targetAnggaran);
                  
                  const kegiatan = dataList.find(d => d.id === row.parent_id);
                  const program = dataList.find(d => d.id === kegiatan?.parent_id);

                  return (
                    <tr key={row.id} className="bg-[#fef3c7] hover:bg-yellow-100 transition align-top">
                      <td className="border p-2 font-semibold text-[#1e3a8a]">{getNamaBidang(row.bidang_id)}</td>
                      <td className="border p-2">
                        <div className="font-medium">{program?.nama || "-"}</div>
                        <div className="pl-2 text-gray-600">{kegiatan?.nama || "-"}</div>
                        <div className="pl-4 text-gray-500 italic">{row.nama}</div>
                      </td>
                      <td className="border p-2">{row.indikator}</td>
                      <td className="border p-2 text-right">Rp {formatRupiah(row.targetAnggaran)}</td>
                      <td className="border p-2 text-right">Rp {formatRupiah(totalAnggaran)}</td>
                      <td className="border p-2 text-center font-bold">{persenKeu}%</td>
                      <td className="border p-2 text-center">
                        {row.isLocked ? (
                          <span className="bg-red-100 text-red-700 px-2 py-1 rounded font-bold">🔒 Terkunci</span>
                        ) : (
                          <span className="bg-green-100 text-green-700 px-2 py-1 rounded font-bold">✅ Terbuka</span>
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
