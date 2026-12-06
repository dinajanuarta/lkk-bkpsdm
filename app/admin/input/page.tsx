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

// Catatan evaluasi disimpan per bulan: { "November": { permasalahan, upaya }, ... }
type CatatanBulananMap = Record<string, { permasalahan: string; upaya: string }>;

export default function AdminBidangInput() {
  const router = useRouter();
  const { toasts, showToast, dismissToast } = useToast();

  // State User Login
  const [currentUser, setCurrentUserState] = useState<CurrentUser | null>(null);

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

  // State Popup Konfirmasi Logout
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const bidangId = currentUser?.bidang_id || "BID001";
  const bidangNum = Number(bidangId.replace(/\D/g, "")) || 1;
  const realisasiKey = `realisasi_bidang${bidangNum}`;
  const catatanKey = `catatan_bulanan_bidang${bidangNum}`;
  const namaBidang = getNamaBidang(bidangId);

  // Ambil data user & data kinerja saat halaman dimuat
  useEffect(() => {
    const user = getCurrentUser("Admin Bidang");
    if (!user) {
      router.push("/");
      return;
    }
    setCurrentUserState(user);

    const bId = user.bidang_id || "BID001";
    const bNum = Number(bId.replace(/\D/g, "")) || 1;

    const masterData = localStorage.getItem("master_program");
    if (masterData) {
      const parsedMaster: MasterData[] = JSON.parse(masterData);

      // Filter sesuai bidang akun login, tipe subkegiatan/indikator, dikunci, dan masih aktif
      const targetBidang = parsedMaster.filter(
        (item) =>
          item.bidang_id === bId &&
          (item.tipe === "subkegiatan" || item.tipe === "indikator") &&
          item.isLocked === true &&
          item.isActive !== false
      );

      setDaftarTarget(targetBidang);
    }

    const savedRiwayat = localStorage.getItem(`realisasi_bidang${bNum}`);
    if (savedRiwayat) setRiwayat(JSON.parse(savedRiwayat));
    else setRiwayat([]);

    const savedCatatan = localStorage.getItem(`catatan_bulanan_bidang${bNum}`);
    if (savedCatatan) setCatatanBulanan(JSON.parse(savedCatatan));
    else setCatatanBulanan({});

    const savedLocked = localStorage.getItem("locked_periods");
    if (savedLocked) setLockedPeriods(JSON.parse(savedLocked));
  }, [router]);

  // Cek apakah bulan dikunci
  const isBulanLocked = (namaBulan: string) => {
    return cekBulanTerkunci(namaBulan, lockedPeriods, "2026");
  };

  // Buka modal untuk edit/tambah realisasi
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

  // Simpan Realisasi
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
    localStorage.setItem(realisasiKey, JSON.stringify(updatedRiwayat));

    const logBaru = {
      id: Date.now().toString(),
      waktu: new Date().toLocaleString("id-ID"),
      user: currentUser?.username || "admin_bidang",
      aksi: "Update Realisasi",
      detail: `Mengisi realisasi bulan ${bulanAktif} untuk "${selectedTarget.indikator}" sebanyak ${volume}.`,
    };
    const existingLogs = JSON.parse(localStorage.getItem("log_aktivitas") || "[]");
    localStorage.setItem("log_aktivitas", JSON.stringify([logBaru, ...existingLogs]));

    setIsModalOpen(false);
    showToast("success", "Realisasi berhasil disimpan!");
  };

  // Simpan catatan evaluasi untuk satu bulan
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
    localStorage.setItem(catatanKey, JSON.stringify(updated));

    const logBaru = {
      id: Date.now().toString(),
      waktu: new Date().toLocaleString("id-ID"),
      user: currentUser?.username || "admin_bidang",
      aksi: "Update Catatan Evaluasi",
      detail: `Memperbarui catatan evaluasi kinerja bulan ${bulan}.`,
    };
    const existingLogs = JSON.parse(localStorage.getItem("log_aktivitas") || "[]");
    localStorage.setItem("log_aktivitas", JSON.stringify([logBaru, ...existingLogs]));

    showToast("success", `Catatan bulan ${bulan} berhasil disimpan!`);
  };

  // Simpan perubahan profil Admin Bidang
  const handleSaveProfile = (updates: {
    nama: string;
    nip: string;
    email: string;
  }) => {
    if (!currentUser) return;
    const updatedUser = saveUserProfile(currentUser, updates);
    setCurrentUserState(updatedUser);
    showToast("success", "Profil berhasil diperbarui!");
  };

  // Ganti password Admin Bidang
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

  // Proses Logout setelah konfirmasi
  const handleConfirmLogout = () => {
    setIsLoggingOut(true);
    clearCurrentUser();
    setIsLogoutModalOpen(false);
    router.push("/");
  };

  // Hitung Total Keseluruhan Bidang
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

      {/* POPUP KONFIRMASI LOGOUT */}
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
