"use client";

import { useState } from "react";
import { MasterData, RealisasiItem } from "@/types/lkk";
import { DAFTAR_BIDANG, BULAN_LIST } from "@/lib/constants";
import { formatRupiah } from "@/lib/utils";

// Catatan evaluasi tiap bidang disimpan per bulan
type CatatanBulananMap = Record<string, { permasalahan: string; upaya: string }>;

interface BerandaTabProps {
  dataList: MasterData[];
  riwayatRealisasi: RealisasiItem[];
  // key = id bidang (mis. "BID001")
  catatanPerBidang: Record<string, CatatanBulananMap>;
  filterBidang: string;
  setFilterBidang: (val: string) => void;
}

const SEMUA_BULAN = "Semua";
const JUMLAH_KOLOM = 7;

const sortByKode = (a: MasterData, b: MasterData) =>
  (a.kode || "").localeCompare(b.kode || "", undefined, { numeric: true, sensitivity: "base" });

export default function BerandaTab({
  dataList,
  riwayatRealisasi,
  catatanPerBidang,
  filterBidang,
  setFilterBidang,
}: BerandaTabProps) {
  const [bulanFilter, setBulanFilter] = useState<string>(SEMUA_BULAN);
  const labelPeriode = bulanFilter === SEMUA_BULAN ? "Semua Bulan" : bulanFilter;

  // Kartu statistik
  const totalProgram = dataList.filter(d => d.tipe === "program").length;
  const totalSubkegiatan = dataList.filter(d => d.tipe === "subkegiatan").length;
  const totalAnggaran = dataList
    .filter(d => d.tipe === "subkegiatan")
    .reduce((sum, d) => sum + Number(d.targetAnggaran), 0);

  // Realisasi satu sub kegiatan sesuai bulan yang dipilih
  const hitungRealisasi = (targetId: string) => {
    const items = riwayatRealisasi.filter(
      r => r.target_id === targetId && (bulanFilter === SEMUA_BULAN || r.bulan === bulanFilter)
    );
    return {
      totalRealisasi: items.reduce((sum, r) => sum + Number(r.volume), 0),
      adaData: items.length > 0,
    };
  };

  // Kelompokkan per bidang
  const kelompokBidang = DAFTAR_BIDANG
    .filter(b => filterBidang === "" || b.id === filterBidang)
    .map(bidang => {
      const rows = dataList
        .filter(d => (d.tipe === "subkegiatan" || d.tipe === "indikator") && d.bidang_id === bidang.id)
        .sort(sortByKode)
        .map(target => ({ target, ...hitungRealisasi(target.id) }));

      // Catatan bulanan bidang ini, sesuai bulan yang dipilih (urut Januari → Desember)
      const catatanBidang = catatanPerBidang[bidang.id] || {};
      const bulanDenganCatatan = BULAN_LIST.filter(
        b => catatanBidang[b] && (bulanFilter === SEMUA_BULAN || b === bulanFilter)
      );

      return {
        bidang,
        rows,
        subtotal: rows.reduce((sum, r) => sum + r.totalRealisasi, 0),
        catatanBidang,
        bulanDenganCatatan,
      };
    })
    // Saat "Semua Bidang", bidang tanpa sub kegiatan tidak ditampilkan
    .filter(g => filterBidang !== "" || g.rows.length > 0);

  const totalSeluruhBidang = kelompokBidang.reduce((sum, g) => sum + g.subtotal, 0);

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

      {/* TABEL REKAPITULASI PER BIDANG */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <div>
            <h3 className="font-bold text-gray-800 text-lg">Rekapitulasi Realisasi Seluruh Bidang</h3>
            <p className="text-sm text-gray-500 mt-1">
              Data terintegrasi dari input Admin Bidang. Periode: {labelPeriode}
            </p>
          </div>
          <div className="flex gap-2">
            <select
              value={bulanFilter}
              onChange={(e) => setBulanFilter(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-gray-50 cursor-pointer"
            >
              <option value={SEMUA_BULAN}>Semua Bulan</option>
              {BULAN_LIST.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
            <select
              value={filterBidang}
              onChange={(e) => setFilterBidang(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#1D4ED8] bg-gray-50 cursor-pointer"
            >
              <option value="">Semua Bidang</option>
              {DAFTAR_BIDANG.map((b) => (
                <option key={b.id} value={b.id}>{b.nama}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-gray-200">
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

            {kelompokBidang.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={JUMLAH_KOLOM} className="border border-gray-200 p-8 text-center text-gray-500">
                    Belum ada data untuk ditampilkan.
                  </td>
                </tr>
              </tbody>
            ) : (
              kelompokBidang.map(({ bidang, rows, subtotal, bulanDenganCatatan, catatanBidang }) => (
                <tbody key={bidang.id}>
                  {/* JUDUL BIDANG */}
                  <tr className="bg-blue-50">
                    <td colSpan={JUMLAH_KOLOM} className="border border-gray-200 p-2.5 text-sm font-bold text-[#1D4ED8]">
                      {bidang.nama}
                      <span className="ml-2 text-xs font-normal text-gray-500">
                        ({rows.length} sub kegiatan)
                      </span>
                    </td>
                  </tr>

                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={JUMLAH_KOLOM} className="border border-gray-200 p-4 text-center text-gray-500 bg-white">
                        Belum ada sub kegiatan pada bidang ini.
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

                  {/* TOTAL PER BIDANG */}
                  <tr className="bg-[#FBCFE8] font-bold text-gray-800">
                    <td colSpan={6} className="border border-gray-200 p-2.5 text-center text-xs uppercase tracking-wide">
                      Jumlah Total Realisasi — {bidang.nama}
                    </td>
                    <td className="border border-gray-200 p-2 text-center text-sm">{subtotal}</td>
                  </tr>

                  {/* CATATAN EVALUASI KINERJA BIDANG INI */}
                  <tr>
                    <td colSpan={JUMLAH_KOLOM} className="border border-gray-200 p-4 bg-white">
                      <p className="text-sm font-bold text-[#1D4ED8] mb-3">
                        Catatan Evaluasi Kinerja
                        <span className="ml-2 text-xs font-normal text-gray-500">({labelPeriode})</span>
                      </p>

                      {bulanDenganCatatan.length === 0 ? (
                        <p className="text-sm text-gray-500">
                          {bulanFilter === SEMUA_BULAN
                            ? "Belum ada catatan evaluasi dari bidang ini."
                            : `Belum ada catatan evaluasi bulan ${bulanFilter} dari bidang ini.`}
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {bulanDenganCatatan.map((bulan) => (
                            <div key={bulan} className="border border-gray-200 rounded-lg p-3 space-y-2">
                              <p className="text-sm font-bold text-gray-800">{bulan}</p>
                              <div>
                                <p className="text-xs font-bold text-gray-600 mb-1">
                                  PERMASALAHAN ATAU FAKTOR PENGHAMBAT KEBERHASILAN PENCAPAIAN KINERJA :
                                </p>
                                <p className="text-sm text-gray-700 whitespace-pre-wrap">
                                  {catatanBidang[bulan].permasalahan || "-"}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs font-bold text-gray-600 mb-1">
                                  UPAYA TINDAK LANJUT YANG TELAH DILAKUKAN :
                                </p>
                                <p className="text-sm text-gray-700 whitespace-pre-wrap">
                                  {catatanBidang[bulan].upaya || "-"}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                </tbody>
              ))
            )}

            {/* TOTAL SELURUH BIDANG (hanya bila lebih dari satu bidang tampil) */}
            {kelompokBidang.length > 1 && (
              <tfoot>
                <tr className="bg-[#1D4ED8] font-bold text-white">
                  <td colSpan={6} className="border border-blue-800 p-3 text-center text-sm uppercase tracking-wide">
                    Jumlah Total Seluruh Bidang
                  </td>
                  <td className="border border-blue-800 p-2 text-center text-sm">{totalSeluruhBidang}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
