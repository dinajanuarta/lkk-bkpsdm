"use client";

import { useState } from "react";
import { MasterData, RealisasiItem } from "@/types/lkk";
import { BULAN_LIST } from "@/lib/constants";
import { hitungPersentase } from "@/lib/utils";

// Catatan evaluasi disimpan per bulan: { "November": { permasalahan, upaya }, ... }
type CatatanBulananMap = Record<string, { permasalahan: string; upaya: string }>;

interface AdminInputTabProps {
  namaBidang: string;
  daftarTarget: MasterData[];
  riwayat: RealisasiItem[];
  isBulanLocked: (namaBulan: string) => boolean;
  onBukaModal: (target: MasterData, bulan: string) => void;
  catatanBulanan: CatatanBulananMap;
  onSimpanCatatan: (bulan: string, permasalahan: string, upaya: string) => void;
  totalRealisasiKeseluruhan: number;
  persenTotalBidang: string;
}

export default function AdminInputTab({
  namaBidang,
  daftarTarget,
  riwayat,
  isBulanLocked,
  onBukaModal,
  catatanBulanan,
  onSimpanCatatan,
  totalRealisasiKeseluruhan,
  persenTotalBidang,
}: AdminInputTabProps) {
  // Persentase dibatasi maksimal 100% (realisasi melebihi target tetap tampil 100%)
  const batasi100 = (val: string | number) => Math.min(Number(val) || 0, 100).toFixed(2);

  // ---- Catatan evaluasi per bulan ----
  const [bulanCatatan, setBulanCatatan] = useState<string>(
    BULAN_LIST[new Date().getMonth()] ?? BULAN_LIST[0]
  );
  // Draft ketikan per bulan (belum disimpan); bila kosong, tampilkan data tersimpan
  const [drafts, setDrafts] = useState<Record<string, { permasalahan: string; upaya: string }>>({});

  const tersimpan = catatanBulanan[bulanCatatan];
  const draft = drafts[bulanCatatan];
  const nilaiPermasalahan = draft?.permasalahan ?? tersimpan?.permasalahan ?? "";
  const nilaiUpaya = draft?.upaya ?? tersimpan?.upaya ?? "";

  // Tombol simpan aktif hanya bila kedua kolom sudah terisi
  const isCatatanFormValid = nilaiPermasalahan.trim() !== "" && nilaiUpaya.trim() !== "";

  const ubahPermasalahan = (val: string) =>
    setDrafts(prev => ({ ...prev, [bulanCatatan]: { permasalahan: val, upaya: nilaiUpaya } }));
  const ubahUpaya = (val: string) =>
    setDrafts(prev => ({ ...prev, [bulanCatatan]: { permasalahan: nilaiPermasalahan, upaya: val } }));

  const handleSimpanCatatan = () => {
    if (!isCatatanFormValid) return;
    onSimpanCatatan(bulanCatatan, nilaiPermasalahan, nilaiUpaya);
    setDrafts(prev => {
      const next = { ...prev };
      delete next[bulanCatatan];
      return next;
    });
  };

  return (
    <div className="space-y-6">
      {/* HEADER JUDUL TABEL */}
      <div className="mb-4">
        <h2 className="text-lg font-bold text-[#1D4ED8] uppercase tracking-wide">
          BIDANG {namaBidang}
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Klik sel bulan untuk mengisi realisasi. Catatan evaluasi kinerja diisi per bulan di bagian bawah tabel.
        </p>
      </div>

      {/* TABEL MATRIKS SEPERTI EXCEL */}
      <div className="overflow-x-auto border border-gray-200 rounded-xl shadow-sm">
        <table className="w-full text-xs text-left border-collapse">
          <thead className="bg-[#1D4ED8] text-white">
            <tr>
              <th rowSpan={2} className="border border-blue-800 p-2 text-center w-10 font-semibold">No</th>
              <th rowSpan={2} className="border border-blue-800 p-2 w-36 font-semibold">Kode Rekening</th>
              <th rowSpan={2} className="border border-blue-800 p-2 w-56 font-semibold">Sub Kegiatan</th>
              <th rowSpan={2} className="border border-blue-800 p-2 min-w-[200px] font-semibold">Indikator/Tolok Ukur Kinerja</th>
              <th rowSpan={2} className="border border-blue-800 p-2 text-center w-16 font-semibold">Target</th>
              <th rowSpan={2} className="border border-blue-800 p-2 text-center w-16 font-semibold">Satuan</th>
              <th colSpan={12} className="border border-blue-800 p-2 text-center font-semibold">Realisasi Target Bulan -</th>
              <th rowSpan={2} className="border border-blue-800 p-2 text-center w-16 font-semibold">Total</th>
              <th rowSpan={2} className="border border-blue-800 p-2 text-center w-16 font-semibold">% Pull</th>
            </tr>
            <tr>
              {BULAN_LIST.map(b => (
                <th key={b} className="border border-blue-800 p-1 text-center w-10 text-[10px] font-semibold bg-blue-700">
                  {b.substring(0, 3)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {daftarTarget.length === 0 ? (
              <tr>
                <td colSpan={20} className="border border-gray-200 p-8 text-center text-gray-500 bg-white">
                  Belum ada target yang tersedia. Pastikan Super Admin sudah menginput dan **mengunci** target.
                </td>
              </tr>
            ) : (
              daftarTarget.map((target, index) => {
                let totalRealisasiBaris = 0;

                return (
                  <tr key={target.id} className="hover:bg-[#FBCFE8]/20 bg-white transition">
                    <td className="border border-gray-200 p-2 text-center text-gray-600">{index + 1}</td>
                    <td className="border border-gray-200 p-2 text-center font-mono text-gray-600">{target.kode || "-"}</td>
                    <td className="border border-gray-200 p-2 text-gray-700 font-medium">{target.nama}</td>
                    <td className="border border-gray-200 p-2 text-gray-700">{target.indikator}</td>
                    <td className="border border-gray-200 p-2 text-center font-bold text-gray-800">{target.targetVolume}</td>
                    <td className="border border-gray-200 p-2 text-center text-gray-600">{target.satuan}</td>

                    {/* LOOPING BULAN */}
                    {BULAN_LIST.map(bulan => {
                      const isLocked = isBulanLocked(bulan);
                      const realisasi = riwayat.find(r => r.target_id === target.id && r.bulan === bulan);
                      if (realisasi) totalRealisasiBaris += Number(realisasi.volume);

                      return (
                        <td 
                          key={bulan} 
                          onClick={() => onBukaModal(target, bulan)}
                          className={`border border-gray-200 p-1 text-center transition cursor-pointer
                            ${isLocked ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'hover:bg-[#FBCFE8]/40'}
                            ${realisasi && !isLocked ? 'font-bold text-[#1D4ED8] bg-blue-50' : 'text-gray-500'}
                          `}
                          title={isLocked ? "Periode terkunci" : "Klik untuk input realisasi"}
                        >
                          {realisasi ? realisasi.volume : "-"}
                        </td>
                      );
                    })}

                    {/* TOTAL & PERSEN BARIS */}
                    <td className="border border-gray-200 p-2 text-center font-bold bg-gray-50 text-gray-800">{totalRealisasiBaris}</td>
                    <td className="border border-gray-200 p-2 text-center font-bold bg-gray-50 text-[#1D4ED8]">
                      {batasi100(hitungPersentase(totalRealisasiBaris, target.targetVolume))}%
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {/* BARIS TOTAL BIDANG */}
          {daftarTarget.length > 0 && (
            <tfoot>
              <tr className="bg-[#FBCFE8] font-bold text-gray-800">
                <td colSpan={6} className="border border-gray-200 p-3 text-center text-sm uppercase tracking-wide">Jumlah Total Realisasi</td>
                <td colSpan={12} className="border border-gray-200 p-2"></td>
                <td className="border border-gray-200 p-2 text-center text-sm">{totalRealisasiKeseluruhan}</td>
                <td className="border border-gray-200 p-2 text-center text-sm">{persenTotalBidang}%</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* CATATAN EVALUASI KINERJA (per bulan) */}
      <div className="mt-8 space-y-4 bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h3 className="font-bold text-lg text-[#1D4ED8]">Catatan Evaluasi Kinerja</h3>
            <p className="text-xs text-gray-500">Pilih bulan, lalu isi catatan untuk bulan tersebut. Bulan bertanda ✓ sudah punya catatan.</p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="bulan-catatan" className="text-sm font-medium text-gray-600">
              Bulan:
            </label>
            <select
              id="bulan-catatan"
              value={bulanCatatan}
              onChange={(e) => setBulanCatatan(e.target.value)}
              className="border border-gray-300 rounded-lg p-2 text-sm outline-none focus:ring-2 focus:ring-[#1D4ED8] cursor-pointer"
            >
              {BULAN_LIST.map(b => (
                <option key={b} value={b}>
                  {b}{catatanBulanan[b] ? " ✓" : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block font-bold text-sm text-gray-700 mb-1">
            PERMASALAHAN ATAU FAKTOR PENGHAMBAT KEBERHASILAN PENCAPAIAN KINERJA :
          </label>
          <textarea 
            rows={3} 
            value={nilaiPermasalahan} 
            onChange={(e) => ubahPermasalahan(e.target.value)} 
            placeholder="1. ..."
            className="w-full border border-gray-300 rounded-lg p-3 text-sm outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          ></textarea>
        </div>
        <div>
          <label className="block font-bold text-sm text-gray-700 mb-1">
            UPAYA TINDAK LANJUT YANG TELAH DILAKUKAN :
          </label>
          <textarea 
            rows={3} 
            value={nilaiUpaya} 
            onChange={(e) => ubahUpaya(e.target.value)} 
            placeholder="1. ..."
            className="w-full border border-gray-300 rounded-lg p-3 text-sm outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          ></textarea>
        </div>

        <button 
          type="button"
          onClick={handleSimpanCatatan}
          disabled={!isCatatanFormValid}
          className={`px-6 py-2.5 rounded-lg shadow-md transition font-bold text-sm text-white ${
            isCatatanFormValid
              ? "bg-[#1D4ED8] hover:bg-[#2563EB] cursor-pointer"
              : "bg-gray-400 cursor-not-allowed"
          }`}
          title={!isCatatanFormValid ? "Isi kedua kolom terlebih dahulu" : `Simpan catatan bulan ${bulanCatatan}`}
        >
          Simpan Catatan {bulanCatatan}
        </button>
      </div>
    </div>
  );
}
