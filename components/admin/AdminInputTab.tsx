"use client";

import { useEffect, useState } from "react";
import { MasterData, RealisasiItem } from "@/types/lkk";
import { BULAN_LIST } from "@/lib/constants";
import { hitungPersentase } from "@/lib/utils";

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
  tahunDipilih: string;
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
  tahunDipilih,
}: AdminInputTabProps) {
  const hitungDesimal = (val: string | number) => {
    const angka = Number(val) || 0;
    return (angka / 100).toLocaleString("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

    const formatVolume = (val: string | number) => {
    const angka = Number(val);

    if (!Number.isFinite(angka)) return "0";

    return angka.toLocaleString("id-ID", {
      maximumFractionDigits: 2,
    });
  };

  // Otomatis menggunakan bulan saat ini (tidak ada dropdown)
  const bulanCatatan = BULAN_LIST[new Date().getMonth()] ?? BULAN_LIST[0];

  // State untuk form catatan
  const [draftPermasalahan, setDraftPermasalahan] = useState("");
  const [draftUpaya, setDraftUpaya] = useState("");

  // Kosongkan draft ketika tahun yang dipilih berubah
  useEffect(() => {
    setDraftPermasalahan("");
    setDraftUpaya("");
  }, [tahunDipilih]);

  // Ambil data yang sudah tersimpan untuk bulan ini (jika ada)
  const tersimpan = catatanBulanan[bulanCatatan];

  // Gabungkan draft ketikan dengan data tersimpan
  const nilaiPermasalahan = draftPermasalahan || tersimpan?.permasalahan || "";
  const nilaiUpaya = draftUpaya || tersimpan?.upaya || "";

  const isCatatanFormValid = nilaiPermasalahan.trim() !== "" && nilaiUpaya.trim() !== "";

  const handleSimpanCatatan = () => {
    if (!isCatatanFormValid) return;
    onSimpanCatatan(bulanCatatan, nilaiPermasalahan, nilaiUpaya);
    setDraftPermasalahan("");
    setDraftUpaya("");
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
        <table className="w-full min-w-[1100px] text-xs text-left border-collapse">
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
              <th rowSpan={2} className="border border-blue-800 p-2 text-center w-16 font-semibold">% Fisik</th>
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
                    <td className="border border-gray-200 p-2 text-center font-bold text-gray-800">{formatVolume(target.targetVolume)}</td>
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
                          {realisasi ? formatVolume(realisasi.volume) : "-"}
                        </td>
                      );
                    })}

                    {/* TOTAL & PERSEN BARIS */}
                    <td className="border border-gray-200 p-2 text-center font-bold bg-gray-50 text-gray-800">{formatVolume(totalRealisasiBaris)}</td>
                    <td className="border border-gray-200 p-2 text-center font-bold bg-gray-50 text-[#1D4ED8]">
                      {hitungDesimal(hitungPersentase(totalRealisasiBaris, target.targetVolume))}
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
                <td className="border border-gray-200 p-2 text-center text-sm">{hitungDesimal(persenTotalBidang)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* CATATAN EVALUASI KINERJA (TANPA DROPDOWN) */}
      <div className="mt-8 space-y-4 bg-white p-4 sm:p-6 rounded-xl border border-gray-200 shadow-sm">
        <div>
          <h3 className="font-bold text-lg text-[#1D4ED8]">Catatan Evaluasi Kinerja</h3>
          <p className="text-xs text-gray-500">
            Catatan evaluasi untuk periode {bulanCatatan} {tahunDipilih}.
          </p>
        </div>

        <div>
          <label className="block font-bold text-sm text-gray-700 mb-1">
            PERMASALAHAN ATAU FAKTOR PENGHAMBAT KEBERHASILAN PENCAPAIAN KINERJA :
          </label>
          <textarea
            rows={3}
            value={nilaiPermasalahan}
            onChange={(e) => setDraftPermasalahan(e.target.value)}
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
            onChange={(e) => setDraftUpaya(e.target.value)}
            placeholder="1. ..."
            className="w-full border border-gray-300 rounded-lg p-3 text-sm outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          ></textarea>
        </div>

        <button
          type="button"
          onClick={handleSimpanCatatan}
          disabled={!isCatatanFormValid}
          className={`w-full sm:w-auto px-6 py-2.5 rounded-lg shadow-md transition font-bold text-sm text-white ${
            isCatatanFormValid
              ? "bg-[#1D4ED8] hover:bg-[#2563EB] cursor-pointer"
              : "bg-gray-400 cursor-not-allowed"
          }`}
          title={!isCatatanFormValid ? "Isi kedua kolom terlebih dahulu" : `Simpan catatan`}
        >
          Simpan Catatan
        </button>
      </div>
    </div>
  );
}