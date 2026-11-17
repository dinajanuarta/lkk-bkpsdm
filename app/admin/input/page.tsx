"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const BULAN_LIST = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni", 
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

export default function AdminBidangInput() {
  const router = useRouter();
  
  // State Navigasi
  const [activeTab, setActiveTab] = useState("beranda");

  // State Data
  const [daftarTarget, setDaftarTarget] = useState<any[]>([]);
  const [riwayat, setRiwayat] = useState<any[]>([]);
  const [lockedPeriods, setLockedPeriods] = useState<string[]>([]);
  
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
      
      // Filter BID001, tipe subkegiatan, dan yang sudah dikunci
      const targetBidang1 = parsedMaster.filter((item: any) => 
        item.bidang_id === "BID001" && 
        item.tipe === "subkegiatan" && 
        item.isLocked === true
      );
      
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

    const savedLocked = localStorage.getItem("locked_periods");
    if (savedLocked) setLockedPeriods(JSON.parse(savedLocked));
  }, []);

  // Simpan Catatan Permasalahan & Upaya
  const handleSimpanCatatan = () => {
    localStorage.setItem("catatan_bidang1", JSON.stringify({ permasalahan, upaya }));
    alert("Catatan berhasil disimpan!");
  };

  // Cek apakah bulan terlewat atau dikunci
  const cekBulanTerkunci = (namaBulan: string) => {
    const now = new Date();
    const currentMonthIndex = now.getMonth();
    const selectedMonthIndex = BULAN_LIST.indexOf(namaBulan);
    
    const isPast = selectedMonthIndex < currentMonthIndex;
    const monthIndexStr = (selectedMonthIndex + 1).toString().padStart(2, '0');
    const periodKey = `2026-${monthIndexStr}`;
    const isManuallyLocked = lockedPeriods.includes(periodKey);

    return isPast || isManuallyLocked;
  };

  // Buka modal untuk edit/tambah realisasi
  const handleBukaModal = (target: any, bulan: string) => {
    if (cekBulanTerkunci(bulan)) {
      alert("Periode bulan ini sudah dikunci (Otomatis/Manual) dan tidak dapat diubah.");
      return;
    }

    setSelectedTarget(target);
    setBulanAktif(bulan);

    const existingData = riwayat.find(r => r.target_id === target.id && r.bulan === bulan);
    setVolume(existingData ? existingData.volume : "");
    setPenjelasanFisik(existingData ? existingData.penjelasanFisik : "");
    setIsModalOpen(true);
  };

  // Simpan Realisasi
  const handleSimpan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!volume) return alert("Volume wajib diisi!");

    const existingIndex = riwayat.findIndex(r => r.target_id === selectedTarget.id && r.bulan === bulanAktif);
    let updatedRiwayat = [...riwayat];

    if (existingIndex !== -1) {
      updatedRiwayat[existingIndex] = { 
        ...updatedRiwayat[existingIndex], 
        volume: volume, 
        penjelasanFisik: penjelasanFisik,
        timestamp: new Date().toLocaleString('id-ID') 
      };
    } else {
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
    alert("Realisasi berhasil disimpan!");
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

  // Cek apakah tombol simpan catatan harus disabled
  const isCatatanFormValid = permasalahan.trim() !== "" && upaya.trim() !== "";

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

      {/* NAVIGASI TAB */}
      <div className="bg-gray-100 border-b border-gray-300 px-6 print:hidden">
        <div className="flex gap-4 max-w-[1400px] mx-auto">
          <button onClick={() => setActiveTab("beranda")} className={`py-3 px-4 font-semibold border-b-4 transition ${activeTab === "beranda" ? "border-[#1e3a8a] text-[#1e3a8a]" : "border-transparent text-gray-500 hover:text-gray-700"}`}>🏠 Beranda</button>
          <button onClick={() => setActiveTab("input")} className={`py-3 px-4 font-semibold border-b-4 transition ${activeTab === "input" ? "border-[#1e3a8a] text-[#1e3a8a]" : "border-transparent text-gray-500 hover:text-gray-700"}`}>📝 Input Realisasi</button>
        </div>
      </div>

      <main className="max-w-[1400px] mx-auto p-6 mt-4">
        
        {/* --- KONTEN: BERANDA ADMIN --- */}
        {activeTab === "beranda" && (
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
                      <tr><td colSpan={5} className="border p-6 text-center text-gray-500">Belum ada realisasi yang diinput.</td></tr>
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
        )}

        {/* --- KONTEN: INPUT REALISASI --- */}
        {activeTab === "input" && (
          <div className="space-y-6">
            
            {/* HEADER JUDUL TABEL */}
            <div className="mb-4">
              <h2 className="text-lg font-bold text-blue-800 uppercase">4. BIDANG PENGEMBANGAN KOMPETENSI APARATUR</h2>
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
                          <td className="border border-black p-2 text-center">{target.kode_rekening || "-"}</td> 
                          <td className="border border-black p-2 text-[10px]">{target.nama_subkegiatan || target.nama_program}</td>
                          <td className="border border-black p-2">{target.indikator}</td>
                          <td className="border border-black p-2 text-center font-bold">{target.targetVolume}</td>
                          <td className="border border-black p-2 text-center">{target.satuan}</td>
                          
                          {/* LOOPING BULAN */}
                          {BULAN_LIST.map(bulan => {
                            const isLocked = cekBulanTerkunci(bulan);
                            const realisasi = riwayat.find(r => r.target_id === target.id && r.bulan === bulan);
                            if (realisasi) totalRealisasiBaris += Number(realisasi.volume);

                            return (
                              <td 
                                key={bulan} 
                                onClick={() => handleBukaModal(target, bulan)}
                                className={`border border-black p-1 text-center transition
                                  ${isLocked ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'cursor-pointer hover:bg-yellow-200'}
                                  ${realisasi && !isLocked ? 'font-bold text-black' : ''}
                                `}
                                title={isLocked ? "Periode terkunci" : "Klik untuk input realisasi"}
                              >
                                {realisasi ? realisasi.volume : "-"}
                              </td>
                            );
                          })}
                          
                          {/* TOTAL & PERSEN BARIS */}
                          <td className="border border-black p-2 text-center font-bold bg-gray-100">{totalRealisasiBaris}</td>
                          <td className="border border-black p-2 text-center font-bold bg-gray-100">
                            {Number(target.targetVolume) > 0 ? ((totalRealisasiBaris / Number(target.targetVolume)) * 100).toFixed(2) : "0.00"}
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
            <div className="mt-6 space-y-4 bg-gray-50 p-6 rounded-lg border border-gray-200">
              <div className="mb-2">
                <h3 className="font-bold text-lg text-[#1e3a8a]">Catatan Evaluasi Kinerja</h3>
              </div>

              <div>
                <label className="block font-bold text-sm text-black mb-1">PERMASALAHAN ATAU FAKTOR PENGHAMBAT KEBERHASILAN PENCAPAIAN KINERJA :</label>
                <textarea 
                  rows={3} 
                  value={permasalahan} 
                  onChange={(e) => setPermasalahan(e.target.value)} 
                  placeholder="1. ..."
                  className="w-full border border-black rounded p-2 text-sm outline-none focus:bg-white"
                ></textarea>
              </div>
              <div>
                <label className="block font-bold text-sm text-black mb-1">UPAYA TINDAK LANJUT YANG TELAH DILAKUKAN :</label>
                <textarea 
                  rows={3} 
                  value={upaya} 
                  onChange={(e) => setUpaya(e.target.value)} 
                  placeholder="1. ..."
                  className="w-full border border-black rounded p-2 text-sm outline-none focus:bg-white"
                ></textarea>
              </div>
              
              <button 
                onClick={handleSimpanCatatan}
                disabled={!isCatatanFormValid}
                className={`px-6 py-2 rounded shadow transition font-medium text-sm text-white ${
                  isCatatanFormValid 
                    ? "bg-[#1e3a8a] hover:bg-blue-900 cursor-pointer" 
                    : "bg-gray-400 cursor-not-allowed"
                }`}
                title={!isCatatanFormValid ? "Isi kedua kolom terlebih dahulu" : "Simpan Catatan"}
              >
                Simpan Catatan
              </button>
            </div>

          </div>
        )}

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
                <label className="block text-sm font-medium text-gray-700 mb-1">Penjelasan Fisik / Kendala</label>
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