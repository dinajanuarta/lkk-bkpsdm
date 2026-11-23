"use client";

import React from "react";
import { MasterData, RealisasiItem } from "@/types/lkk";
import { DAFTAR_BIDANG } from "@/lib/constants";
import { formatRupiah, hitungPersentase } from "@/lib/utils";

interface RekapitulasiTabProps {
  dataList: MasterData[];
  filterBidang: string;
  setFilterBidang: (val: string) => void;
  filterTriwulan: string;
  setFilterTriwulan: (val: string) => void;
  getRealisasiByPeriode: (targetId: string) => RealisasiItem[];
}

export default function RekapitulasiTab({
  dataList,
  filterBidang,
  setFilterBidang,
  filterTriwulan,
  setFilterTriwulan,
  getRealisasiByPeriode,
}: RekapitulasiTabProps) {
  const filteredPrograms = dataList.filter(
    d => d.tipe === "program" && (filterBidang === "" || d.bidang_id === filterBidang)
  );

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto pb-20">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex justify-between items-center">
        <div>
          <h3 className="text-2xl font-bold text-[#1e3a8a]">Rekapitulasi Realisasi LKK</h3>
          <p className="text-sm text-gray-500">Gabungan data Target dan Realisasi berdasarkan Triwulan.</p>
        </div>
        <div className="flex gap-2">
          <select 
            value={filterTriwulan} 
            onChange={(e) => setFilterTriwulan(e.target.value)}
            className="border border-gray-300 rounded p-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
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
            className="border border-gray-300 rounded p-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Semua Bidang</option>
            {DAFTAR_BIDANG.map(b => (
              <option key={b.id} value={b.id}>{b.nama}</option>
            ))}
          </select>
        </div>
      </div>

      {filteredPrograms.length === 0 ? (
        <div className="text-center p-10 bg-white rounded-xl border border-dashed text-gray-500">
          Belum ada data Master Program. Silakan input di menu Master Data.
        </div>
      ) : (
        filteredPrograms.map((program) => (
          <div key={program.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            
            {/* BARIS PROGRAM */}
            <div className="bg-[#fcd5b4] p-3 border-b border-gray-300 font-bold text-sm flex justify-between">
              <span>{program.kode} - {program.nama}</span>
              <span>Indikator: {program.indikator}</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-[#e0e7ff] text-gray-800">
                  <tr>
                    <th className="border p-2 w-12 text-center">No</th>
                    <th className="border p-2">Kode & Nama</th>
                    <th className="border p-2">Indikator</th>
                    <th className="border p-2 text-right">Target Anggaran (Rp)</th>
                    <th className="border p-2 text-center">Target Vol</th>
                    <th className="border p-2 text-center">Satuan</th>
                    <th className="border p-2 text-right">Realisasi Anggaran (Rp)</th>
                    <th className="border p-2 text-center">Realisasi Vol ({filterTriwulan})</th>
                    <th className="border p-2 text-center">% Keu</th>
                    <th className="border p-2 text-center">% Fisik</th>
                  </tr>
                </thead>
                <tbody>
                  {/* LOOPING KEGIATAN */}
                  {dataList.filter(k => k.tipe === "kegiatan" && k.parent_id === program.id).map((kegiatan) => (
                    <React.Fragment key={kegiatan.id}>
                      {/* BARIS KEGIATAN */}
                      <tr className="bg-green-50 font-semibold text-green-900 border-b">
                        <td className="border p-2 text-center">-</td>
                        <td className="border p-2">{kegiatan.kode} - {kegiatan.nama}</td>
                        <td className="border p-2 italic">{kegiatan.indikator}</td>
                        <td className="border p-2 text-right">Rp {formatRupiah(kegiatan.targetAnggaran)}</td>
                        <td className="border p-2 text-center">-</td>
                        <td className="border p-2 text-center">-</td>
                        <td className="border p-2 text-right">Rp 0</td>
                        <td className="border p-2 text-center">-</td>
                        <td className="border p-2 text-center">0%</td>
                        <td className="border p-2 text-center">0%</td>
                      </tr>

                      {/* LOOPING SUBKEGIATAN */}
                      {dataList.filter(s => s.tipe === "subkegiatan" && s.parent_id === kegiatan.id).map((sub, idx) => {
                        const realisasiTerkait = getRealisasiByPeriode(sub.id);
                        const totalVolRealisasi = realisasiTerkait.reduce((sum, r) => sum + Number(r.volume), 0);
                        
                        const targetAnggaran = Number(sub.targetAnggaran);
                        const realisasiAnggaran = Number(sub.realisasiAnggaran || 0);
                        const persenKeu = hitungPersentase(realisasiAnggaran, targetAnggaran);
                        const targetVol = Number(sub.targetVolume);
                        const persenFisik = hitungPersentase(totalVolRealisasi, targetVol);

                        return (
                          <tr key={sub.id} className="bg-[#fef3c7] hover:bg-yellow-100 border-b">
                            <td className="border p-2 text-center">{idx + 1}</td>
                            <td className="border p-2 pl-4">{sub.kode} - {sub.nama}</td>
                            <td className="border p-2">{sub.indikator}</td>
                            <td className="border p-2 text-right">Rp {formatRupiah(targetAnggaran)}</td>
                            <td className="border p-2 text-center">{sub.targetVolume}</td>
                            <td className="border p-2 text-center">{sub.satuan}</td>
                            <td className="border p-2 text-right">Rp {formatRupiah(realisasiAnggaran)}</td>
                            <td className="border p-2 text-center">{totalVolRealisasi}</td>
                            <td className="border p-2 text-center">{persenKeu}%</td>
                            <td className="border p-2 text-center">{persenFisik}%</td>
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
