"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const BULAN_LIST = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni", 
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

export default function AdminBidangInput() {
  const router = useRouter();
  
  // State Data
  const [daftarTarget, setDaftarTarget] = useState<any[]>([]);
  const [riwayat, setRiwayat] = useState<any[]>([]);
  
  // State Form Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState<any>(null);
  const [bulanAktif, setBulanAktif] = useState("");
  const [volume, setVolume] = useState("");
  const [penjelasanFisik, setPenjelasanFisik] = useState("");
  
  // State untuk Catatan Bawah
  const [permasalahan, setPermasalahan] = useState("");
  const [upaya, setUpaya] = useState("");

  // Ambil data saat halaman dimuat
  useEffect(() => {
    const masterData = localStorage.getItem("master_program");
    if (masterData) {
      const parsedMaster = JSON.parse(masterData);
      const targetBidang1 = parsedMaster.filter((item: any) => item.bidang_id === "BID001" && item.isLocked === true);
      setDaftarTarget(targetBidang1);
    }

    const savedRiwayat = localStorage.getItem("realisasi_bidang1");
    if (savedRiwayat) setRiwayat(JSON.parse(savedRiwayat));

    const savedCatatan = localStorage.getItem("catatan_bidang1");
    if (savedCatatan) {
      const parsedCatatan = JSON.parse(savedCatatan);
      setPermasalahan(parsedCatatan.permasalahan || "");
      setUpaya(parsedCatatan.upaya || "");
    }
  }, []);

  // Simpan Catatan Permasalahan & Upaya
  const handleSimpanCatatan = () => {
    localStorage.setItem("catatan_bidang1", JSON.stringify({ permasalahan, upaya }));
    alert("Catatan berhasil disimpan!");
  };

  // Cek apakah bulan sudah lewat
  const cekBulanTerlewat = (namaBulan: string) => {
    const now = new Date();
    const currentMonthIndex = now.getMonth(); 
    const selectedMonthIndex = BULAN_LIST.indexOf(namaBulan);
    return selectedMonthIndex < currentMonthIndex;
  };

  // Buka modal input
  const handleBukaModal = (target: any, bulan: string) => {
    if (cekBulanTerlewat(bulan)) {
      alert("Bulan ini sudah lewat dan terkunci.");
      return;
    }
    setSelectedTarget(target);
    setBulanAktif(bulan);
    
    // Cari data yang sudah ada (jika mau diedit)
    const existingData = riwayat.find(r => r.target_id === target.id && r.bulan === bulan);
    setVolume(existingData ? existingData.volume : "");
    setPenjelasanFisik(existingData ? existingData.penjelasanFisik : "");
    setIsModalOpen(true);
  };

  // Simpan Realisasi Bulanan
  const handleSimpan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!volume) return alert("Volume wajib diisi!");

    const existingIndex = riwayat.findIndex(r => r.target_id === selectedTarget.id && r.bulan === bulanAktif);
    let updatedRiwayat = [...riwayat];

    if (existingIndex !== -1) {
      // Update
      updatedRiwayat[existingIndex] = { 
        ...updatedRiwayat[existingIndex], 
        volume: volume, 
        penjelasanFisik: penjelasanFisik,
        timestamp: new Date().toLocaleString('id-ID') 
      };
    } else {
      // Tambah Baru
      updatedRiwayat.push({
        id: Date.now().toString(),
        target_id: selectedTarget.id,
        nama_indikator: selectedTarget.indikator,
        bulan: bulanAktif,
        volume: volume,
        penjelasanFisik: penjelasanFisik,
        timestamp: new Date().toLocaleString('id-ID')
      });
    }

    setRiwayat(updatedRiwayat);
    localStorage.setItem("realisasi_bidang1", JSON.stringify(updatedRiwayat));
    
    // Catat Log
    const logBaru = {
      id: Date.now().toString(),
      waktu: new Date().toLocaleString('id-ID'),
      user: "admin_bidang1",
      aksi: "Update Realisasi",
      detail: `Mengisi realisasi bulan ${bulanAktif} untuk "${selectedTarget.indikator}" sebanyak ${volume}.`
    };
    const existingLogs = JSON.parse(localStorage.getItem("log_aktivitas") || "[]");
    localStorage.setItem("log_aktivitas", JSON.stringify([logBaru, ...existingLogs]));

    setIsModalOpen(false);
  };

  // Hitung Total Keseluruhan Bidang
  let totalTargetKeseluruhan = 0;
  let totalRealisasiKeseluruhan = 0;

  daftarTarget.forEach(t => {
    totalTargetKeseluruhan += Number(t.targetVolume);
    BULAN_LIST.forEach(b => {
      const r = riwayat.find(item => item.target_id === t.id && item.bulan === b);
      if (r) totalRealisasiKeseluruhan += Number(r.volume);
    });
  });

  const persenTotalBidang = totalTargetKeseluruhan > 0 ? ((totalRealisasiKeseluruhan / totalTargetKeseluruhan) * 100).toFixed(2) : "0.00";

  return (
    <div className="min-h-screen bg-white font-sans pb-10">
      <header className="bg-[#1e3a8a] text-white py-3 px-6 flex justify-between items-center shadow-md print:hidden">
        <div>
          <h1 className="text-xl font-bold tracking-wide">Sistem LKK BKPSDM Kabupaten Buleleng</h1>
          <p className="text-xs text-blue-200">Sistem Laporan Kinerja dan Keuangan</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm bg-blue-800 px-3 py-1 rounded">admin_bidang1 (Admin Bidang)</span>
          <button onClick={() => router.push("/")} className="text-sm bg-gray-200 text-gray-800 px-4 py-1 rounded hover:bg-white transition font-medium">
            Keluar
          </button>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto p-6 mt-4">
        
        {/* HEADER JUDUL TABEL */}
        <div className="mb-4">
          <h2 className="text-lg font-bold text-blue-800 uppercase"> BIDANG PENGEMBANGAN KOMPETENSI APARATUR</h2>
        </div>

        {/* TABEL MATRIKS SEPERTI EXCEL */}
        <div className="overflow-x-auto border border-black">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-[#fcd5b4] text-black">
              <tr>
                <th rowSpan={2} className="border border-black p-2 text-center w-8">No</th>
                <th rowSpan={2} className="border border-black p-2 w-32">Kode Rekening</th>
                <th rowSpan={2} className="border border-black p-2 w-48">Sub Kegiatan</th>
                <th rowSpan={2} className="border border-black p-2 min-w-[200px]">Indikator/Tolok Ukur Kinerja</th>
                <th rowSpan={2} className="border border-black p-2 text-center w-16">Target</th>
                <th rowSpan={2} className="border border-black p-2 text-center w-16">Satuan</th>
                <th colSpan={12} className="border border-black p-2 text-center">Realisasi Target Bulan -</th>
                <th rowSpan={2} className="border border-black p-2 text-center w-16">Total</th>
                <th rowSpan={2} className="border border-black p-2 text-center w-16">% Pull</th>
              </tr>
              <tr>
                {BULAN_LIST.map(b => (
                  <th key={b} className="border border-black p-1 text-center w-10 text-[10px]">{b.substring(0,3)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {daftarTarget.length === 0 ? (
                <tr>
                  <td colSpan={20} className="border border-black p-6 text-center text-gray-500">
                    Belum ada target yang tersedia. Pastikan Super Admin sudah menginput dan mengunci target.
                  </td>
                </tr>
              ) : (
                daftarTarget.map((target, index) => {
                  let totalRealisasiBaris = 0;

                  return (
                    <tr key={target.id} className="hover:bg-gray-50 bg-white">
                      <td className="border border-black p-2 text-center">{index + 1}</td>
                      <td className="border border-black p-2 text-center">-</td> 
                      <td className="border border-black p-2 text-[10px]">{target.nama_subkegiatan || target.nama_program}</td>
                      <td className="border border-black p-2">{target.indikator}</td>
                      <td className="border border-black p-2 text-center font-bold">{target.targetVolume}</td>
                      <td className="border border-black p-2 text-center">{target.satuan}</td>
                      
                      {/* LOOPING BULAN */}
                      {BULAN_LIST.map(bulan => {
                        const isPast = cekBulanTerlewat(bulan);
                        const realisasi = riwayat.find(r => r.target_id === target.id && r.bulan === bulan);
                        if (realisasi) totalRealisasiBaris += Number(realisasi.volume);

                        return (
                          <td 
                            key={bulan} 
                            onClick={() => handleBukaModal(target, bulan)}
                            className={`border border-black p-1 text-center cursor-pointer transition
                              ${isPast ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'hover:bg-yellow-200'}
                              ${realisasi ? 'font-bold text-black' : ''}
                            `}
                          >
                            {realisasi ? realisasi.volume : "-"}
                          </td>
                        );
                      })}
                      
                      {/* TOTAL & PERSEN BARIS (Read-Only) */}
                      <td className="border border-black p-2 text-center font-bold bg-gray-100">{totalRealisasiBaris}</td>
                      <td className="border border-black p-2 text-center font-bold bg-gray-100">
                        {target.targetVolume > 0 ? ((totalRealisasiBaris / Number(target.targetVolume)) * 100).toFixed(2) : "0.00"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {/* BARIS TOTAL BIDANG */}
            {daftarTarget.length > 0 && (
              <tfoot>
                <tr className="bg-gray-300 font-bold">
                  <td colSpan={6} className="border border-black p-2 text-center text-sm">JUMLAH TOTAL BIDANG</td>
                  <td colSpan={12} className="border border-black p-2"></td>
                  <td className="border border-black p-2 text-center text-sm">{totalRealisasiKeseluruhan}</td>
                  <td className="border border-black p-2 text-center text-sm">{persenTotalBidang}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* BAGIAN CATATAN PERMASALAHAN & UPAYA */}
        <div className="mt-6 space-y-4">
          <div>
            <label className="block font-bold text-sm text-black mb-1">PERMASALAHAN ATAU FAKTOR PENGHAMBAT KEBERHASILAN PENCAPAIAN KINERJA :</label>
            <textarea 
              rows={3} 
              value={permasalahan} 
              onChange={(e) => setPermasalahan(e.target.value)} 
              placeholder="1. ..."
              className="w-full border border-black rounded p-2 text-sm outline-none focus:bg-yellow-50"
            ></textarea>
          </div>
          <div>
            <label className="block font-bold text-sm text-black mb-1">UPAYA TINDAK LANJUT YANG TELAH DILAKUKAN :</label>
            <textarea 
              rows={3} 
              value={upaya} 
              onChange={(e) => setUpaya(e.target.value)} 
              placeholder="1. ..."
              className="w-full border border-black rounded p-2 text-sm outline-none focus:bg-yellow-50"
            ></textarea>
          </div>
          <button 
            onClick={handleSimpanCatatan}
            className="bg-[#1e3a8a] text-white px-6 py-2 rounded shadow hover:bg-blue-900 transition font-medium text-sm"
          >
            Simpan Catatan
          </button>
        </div>

      </main>

      {/* ================= MODAL INPUT CEPAT ================= */}
      {isModalOpen && selectedTarget && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="flex justify-between items-center p-4 border-b bg-gray-50 rounded-t-xl">
              <h3 className="text-lg font-bold text-[#1e3a8a]">Input Realisasi</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-700 text-2xl font-bold">&times;</button>
            </div>

            <form onSubmit={handleSimpan} className="p-6 space-y-4">
              <div className="bg-blue-50 p-3 rounded border border-blue-200 text-sm">
                <p className="text-gray-600">Indikator:</p>
                <p className="font-bold text-[#1e3a8a]">{selectedTarget.indikator}</p>
                <p className="text-gray-600 mt-2">Bulan: <span className="font-bold text-black">{bulanAktif}</span></p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Volume Realisasi</label>
                <input 
                  type="number" 
                  value={volume} 
                  onChange={(e) => setVolume(e.target.value)} 
                  className="w-full border border-gray-300 rounded p-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-lg font-bold text-center" 
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Penjelasan Fisik / Kendala Bulan Ini</label>
                <textarea 
                  rows={2}
                  value={penjelasanFisik} 
                  onChange={(e) => setPenjelasanFisik(e.target.value)} 
                  placeholder="Contoh: Terkendala cuaca, dll..."
                  className="w-full border border-gray-300 rounded p-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-sm resize-none" 
                ></textarea>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded bg-gray-200 text-gray-700 hover:bg-gray-300 font-medium transition">
                  Batal
                </button>
                <button type="submit" className="px-6 py-2 rounded bg-green-600 text-white hover:bg-green-700 font-medium shadow transition">
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}