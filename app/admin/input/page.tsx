"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { MasterData, RealisasiItem } from "@/types/lkk";
import { BULAN_LIST } from "@/lib/constants";
import { cekBulanTerkunci, hitungPersentase } from "@/lib/utils";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminNavTabs from "@/components/admin/AdminNavTabs";
import AdminBerandaTab from "@/components/admin/AdminBerandaTab";
import AdminInputTab from "@/components/admin/AdminInputTab";
import RealisasiModal from "@/components/admin/RealisasiModal";
// Catatan evaluasi disimpan per bulan: { "November": { permasalahan, upaya }, ... }
type CatatanBulananMap = Record<string, { permasalahan: string; upaya: string }>;

export default function AdminBidangInput() {
  const router = useRouter();
  
  // State Navigasi
  const [activeTab, setActiveTab] = useState("beranda");

  // State Data
  const [daftarTarget, setDaftarTarget] = useState<MasterData[]>([]);
  const [riwayat, setRiwayat] = useState<RealisasiItem[]>([]);
  const [lockedPeriods, setLockedPeriods] = useState<string[]>([]);
  
  // State Form Modal Realisasi
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState<MasterData | null>(null);
  const [bulanAktif, setBulanAktif] = useState("");
  const [volume, setVolume] = useState("");
  const [penjelasanFisik, setPenjelasanFisik] = useState("");
  
  // State Catatan Evaluasi (per bulan)
  const [catatanBulanan, setCatatanBulanan] = useState<CatatanBulananMap>({});

  // Ambil data saat halaman dimuat
  useEffect(() => {
    const masterData = localStorage.getItem("master_program");
    if (masterData) {
      const parsedMaster: MasterData[] = JSON.parse(masterData);
      
      // Filter BID001, tipe subkegiatan, dan yang sudah dikunci
      const targetBidang1 = parsedMaster.filter((item) => 
        item.bidang_id === "BID001" && 
        item.tipe === "subkegiatan" && 
        item.isLocked === true
      );
      
      setDaftarTarget(targetBidang1);
    }

    const savedRiwayat = localStorage.getItem("realisasi_bidang1");
    if (savedRiwayat) setRiwayat(JSON.parse(savedRiwayat));

    const savedCatatan = localStorage.getItem("catatan_bulanan_bidang1");
    if (savedCatatan) setCatatanBulanan(JSON.parse(savedCatatan));

    const savedLocked = localStorage.getItem("locked_periods");
    if (savedLocked) setLockedPeriods(JSON.parse(savedLocked));
  }, []);

  // Cek apakah bulan terlewat atau dikunci
  const isBulanLocked = (namaBulan: string) => {
    return cekBulanTerkunci(namaBulan, lockedPeriods, "2026");
  };

  // Buka modal untuk edit/tambah realisasi
  const handleBukaModal = (target: MasterData, bulan: string) => {
    if (isBulanLocked(bulan)) {
      alert("Periode bulan ini sudah dikunci (Otomatis/Manual) dan tidak dapat diubah.");
      return;
    }

    setSelectedTarget(target);
    setBulanAktif(bulan);

    const existingData = riwayat.find(r => r.target_id === target.id && r.bulan === bulan);
    setVolume(existingData ? String(existingData.volume) : "");
    setPenjelasanFisik(existingData ? (existingData.penjelasanFisik || "") : "");
    setIsModalOpen(true);
  };

  // Simpan Realisasi
  const handleSimpan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!volume) return alert("Volume wajib diisi!");
    if (!selectedTarget) return;

    const existingIndex = riwayat.findIndex(r => r.target_id === selectedTarget.id && r.bulan === bulanAktif);
    const updatedRiwayat = [...riwayat];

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

  // Simpan catatan evaluasi untuk satu bulan
  const handleSimpanCatatan = (bulan: string, permasalahan: string, upaya: string) => {
    const permasalahanBersih = permasalahan.trim();
    const upayaBersih = upaya.trim();

    const updated: CatatanBulananMap = { ...catatanBulanan };
    if (!permasalahanBersih && !upayaBersih) {
      // Kedua kolom dikosongkan: hapus catatan bulan ini
      delete updated[bulan];
    } else {
      updated[bulan] = { permasalahan: permasalahanBersih, upaya: upayaBersih };
    }

    setCatatanBulanan(updated);
    localStorage.setItem("catatan_bulanan_bidang1", JSON.stringify(updated));

    // Catat Log
    const logBaru = {
      id: Date.now().toString(),
      waktu: new Date().toLocaleString('id-ID'),
      user: "admin_bidang1",
      aksi: "Update Catatan Evaluasi",
      detail: `Memperbarui catatan evaluasi kinerja bulan ${bulan}.`
    };
    const existingLogs = JSON.parse(localStorage.getItem("log_aktivitas") || "[]");
    localStorage.setItem("log_aktivitas", JSON.stringify([logBaru, ...existingLogs]));

    alert(`Catatan bulan ${bulan} berhasil disimpan!`);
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

  const persenTotalBidang = Math.min(
    Number(hitungPersentase(totalRealisasiKeseluruhan, totalTargetKeseluruhan)) || 0,
    100
  ).toFixed(2);

  return (
    <div className="min-h-screen bg-white font-sans pb-10">
      <AdminHeader onLogout={() => router.push("/")} />

      <AdminNavTabs activeTab={activeTab} onTabChange={setActiveTab} />

      <main className="max-w-[1400px] mx-auto p-6 mt-4">
        {activeTab === "beranda" && (
          <AdminBerandaTab 
            totalTargetKeseluruhan={totalTargetKeseluruhan}
            totalRealisasiKeseluruhan={totalRealisasiKeseluruhan}
            persenTotalBidang={persenTotalBidang}
            daftarTarget={daftarTarget}
            riwayat={riwayat}
            catatanBulanan={catatanBulanan}
          />
        )}

        {activeTab === "input" && (
          <AdminInputTab 
            daftarTarget={daftarTarget}
            riwayat={riwayat}
            isBulanLocked={isBulanLocked}
            onBukaModal={handleBukaModal}
            catatanBulanan={catatanBulanan}
            onSimpanCatatan={handleSimpanCatatan}
            totalRealisasiKeseluruhan={totalRealisasiKeseluruhan}
            persenTotalBidang={persenTotalBidang}
          />
        )}
      </main>

      <RealisasiModal 
        isOpen={isModalOpen}
        target={selectedTarget}
        bulanAktif={bulanAktif}
        volume={volume}
        penjelasanFisik={penjelasanFisik}
        onChangeVolume={setVolume}
        onChangePenjelasanFisik={setPenjelasanFisik}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSimpan}
      />
    </div>
  );
}