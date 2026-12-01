"use client";

import React from "react";
import { MasterData, RealisasiItem } from "@/types/lkk";
import { DAFTAR_BIDANG, BULAN_LIST } from "@/lib/constants";
import { formatRupiah, hitungPersentase } from "@/lib/utils";

interface RekapitulasiTabProps {
  dataList: MasterData[];
  filterBidang: string;
  setFilterBidang: (val: string) => void;
  filterBulan: string;      // <-- Ganti dari Triwulan
  setFilterBulan: (val: string) => void; // <-- Ganti dari Triwulan
  getRealisasiByPeriode: (targetId: string) => RealisasiItem[];
}

export default function RekapitulasiTab({
  dataList,
  filterBidang,
  setFilterBidang,
  filterBulan,
  setFilterBulan,
  getRealisasiByPeriode,
}: RekapitulasiTabProps) {
  const filteredPrograms = dataList.filter(
    d => d.tipe === "program" && (filterBidang === "" || d.bidang_id === filterBidang)
  );

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-20">
      
      {/* HEADER FILTER */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h3 className="text-2xl font-bold text-[#1D4ED8]">Rekapitulasi Realisasi LKK</h3>
          <p className="text-sm text-gray-500 mt-1">Gabungan data Target dan Realisasi berdasarkan Bulan.</p>
        </div>
        <div className="flex gap-2">
          <select 
            value={filterBulan} 
            onChange={(e) => setFilterBulan(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-gray-50"
          >
            <option value="Semua">Semua Bulan</option>
            {BULAN_LIST.map((bulan) => (
              <option key={bulan} value={bulan}>{bulan}</option>
            ))}
          </select>
          <select 
            value={filterBidang} 
            onChange={(e) => setFilterBidang(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-gray-50"
          >
            <option value="">Semua Bidang</option>
            {DAFTAR_BIDANG.map(b => (
              <option key={b.id} value={b.id}>{b.nama}</option>
            ))}
          </select>
        </div>
      </div>

      {/* DATA TABEL PER PROGRAM */}
      {filteredPrograms.length === 0 ? (
        <div className="text-center p-10 bg-white rounded-xl border border-dashed text-gray-500">
          Belum ada data Master Program. Silakan input di menu Master Data.
        </div>
      ) : (
        filteredPrograms.map((program) => (
          <div key={program.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            
            {/* BARIS JUDUL PROGRAM (Pink Lembut) */}
            <div className="bg-[#FBCFE8] p-4 border-b border-pink-200 flex justify-between items-center">
              <span className="font-bold text-gray-800 text-sm">
                {program.kode} - {program.nama}
              </span>
              <span className="text-xs font-semibold text-pink-700 bg-white/50 px-2 py-1 rounded">
                Indikator: {program.indikator}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-[#1D4ED8] text-white">
                  <tr>
                    <th className="border-b border-blue-800 p-3 w-12 text-center font-semibold">No</th>
                    <th className="border-b border-blue-800 p-3 font-semibold">Kode & Nama</th>
                    <th className="border-b border-blue-800 p-3 font-semibold">Indikator</th>
                    <th className="border-b border-blue-800 p-3 text-right font-semibold">Target Anggaran (Rp)</th>
                    <th className="border-b border-blue-800 p-3 text-center font-semibold">Target Vol</th>
                    <th className="border-b border-blue-800 p-3 text-center font-semibold">Satuan</th>
                    <th className="border-b border-blue-800 p-3 text-right font-semibold">Realisasi Anggaran (Rp)</th>
                    <th className="border-b border-blue-800 p-3 text-center font-semibold">Realisasi Vol ({filterBulan})</th>
                    <th className="border-b border-blue-800 p-3 text-center font-semibold">% Keu</th>
                    <th className="border-b border-blue-800 p-3 text-center font-semibold">Output</th>
                  </tr>
                </thead>
                <tbody>
                  {dataList.filter(k => k.tipe === "kegiatan" && k.parent_id === program.id).map((kegiatan) => (
                    <React.Fragment key={kegiatan.id}>
                      {/* BARIS KEGIATAN */}
                      <tr className="bg-gray-50 font-semibold text-gray-700 border-b border-gray-200">
                        <td className="p-3 text-center">-</td>
                        <td className="p-3">{kegiatan.kode} - {kegiatan.nama}</td>
                        <td className="p-3 italic text-gray-500">{kegiatan.indikator}</td>
                        <td className="p-3 text-right">Rp {formatRupiah(kegiatan.targetAnggaran)}</td>
                        <td className="p-3 text-center">-</td>
                        <td className="p-3 text-center">-</td>
                        <td className="p-3 text-right">Rp 0</td>
                        <td className="p-3 text-center">-</td>
                        <td className="p-3 text-center">0%</td>
                        <td className="p-3 text-center">0</td>
                      </tr>

                      {/* LOOPING SUBKEGIATAN */}
                      {dataList.filter(s => s.tipe === "subkegiatan" && s.parent_id === kegiatan.id).map((sub, idx) => {
                        const realisasiTerkait = getRealisasiByPeriode(sub.id);
                        const totalVolRealisasi = realisasiTerkait.reduce((sum, r) => sum + Number(r.volume), 0);
                        
                        const targetAnggaran = Number(sub.targetAnggaran);
                        const realisasiAnggaran = Number(sub.realisasiAnggaran || 0);
                        const persenKeu = hitungPersentase(realisasiAnggaran, targetAnggaran);
                        
                        const targetVol = Number(sub.targetVolume);
                        // Rumus Output Desimal
                        const desimalOutput = targetVol > 0 ? (totalVolRealisasi / targetVol) : 0;

                        return (
                          <tr key={sub.id} className="bg-white hover:bg-[#FBCFE8]/20 border-b border-gray-100 transition-colors">
                            <td className="p-3 text-center text-gray-500">{idx + 1}</td>
                            <td className="p-3 pl-4 text-gray-800">{sub.kode} - {sub.nama}</td>
                            <td className="p-3 text-gray-600">{sub.indikator}</td>
                            <td className="p-3 text-right text-gray-600">Rp {formatRupiah(targetAnggaran)}</td>
                            <td className="p-3 text-center text-gray-600">{sub.targetVolume}</td>
                            <td className="p-3 text-center text-gray-600">{sub.satuan}</td>
                            <td className="p-3 text-right font-semibold text-emerald-600">Rp {formatRupiah(realisasiAnggaran)}</td>
                            <td className="p-3 text-center font-semibold text-emerald-600">{totalVolRealisasi}</td>
                            <td className="p-3 text-center font-bold text-[#1D4ED8]">{persenKeu}%</td>
                            <td className="p-3 text-center font-bold text-[#1D4ED8]">{desimalOutput.toFixed(2)}</td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </div>
  );
}