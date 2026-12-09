"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CurrentUser, MasterData, RealisasiItem } from "@/types/lkk";
import { BULAN_LIST } from "@/lib/constants";
import { cekBulanTerkunci, hitungPersentase } from "@/lib/utils";
import {
  changeAdminPassword,
  clearCurrentUser,
  getCurrentUser,
  getNamaBidang,
  saveUserProfile,
} from "@/lib/auth";
import { useToast } from "@/lib/useToast";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminNavTabs from "@/components/admin/AdminNavTabs";
import AdminBerandaTab from "@/components/admin/AdminBerandaTab";
import AdminInputTab from "@/components/admin/AdminInputTab";
import RealisasiModal from "@/components/admin/RealisasiModal";
import ProfileView from "@/components/common/ProfileView";
import ConfirmModal from "@/components/common/ConfirmModal";
import ToastBanner from "@/components/common/ToastBanner";

type CatatanBulananMap = Record<string, { permasalahan: string; upaya: string }>;

export default function AdminBidangInput() {
  const router = useRouter();
  const { toasts, showToast, dismissToast } = useToast();

  const [currentUser, setCurrentUserState] = useState<CurrentUser | null>(null);
  const [activeTab, setActiveTab] = useState("beranda");

  const [daftarTarget, setDaftarTarget] = useState<MasterData[]>([]);
  const [riwayat, setRiwayat] = useState<RealisasiItem[]>([]);
  const [lockedPeriods, setLockedPeriods] = useState<string[]>([]);
  
  // 1. INISIALISASI DENGAN STRING KOSONG (Agar tidak error saat Prerender)
  const [selectedTahun, setSelectedTahun] = useState("");

  // 2. STATE UNTUK MENYIMPAN TAHUN TERSEDIA
  const [tahunTersedia, setTahunTersedia] = useState<string[]>([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState<MasterData | null>(null);
  const [bulanAktif, setBulanAktif] = useState("");
  const [volume, setVolume] = useState("");
  const [penjelasanFisik, setPenjelasanFisik] = useState("");

  const [catatanBulanan, setCatatanBulanan] = useState<CatatanBulananMap>({});
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const bidangId = currentUser?.bidang_id || "BID001";
  const bidangNum = Number(bidangId.replace(/\D/g, "")) || 1;
  const realisasiKey = `realisasi_bidang${bidangNum}`;
  const catatanKey = `catatan_bulanan_bidang${bidangNum}`;
  const namaBidang = getNamaBidang(bidangId);

  // 3. TAMBAHKAN USE-EFFECT UNTUK MENGISI TAHUN & DAFTAR TAHUN SETELAH MOUNT
  useEffect(() => {
    const currentYear = new Date().getFullYear();
    setSelectedTahun(currentYear.toString());
    setTahunTersedia([currentYear.toString(), (currentYear - 1).toString()]);
  }, []);

  useEffect(() => {
    // Jangan jalankan fetch data jika selectedTahun masih kosong
    if (!selectedTahun) return;

    const user = getCurrentUser("Admin Bidang");
    if (!user) {
      router.push("/");
      return;
    }
    setCurrentUserState(user);

    const bId = user.bidang_id || "BID001";

    const masterData = localStorage.getItem("master_program");
    if (masterData) {
      const parsedMaster: MasterData[] = JSON.parse(masterData);
      // Filter data master untuk bidang ini
      const targetBidang = parsedMaster.filter(
        (item) =>
          item.bidang_id === bId &&
          (item.tipe === "subkegiatan" || item.tipe === "indikator") &&
          item.isLocked === true &&
          item.isActive !== false
      );
      setDaftarTarget(targetBidang);
    }

    // Ambil data riwayat & catatan berdasarkan tahun yang dipilih
    const savedRiwayat = localStorage.getItem(`${realisasiKey}_${selectedTahun}`);
    if (savedRiwayat) setRiwayat(JSON.parse(savedRiwayat));
    else setRiwayat([]);

    const savedCatatan = localStorage.getItem(`${catatanKey}_${selectedTahun}`);
    if (savedCatatan) setCatatanBulanan(JSON.parse(savedCatatan));
    else setCatatanBulanan({});

    const savedLocked = localStorage.getItem("locked_periods");
    if (savedLocked) setLockedPeriods(JSON.parse(savedLocked));
    
  }, [router, selectedTahun, realisasiKey, catatanKey]);

  // Cek kunci periode
  const isBulanLocked = (namaBulan: string) => {
    if (!selectedTahun) return false;
    return cekBulanTerkunci(namaBulan, lockedPeriods, selectedTahun);
  };

  const handleBukaModal = (target: MasterData, bulan: string) => {
    if (isBulanLocked(bulan)) {
      showToast("warning", "Periode bulan ini sudah dikunci dan tidak dapat diubah.");
      return;
    }

    setSelectedTarget(target);
    setBulanAktif(bulan);

    const existingData = riwayat.find((r) => r.target_id === target.id && r.bulan === bulan);
    setVolume(existingData ? String(existingData.volume) : "");
    setPenjelasanFisik(existingData ? existingData.penjelasanFisik || "" : "");
    setIsModalOpen(true);
  };

  const handleSimpan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!volume) {
      showToast("error", "Volume realisasi wajib diisi!");
      return;
    }
    if (!selectedTarget) return;

    const existingIndex = riwayat.findIndex(
      (r) => r.target_id === selectedTarget.id && r.bulan === bulanAktif
    );
    const updatedRiwayat = [...riwayat];

    if (existingIndex !== -1) {
      updatedRiwayat[existingIndex] = {
        ...updatedRiwayat[existingIndex],
        volume: volume,
        penjelasanFisik: penjelasanFisik,
        timestamp: new Date().toLocaleString("id-ID"),
      };
    } else {
      updatedRiwayat.push({
        id: Date.now().toString(),
        target_id: selectedTarget.id,
        nama_indikator: selectedTarget.indikator,
        bulan: bulanAktif,
        volume: volume,
        penjelasanFisik: penjelasanFisik,
        timestamp: new Date().toLocaleString("id-ID"),
      });
    }

    setRiwayat(updatedRiwayat);
    localStorage.setItem(`${realisasiKey}_${selectedTahun}`, JSON.stringify(updatedRiwayat));

    const logBaru = {
      id: Date.now().toString(),
      waktu: new Date().toLocaleString("id-ID"),
      user: currentUser?.username || "admin_bidang",
      aksi: "Update Realisasi",
      detail: `Mengisi realisasi bulan ${bulanAktif} tahun ${selectedTahun} untuk "${selectedTarget.indikator}" sebanyak ${volume}.`,
    };
    const existingLogs = JSON.parse(localStorage.getItem("log_aktivitas") || "[]");
    localStorage.setItem("log_aktivitas", JSON.stringify([logBaru, ...existingLogs]));

    setIsModalOpen(false);
    showToast("success", "Realisasi berhasil disimpan!");
  };

  const handleSimpanCatatan = (bulan: string, permasalahan: string, upaya: string) => {
    const permasalahanBersih = permasalahan.trim();
    const upayaBersih = upaya.trim();

    const updated: CatatanBulananMap = { ...catatanBulanan };
    if (!permasalahanBersih && !upayaBersih) {
      delete updated[bulan];
    } else {
      updated[bulan] = { permasalahan: permasalahanBersih, upaya: upayaBersih };
    }

    setCatatanBulanan(updated);
    localStorage.setItem(`${catatanKey}_${selectedTahun}`, JSON.stringify(updated));

    const logBaru = {
      id: Date.now().toString(),
      waktu: new Date().toLocaleString("id-ID"),
      user: currentUser?.username || "admin_bidang",
      aksi: "Update Catatan Evaluasi",
      detail: `Memperbarui catatan evaluasi kinerja bulan ${bulan} tahun ${selectedTahun}.`,
    };
    const existingLogs = JSON.parse(localStorage.getItem("log_aktivitas") || "[]");
    localStorage.setItem("log_aktivitas", JSON.stringify([logBaru, ...existingLogs]));

    showToast("success", `Catatan bulan ${bulan} berhasil disimpan!`);
  };

  const handleSaveProfile = (updates: { nama: string; nip: string; email: string; }) => {
    if (!currentUser) return;
    const updatedUser = saveUserProfile(currentUser, updates);
    setCurrentUserState(updatedUser);
    showToast("success", "Profil berhasil diperbarui!");
  };

  const handleChangePassword = (oldPassword: string, newPassword: string) => {
    if (!currentUser) return { ok: false, message: "Sesi pengguna tidak ditemukan." };
    const result = changeAdminPassword(currentUser.id, oldPassword, newPassword);
    if (result.ok) {
      showToast("success", result.message);
    } else {
      showToast("error", result.message);
    }
    return result;
  };

  const handleConfirmLogout = () => {
    setIsLoggingOut(true);
    clearCurrentUser();
    setIsLogoutModalOpen(false);
    router.push("/");
  };

  let totalTargetKeseluruhan = 0;
  let totalRealisasiKeseluruhan = 0;

  daftarTarget.forEach((t) => {
    totalTargetKeseluruhan += Number(t.targetVolume);
    BULAN_LIST.forEach((b) => {
      const r = riwayat.find((item) => item.target_id === t.id && item.bulan === b);
      if (r) totalRealisasiKeseluruhan += Number(r.volume);
    });
  });

  const persenTotalBidang = Math.min(
    Number(hitungPersentase(totalRealisasiKeseluruhan, totalTargetKeseluruhan)) || 0,
    100
  ).toFixed(2);

  return (
    <div className="min-h-screen bg-white font-sans pb-10">
      <ToastBanner toasts={toasts} onDismiss={dismissToast} />

      <AdminHeader
        user={currentUser}
        onOpenProfile={() => setActiveTab("profil")}
        onRequestLogout={() => setIsLogoutModalOpen(true)}
      />

      <AdminNavTabs activeTab={activeTab} onTabChange={setActiveTab} />

      <main className="max-w-[1400px] mx-auto p-6 mt-4">
        
        {/* DROPDOWN PILIH TAHUN */}
        <div className="mb-6 flex justify-between items-center bg-gray-50 p-4 border border-gray-200 rounded-lg">
          <div>
            <h2 className="text-lg font-bold text-gray-800">Periode Laporan</h2>
            <p className="text-xs text-gray-500">Pilih tahun untuk melihat/menginput data.</p>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-sm font-bold text-gray-700">Tahun:</label>
            <select
              value={selectedTahun}
              onChange={(e) => setSelectedTahun(e.target.value)}
              className="border border-gray-300 rounded-md px-4 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-[#1D4ED8] cursor-pointer bg-white"
              disabled={!selectedTahun}
            >
              {/* PERBAIKAN: Render opsi fallback yang sama persis antara Server & Client */}
              {tahunTersedia.length === 0 ? (
                <option value="">Memuat tahun...</option>
              ) : (
                tahunTersedia.map((th) => (
                  <option key={th} value={th}>{th}</option>
                ))
              )}
            </select>
          </div>
        </div>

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
            namaBidang={namaBidang}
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

        {activeTab === "profil" && currentUser && (
          <div className="space-y-4">
            <div className="flex items-center justify-between max-w-4xl mx-auto">
              <div>
                <h2 className="text-2xl font-bold text-[#1D4ED8]">Profil Saya</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Kelola informasi akun Admin Bidang Anda.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("beranda")}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 text-sm font-medium transition cursor-pointer"
              >
                ← Kembali ke Beranda
              </button>
            </div>
            <ProfileView
              key={currentUser.id}
              user={currentUser}
              onSaveProfile={handleSaveProfile}
              onChangePassword={handleChangePassword}
            />
          </div>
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

      <ConfirmModal
        isOpen={isLogoutModalOpen}
        title="Konfirmasi Keluar"
        message="Apakah Anda yakin ingin keluar dari akun?"
        confirmLabel="Ya, Keluar"
        cancelLabel="Batal"
        variant="danger"
        isLoading={isLoggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setIsLogoutModalOpen(false)}
      />
    </div>
  );
}