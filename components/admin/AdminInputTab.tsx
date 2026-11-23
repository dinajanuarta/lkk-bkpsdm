"use client";

import React from "react";
import { MasterData, RealisasiItem } from "@/types/lkk";
import { BULAN_LIST } from "@/lib/constants";
import { hitungPersentase } from "@/lib/utils";

interface AdminInputTabProps {
  daftarTarget: MasterData[];
  riwayat: RealisasiItem[];
  isBulanLocked: (namaBulan: string) => boolean;
  onBukaModal: (target: MasterData, bulan: string) => void;
  permasalahan: string;
  setPermasalahan: (val: string) => void;
  upaya: string;
  setUpaya: (val: string) => void;
  onSimpanCatatan: () => void;
  totalRealisasiKeseluruhan: number;
  persenTotalBidang: string;
}

export default function AdminInputTab({
  daftarTarget,
  riwayat,
  isBulanLocked,
  onBukaModal,
  permasalahan,
  setPermasalahan,
  upaya,
  setUpaya,
  onSimpanCatatan,
  totalRealisasiKeseluruhan,
  persenTotalBidang,
}: AdminInputTabProps) {
  const isCatatanFormValid = permasalahan.trim() !== "" && upaya.trim() !== "";

  return (
    <div className="space-y-6">
      {/* HEADER JUDUL TABEL */}
      <div className="mb-4">
        <h2 className="text-lg font-bold text-[#0E2F76] uppercase tracking-wide">
          4. BIDANG PENGEMBANGAN KOMPETENSI APARATUR
        </h2>
      </div>

      {/* TABEL MATRIKS SEPERTI EXCEL */}
      <div className="overflow-x-auto border border-gray-300 rounded-lg shadow-sm">
        <table className="w-full text-xs text-left border-collapse">
          <thead className="bg-[#FDE68A] text-gray-800">
            <tr>
              <th rowSpan={2} className="border border-gray-300 p-2 text-center w-10 font-bold">No</th>
              <th rowSpan={2} className="border border-gray-300 p-2 w-36 font-bold">Kode Rekening</th>
              <th rowSpan={2} className="border border-gray-300 p-2 w-56 font-bold">Sub Kegiatan</th>
              <th rowSpan={2} className="border border-gray-300 p-2 min-w-[200px] font-bold">Indikator/Tolok Ukur Kinerja</th>
              <th rowSpan={2} className="border border-gray-300 p-2 text-center w-16 font-bold">Target</th>
              <th rowSpan={2} className="border border-gray-300 p-2 text-center w-16 font-bold">Satuan</th>
              <th colSpan={12} className="border border-gray-300 p-2 text-center font-bold">Realisasi Target Bulan -</th>
              <th rowSpan={2} className="border border-gray-300 p-2 text-center w-16 font-bold">Total</th>
              <th rowSpan={2} className="border border-gray-300 p-2 text-center w-16 font-bold">% Pull</th>
            </tr>
            <tr>
              {BULAN_LIST.map(b => (
                <th key={b} className="border border-gray-300 p-1 text-center w-10 text-[10px] font-bold text-gray-700">
                  {b.substring(0, 3)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {daftarTarget.length === 0 ? (
              <tr>
                <td colSpan={20} className="border border-gray-300 p-8 text-center text-gray-500 bg-white">
                  Belum ada target yang tersedia. Pastikan Super Admin sudah menginput dan **mengunci** target.
                </td>
              </tr>
            ) : (
              daftarTarget.map((target, index) => {
                let totalRealisasiBaris = 0;

                return (
                  <tr key={target.id} className="hover:bg-blue-50/50 bg-white transition">
                    <td className="border border-gray-300 p-2 text-center">{index + 1}</td>
                    <td className="border border-gray-300 p-2 text-center font-mono">{target.kode || "-"}</td>
                    <td className="border border-gray-300 p-2">{target.nama}</td>
                    <td className="border border-gray-300 p-2 font-medium">{target.indikator}</td>
                    <td className="border border-gray-300 p-2 text-center font-bold">{target.targetVolume}</td>
                    <td className="border border-gray-300 p-2 text-center">{target.satuan}</td>
                    
                    {/* LOOPING BULAN */}
                    {BULAN_LIST.map(bulan => {
                      const isLocked = isBulanLocked(bulan);
                      const realisasi = riwayat.find(r => r.target_id === target.id && r.bulan === bulan);
                      if (realisasi) totalRealisasiBaris += Number(realisasi.volume);

                      return (
                        <td 
                          key={bulan} 
                          onClick={() => onBukaModal(target, bulan)}
                          className={`border border-gray-300 p-1 text-center transition cursor-pointer
                            ${isLocked ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'hover:bg-blue-200'}
                            ${realisasi && !isLocked ? 'font-bold text-[#1951fc] bg-blue-50' : ''}
                          `}
                          title={isLocked ? "Periode terkunci" : "Klik untuk input realisasi"}
                        >
                          {realisasi ? realisasi.volume : "-"}
                        </td>
                      );
                    })}
                    
                    {/* TOTAL & PERSEN BARIS */}
                    <td className="border border-gray-300 p-2 text-center font-bold bg-gray-50">{totalRealisasiBaris}</td>
                    <td className="border border-gray-300 p-2 text-center font-bold bg-gray-50 text-[#0E2F76]">
                      {hitungPersentase(totalRealisasiBaris, target.targetVolume)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {/* BARIS TOTAL BIDANG */}
          {daftarTarget.length > 0 && (
            <tfoot>
              <tr className="bg-gray-200 font-bold text-gray-800">
                <td colSpan={6} className="border border-gray-300 p-3 text-center text-sm uppercase">Jumlah Total Bidang</td>
                <td colSpan={12} className="border border-gray-300 p-2"></td>
                <td className="border border-gray-300 p-2 text-center text-sm">{totalRealisasiKeseluruhan}</td>
                <td className="border border-gray-300 p-2 text-center text-sm">{persenTotalBidang}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* BAGIAN CATATAN PERMASALAHAN & UPAYA */}
      <div className="mt-8 space-y-4 bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
        <div className="mb-2">
          <h3 className="font-bold text-lg text-[#0E2F76]">Catatan Evaluasi Kinerja</h3>
        </div>

        <div>
          <label className="block font-bold text-sm text-gray-700 mb-1">
            PERMASALAHAN ATAU FAKTOR PENGHAMBAT KEBERHASILAN PENCAPAIAN KINERJA :
          </label>
          <textarea 
            rows={3} 
            value={permasalahan} 
            onChange={(e) => setPermasalahan(e.target.value)} 
            placeholder="1. ..."
            className="w-full border border-gray-300 rounded-lg p-3 text-sm outline-none focus:ring-2 focus:ring-[#1951fc]"
          ></textarea>
        </div>
        <div>
          <label className="block font-bold text-sm text-gray-700 mb-1">
            UPAYA TINDAK LANJUT YANG TELAH DILAKUKAN :
          </label>
          <textarea 
            rows={3} 
            value={upaya} 
            onChange={(e) => setUpaya(e.target.value)} 
            placeholder="1. ..."
            className="w-full border border-gray-300 rounded-lg p-3 text-sm outline-none focus:ring-2 focus:ring-[#1951fc]"
          ></textarea>
        </div>
        
        <button 
          onClick={onSimpanCatatan}
          disabled={!isCatatanFormValid}
          className={`px-6 py-2.5 rounded-lg shadow-md transition font-bold text-sm text-white ${
            isCatatanFormValid 
              ? "bg-[#1951fc] hover:bg-[#0b2cb1] cursor-pointer" 
              : "bg-gray-400 cursor-not-allowed"
          }`}
          title={!isCatatanFormValid ? "Isi kedua kolom terlebih dahulu" : "Simpan Catatan"}
        >
          Simpan Catatan
        </button>
      </div>

    </div>
  );
}