"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CurrentUser, MasterData, RealisasiItem } from "@/types/lkk";
import { BULAN_LIST } from "@/lib/constants";
import {
  clearCurrentUser,
  getCurrentUser,
  getNamaBidang,
  saveUserProfile,
} from "@/lib/auth";
import { useToast } from "@/lib/useToast";
import { API_ENDPOINTS } from "@/lib/api";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminNavTabs from "@/components/admin/AdminNavTabs";
import AdminBerandaTab from "@/components/admin/AdminBerandaTab";
import AdminInputTab from "@/components/admin/AdminInputTab";
import RealisasiModal from "@/components/admin/RealisasiModal";
import ProfileView from "@/components/common/ProfileView";
import ConfirmModal from "@/components/common/ConfirmModal";
import ToastBanner from "@/components/common/ToastBanner";

type CatatanBulananMap = Record<
  string,
  { permasalahan: string; upaya: string }
>;

type PeriodeBackend = {
  id_periode: string;
  tahun: number | string;
  bulan: number | string;
  nama_periode: string;
  status: string;
};

type RealisasiBackend = {
  id_realisasi: string;
  id_target_kinerja: string;
  id_periode: string;
  realisasi_volume: string | number;
  permasalahan?: string | null;
  upaya_tindak_lanjut?: string | null;
  created_at?: string;
  updated_at?: string;
  periode?: PeriodeBackend;
};

const getToken = () => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("lkk_token");
};

const getPesanError = (result: any) => {
  if (result?.errors) {
    return Object.values(result.errors).flat().join("\n");
  }

  return result?.message || "Terjadi kesalahan saat menghubungi server.";
};

const fetchJson = async (url: string, options: RequestInit = {}) => {
  const token = getToken();

  if (!token) {
    throw new Error("Token login tidak ditemukan. Silakan login kembali.");
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  let result: any = {};

  try {
    result = await response.json();
  } catch {
    result = {};
  }

  if (!response.ok) {
    throw new Error(getPesanError(result));
  }

  return result;
};

// Mengambil seluruh halaman paginator Laravel.
const fetchAllPages = async (url: string): Promise<any[]> => {
  const seluruhData: any[] = [];
  let halaman = 1;
  let halamanTerakhir = 1;

  do {
    const pemisah = url.includes("?") ? "&" : "?";
    const result = await fetchJson(`${url}${pemisah}page=${halaman}`);

    // Mendukung response paginator langsung maupun response berlapis.
    const paginator =
      result?.data?.data
        ? result.data
        : result?.data && Array.isArray(result.data)
          ? result
          : result;

    const dataHalaman = Array.isArray(paginator?.data)
      ? paginator.data
      : [];

    seluruhData.push(...dataHalaman);

    halamanTerakhir = Number(paginator?.last_page || 1);
    halaman += 1;
  } while (halaman <= halamanTerakhir);

  return seluruhData;
};

// Mengambil nilai rata-rata % Fisik berdasarkan bidang akun yang login.
const ambilPersenTotalBidang = (
  result: any,
  bidangId: string | number
): string => {
  const dataBidang = Array.isArray(result?.data)
    ? result.data
    : [];

  const idBidangLogin = Number(
    String(bidangId).replace(/^BID/i, "")
  );

  const bidangLogin = dataBidang.find(
    (item: any) => Number(item?.bidang?.id) === idBidangLogin
  );

  return String(bidangLogin?.jumlah_total_bidang ?? "0.00");
};

const ambilNama = (...nilai: any[]): string => {
  const ditemukan = nilai.find(
    (item) => typeof item === "string" && item.trim() !== ""
  );

  return ditemukan || "";
};

// Mapping Target Kinerja dari struktur relasi Backend ke MasterData FE.
const mapTargetKinerja = (raw: any): MasterData => {
  const indikator = raw?.indikator || {};

  const program =
    indikator?.program ||
    indikator?.program_data ||
    null;

  const kegiatan =
    indikator?.kegiatan ||
    indikator?.sub_kegiatan?.kegiatan ||
    indikator?.subKegiatan?.kegiatan ||
    null;

  const subKegiatan =
    indikator?.sub_kegiatan ||
    indikator?.subKegiatan ||
    null;

  const urusan =
    program?.urusan ||
    null;

  let tipe: MasterData["tipe"] = "program";
  let parentId: string | null = urusan?.id_urusan
    ? String(urusan.id_urusan)
    : null;

  if (subKegiatan) {
    tipe = "subkegiatan";
    parentId = kegiatan?.id_kegiatan
      ? String(kegiatan.id_kegiatan)
      : null;
  } else if (kegiatan) {
    tipe = "kegiatan";
    parentId = program?.id_program
      ? String(program.id_program)
      : null;
  }

  const nama = ambilNama(
    subKegiatan?.nama_sub_kegiatan,
    subKegiatan?.nama_subkegiatan,
    subKegiatan?.nama,
    kegiatan?.nama_kegiatan,
    kegiatan?.nama,
    program?.nama_program,
    program?.nama
  );

  return {
    id: String(raw?.id_target_kinerja || ""),
    parent_id: parentId,
    bidang_id: String(raw?.bidang_id ?? ""),
    urusan_id: urusan?.id_urusan
      ? String(urusan.id_urusan)
      : undefined,
    tipe,
    kode: String(raw?.kode_rekening || ""),
    nama,
    indikator: String(indikator?.nama_indikator || ""),
    targetAnggaran: String(raw?.target_anggaran ?? "0"),
    targetVolume: String(raw?.target_volume ?? "0"),
    satuan: String(raw?.satuan?.nama_satuan || ""),
    realisasiAnggaran: String(raw?.realisasi_anggaran ?? "0"),
    isLocked: raw?.status !== "Terbuka",
    isActive: true,
    kode_rekening: raw?.kode_rekening
      ? String(raw.kode_rekening)
      : undefined,
    nama_subkegiatan: subKegiatan
      ? nama
      : undefined,
    nama_program: program?.nama_program || program?.nama || undefined,
  };
};

const mapRealisasi = (raw: RealisasiBackend): RealisasiItem => {
  const nomorBulan = Number(raw?.periode?.bulan || 0);

  return {
    id: String(raw?.id_realisasi || ""),
    target_id: String(raw?.id_target_kinerja || ""),
    bulan: BULAN_LIST[nomorBulan - 1] || "",
    volume: String(raw?.realisasi_volume ?? "0"),
    timestamp: raw?.updated_at || raw?.created_at || "",
  };
};

export default function AdminBidangInput() {
  const router = useRouter();
  const { toasts, showToast, dismissToast } = useToast();

  const [currentUser, setCurrentUserState] =
    useState<CurrentUser | null>(null);

  const [activeTab, setActiveTab] = useState("beranda");

  const [daftarTarget, setDaftarTarget] = useState<MasterData[]>([]);
  const [riwayat, setRiwayat] = useState<RealisasiItem[]>([]);
  const [catatanBulanan, setCatatanBulanan] =
    useState<CatatanBulananMap>({});

  const [periodeBackend, setPeriodeBackend] =
    useState<PeriodeBackend[]>([]);

  const [selectedTahun, setSelectedTahun] = useState("");
  const [tahunTersedia, setTahunTersedia] = useState<string[]>([]);

    // Tahun berjalan khusus untuk Beranda.
  const [tahunBerjalan, setTahunBerjalan] = useState("");

  // Data khusus Beranda agar tidak terpengaruh pilihan tahun Input Realisasi.
  const [targetBeranda, setTargetBeranda] = useState<MasterData[]>([]);
  const [riwayatBeranda, setRiwayatBeranda] = useState<RealisasiItem[]>([]);
  const [catatanBeranda, setCatatanBeranda] =
    useState<CatatanBulananMap>({});
  const [persenBeranda, setPersenBeranda] = useState("0.00");

  const [isLoadingData, setIsLoadingData] = useState(false);

  // Nilai % Fisik diambil langsung dari Backend.
  const [persenTotalBidang, setPersenTotalBidang] =
    useState("0.00");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTarget, setSelectedTarget] =
    useState<MasterData | null>(null);

  const [bulanAktif, setBulanAktif] = useState("");
  const [volume, setVolume] = useState("");

  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const namaBidang = getNamaBidang(
    currentUser?.bidang_id || ""
  );

  // Tahun berjalan otomatis untuk Beranda dan pilihan awal Input Realisasi.
  useEffect(() => {
    const tahunIni = String(new Date().getFullYear());

    setTahunBerjalan(tahunIni);
    setSelectedTahun(tahunIni);
    setTahunTersedia([tahunIni, String(Number(tahunIni) - 1)]);
  }, []);

  // Ambil identitas pengguna dan data dari Backend.
  useEffect(() => {
    if (!selectedTahun) return;

    let masihAktif = true;

    const muatData = async () => {
      const user = getCurrentUser("Admin Bidang");

      if (!user) {
        router.push("/");
        return;
      }

      setCurrentUserState(user);
      setIsLoadingData(true);

      try {
        const [
          targetRaw,
          periodeRaw,
          realisasiRaw,
          persenFisikRaw,
        ] = await Promise.all([
          fetchAllPages(
            `${API_ENDPOINTS.targetKinerjaAdminBidang}?tahun=${encodeURIComponent(selectedTahun)}`
          ),
          fetchAllPages(
            `${API_ENDPOINTS.periodeAdminBidang}?tahun=${encodeURIComponent(selectedTahun)}`
          ),
          fetchAllPages(API_ENDPOINTS.realisasiAdminBidang),
          fetchJson(
            `${API_ENDPOINTS.realisasiTargetBulanan}?tahun=${encodeURIComponent(selectedTahun)}`
          ),
        ]);

        if (!masihAktif) return;

        const idBidangLogin = Number(
          String(user.bidang_id).replace(/^BID/i, "")
        );

      const targetMapped: MasterData[] = targetRaw
        .map(mapTargetKinerja)
        .filter(
          (item) =>
            item.id &&
            Number(item.bidang_id) === idBidangLogin &&
            item.tipe === "subkegiatan"
        );

        console.log("BIDANG AKUN LOGIN:", user.bidang_id);
        console.log(
          "BIDANG TARGET DARI BACKEND:",
          targetRaw.map((item: any) => item.bidang_id)
        );
        console.log("JUMLAH TARGET DARI BACKEND:", targetRaw.length);
        console.table(
          targetRaw.map((item: any) => ({
            id_target_kinerja: item.id_target_kinerja,
            bidang_id: item.bidang_id,
            tahun: item.tahun,
            id_indikator: item.id_indikator,
            nama_indikator: item.indikator?.nama_indikator,
            id_program: item.indikator?.id_program,
            id_kegiatan: item.indikator?.id_kegiatan,
            id_sub_kegiatan: item.indikator?.id_sub_kegiatan,
            nama_program: item.indikator?.program?.nama_program,
            nama_kegiatan: item.indikator?.kegiatan?.nama_kegiatan,
            nama_sub_kegiatan:
              item.indikator?.sub_kegiatan?.nama_sub_kegiatan ??
              item.indikator?.subKegiatan?.nama_sub_kegiatan,
            kode_rekening: item.kode_rekening,
          }))
        );
        console.log("JUMLAH TARGET SETELAH FILTER:", targetMapped.length);

        const periodeMapped: PeriodeBackend[] = periodeRaw
          .filter(
            (item: PeriodeBackend) =>
              String(item.tahun) === selectedTahun
          );

        const periodeIds = new Set(
          periodeMapped.map((item) => String(item.id_periode))
        );

        const realisasiTahun = (realisasiRaw as RealisasiBackend[])
          .filter((item) => {
            const tahunRealisasi = String(item?.periode?.tahun || "");
            const idPeriode = String(item?.id_periode || "");

            return (
              tahunRealisasi === selectedTahun ||
              periodeIds.has(idPeriode)
            );
          });

        const realisasiMapped = realisasiTahun
          .map(mapRealisasi)
          .filter((item) => item.id && item.target_id && item.bulan);

        const catatanMapped: CatatanBulananMap = {};

        realisasiTahun.forEach((item) => {
          const nomorBulan = Number(item?.periode?.bulan || 0);
          const namaBulan = BULAN_LIST[nomorBulan - 1];

          if (!namaBulan) return;

          const permasalahan = String(item?.permasalahan || "");
          const upaya = String(item?.upaya_tindak_lanjut || "");

          if (
            !catatanMapped[namaBulan] &&
            (permasalahan || upaya)
          ) {
            catatanMapped[namaBulan] = {
              permasalahan,
              upaya,
            };
          }
        });

        setDaftarTarget(targetMapped);
        setPeriodeBackend(periodeMapped);
        setRiwayat(realisasiMapped);
        setCatatanBulanan(catatanMapped);

        // Ambil rata-rata % Fisik sesuai bidang akun yang login.
        setPersenTotalBidang(
          ambilPersenTotalBidang(
            persenFisikRaw,
            user.bidang_id
          )
        );
      } catch (error) {
        console.error("Gagal mengambil data Admin Bidang:", error);

        if (masihAktif) {
          showToast(
            "error",
            error instanceof Error
              ? error.message
              : "Gagal mengambil data dari Backend."
          );
        }
      } finally {
        if (masihAktif) {
          setIsLoadingData(false);
        }
      }
    };

    muatData();

    return () => {
      masihAktif = false;
    };
  }, [router, selectedTahun, showToast]);

  // Mengambil data khusus Beranda berdasarkan tahun berjalan.
  // Tidak terpengaruh pilihan tahun pada Input Realisasi.
  useEffect(() => {
    if (!tahunBerjalan || activeTab !== "beranda") return;

    let masihAktif = true;

    const muatDataBeranda = async () => {
      const user = getCurrentUser("Admin Bidang");

      if (!user) return;

      try {
        const [
          targetRaw,
          periodeRaw,
          realisasiRaw,
          persenFisikRaw,
        ] = await Promise.all([
          fetchAllPages(
            `${API_ENDPOINTS.targetKinerjaAdminBidang}?tahun=${encodeURIComponent(tahunBerjalan)}`
          ),
          fetchAllPages(
            `${API_ENDPOINTS.periodeAdminBidang}?tahun=${encodeURIComponent(tahunBerjalan)}`
          ),
          fetchAllPages(API_ENDPOINTS.realisasiAdminBidang),
          fetchJson(
            `${API_ENDPOINTS.realisasiTargetBulanan}?tahun=${encodeURIComponent(tahunBerjalan)}`
          ),
        ]);

        if (!masihAktif) return;

        const idBidangLogin = Number(
          String(user.bidang_id).replace(/^BID/i, "")
        );

        // Beranda hanya mengambil Target Kinerja tingkat Sub Kegiatan.
        const targetMapped: MasterData[] = targetRaw
          .map(mapTargetKinerja)
          .filter(
            (item) =>
              item.id &&
              Number(item.bidang_id) === idBidangLogin &&
              item.tipe === "subkegiatan"
          );

        const idTargetBeranda = new Set(
          targetMapped.map((item) => item.id)
        );

        // Mengambil ID Periode tahun berjalan.
        const periodeBeranda = (
          periodeRaw as PeriodeBackend[]
        ).filter(
          (item) => String(item.tahun) === tahunBerjalan
        );

        const periodeIdsBeranda = new Set(
          periodeBeranda.map((item) => String(item.id_periode))
        );

        // Realisasi hanya untuk tahun berjalan dan Target Sub Kegiatan bidang login.
        const realisasiTahun = (
          realisasiRaw as RealisasiBackend[]
        ).filter((item) => {
          const tahunRealisasi = String(item?.periode?.tahun || "");
          const idPeriode = String(item?.id_periode || "");

          return (
            (
              tahunRealisasi === tahunBerjalan ||
              periodeIdsBeranda.has(idPeriode)
            ) &&
            idTargetBeranda.has(
              String(item?.id_target_kinerja || "")
            )
          );
        });

        const realisasiMapped = realisasiTahun
          .map(mapRealisasi)
          .filter(
            (item) => item.id && item.target_id && item.bulan
          );

        // Mengambil catatan terbaru berdasarkan waktu pembaruan.
        const realisasiDenganCatatan = [...realisasiTahun]
          .filter(
            (item) =>
              String(item?.permasalahan || "").trim() !== "" ||
              String(item?.upaya_tindak_lanjut || "").trim() !== ""
          )
          .sort((a, b) => {
            const waktuA = new Date(
              a.updated_at || a.created_at || ""
            ).getTime();

            const waktuB = new Date(
              b.updated_at || b.created_at || ""
            ).getTime();

            return waktuB - waktuA;
          });

        const catatanMapped: CatatanBulananMap = {};

        realisasiDenganCatatan.forEach((item) => {
          const nomorBulan = Number(item?.periode?.bulan || 0);
          const namaBulan = BULAN_LIST[nomorBulan - 1];

          if (!namaBulan || catatanMapped[namaBulan]) return;

          catatanMapped[namaBulan] = {
            permasalahan: String(item?.permasalahan || ""),
            upaya: String(item?.upaya_tindak_lanjut || ""),
          };
        });

        setTargetBeranda(targetMapped);
        setRiwayatBeranda(realisasiMapped);
        setCatatanBeranda(catatanMapped);

        setPersenBeranda(
          ambilPersenTotalBidang(
            persenFisikRaw,
            user.bidang_id
          )
        );

        console.log("TAHUN BERANDA:", tahunBerjalan);
        console.log("TARGET SUB KEGIATAN BERANDA:", targetMapped.length);
        console.log("REALISASI BERANDA:", realisasiMapped.length);
      } catch (error) {
        console.error("Gagal mengambil data Beranda:", error);

        if (masihAktif) {
          showToast(
            "error",
            error instanceof Error
              ? error.message
              : "Gagal mengambil data Beranda."
          );
        }
      }
    };

    muatDataBeranda();

    return () => {
      masihAktif = false;
    };
  }, [tahunBerjalan, activeTab, showToast]);

  // Periode hanya terbuka jika status periode di Backend Terbuka.
  const getPeriodeByBulan = (namaBulan: string) => {
    const indexBulan = BULAN_LIST.findIndex(
      (bulan) => bulan.toLowerCase() === namaBulan.toLowerCase()
    );

    return periodeBackend.find(
      (periode) => Number(periode.bulan) === indexBulan + 1
    );
  };

  const isBulanLocked = (namaBulan: string) => {
    if (!selectedTahun) return true;

    const periode = getPeriodeByBulan(namaBulan);

    return !periode || periode.status !== "Terbuka";
  };

  const handleBukaModal = (
    target: MasterData,
    bulan: string
  ) => {
    if (target.isLocked) {
      showToast(
        "warning",
        "Target Kinerja ini sedang terkunci dan tidak dapat diubah."
      );
      return;
    }

    if (isBulanLocked(bulan)) {
      showToast(
        "warning",
        "Periode bulan ini belum terbuka atau sudah dikunci."
      );
      return;
    }

    setSelectedTarget(target);
    setBulanAktif(bulan);

    const existingData = riwayat.find(
      (item) =>
        item.target_id === target.id &&
        item.bulan.toLowerCase() === bulan.toLowerCase()
    );

    setVolume(existingData?.volume || "");
    setIsModalOpen(true);
  };

  // Simpan Realisasi: POST jika belum ada, PUT jika sudah ada.
  const handleSimpan = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!volume.trim()) {
      showToast("error", "Volume realisasi wajib diisi!");
      return;
    }

    if (!selectedTarget) return;

    const periode = getPeriodeByBulan(bulanAktif);

    if (!periode || periode.status !== "Terbuka") {
      showToast("warning", "Periode ini tidak dapat diubah.");
      return;
    }

    const existingData = riwayat.find(
      (item) =>
        item.target_id === selectedTarget.id &&
        item.bulan.toLowerCase() === bulanAktif.toLowerCase()
    );

    try {
      const payload = {
        id_target_kinerja: selectedTarget.id,
        id_periode: periode.id_periode,
        realisasi_volume: volume.trim(),
      };

      if (existingData) {
        await fetchJson(
          `${API_ENDPOINTS.realisasiAdminBidang}/${encodeURIComponent(existingData.id)}`,
          {
            method: "PUT",
            body: JSON.stringify(payload),
          }
        );
      } else {
        await fetchJson(API_ENDPOINTS.realisasiAdminBidang, {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      // Ambil ulang Realisasi dan % Fisik dari Backend.
      const [
        realisasiRaw,
        persenFisikRaw,
      ] = await Promise.all([
        fetchAllPages(API_ENDPOINTS.realisasiAdminBidang),
        fetchJson(
          `${API_ENDPOINTS.realisasiTargetBulanan}?tahun=${encodeURIComponent(selectedTahun)}`
        ),
      ]);

      const periodeIds = new Set(
        periodeBackend.map((item) => String(item.id_periode))
      );

      const realisasiTahun = (
        realisasiRaw as RealisasiBackend[]
      ).filter((item) => {
        return (
          String(item?.periode?.tahun || "") === selectedTahun ||
          periodeIds.has(String(item?.id_periode || ""))
        );
      });

      setRiwayat(
        realisasiTahun
          .map(mapRealisasi)
          .filter((item) => item.id && item.target_id && item.bulan)
      );

      // Perbarui % Fisik sesuai bidang akun yang login.
      setPersenTotalBidang(
        ambilPersenTotalBidang(
          persenFisikRaw,
          currentUser?.bidang_id ?? ""
        )
      );

      const catatanMapped: CatatanBulananMap = {};

      realisasiTahun.forEach((item) => {
        const nomorBulan = Number(item?.periode?.bulan || 0);
        const namaBulan = BULAN_LIST[nomorBulan - 1];

        if (!namaBulan) return;

        const permasalahan = String(item?.permasalahan || "");
        const upaya = String(item?.upaya_tindak_lanjut || "");

        if (
          !catatanMapped[namaBulan] &&
          (permasalahan || upaya)
        ) {
          catatanMapped[namaBulan] = {
            permasalahan,
            upaya,
          };
        }
      });

      setCatatanBulanan(catatanMapped);
      setIsModalOpen(false);
      setVolume("");

      showToast(
        "success",
        existingData
          ? "Realisasi berhasil diperbarui!"
          : "Realisasi berhasil disimpan!"
      );
    } catch (error) {
      console.error("Gagal menyimpan Realisasi:", error);

      showToast(
        "error",
        error instanceof Error
          ? error.message
          : "Gagal menyimpan Realisasi ke Backend."
      );
    }
  };

  // Catatan disimpan pada salah satu Realisasi di bulan yang dipilih.
  const handleSimpanCatatan = async (
    bulan: string,
    permasalahan: string,
    upaya: string
  ) => {
    const permasalahanBersih = permasalahan.trim();
    const upayaBersih = upaya.trim();

    const periode = getPeriodeByBulan(bulan);

    if (!periode || periode.status !== "Terbuka") {
      showToast(
        "warning",
        "Periode bulan ini belum terbuka atau sudah dikunci."
      );
      return;
    }

    const realisasiBulan = riwayat.filter(
      (item) =>
        item.bulan.toLowerCase() === bulan.toLowerCase()
    );

    if (realisasiBulan.length === 0) {
      showToast(
        "warning",
        "Catatan belum dapat disimpan karena belum ada Realisasi pada bulan ini."
      );
      return;
    }

    // Gunakan satu baris Realisasi sebagai tempat penyimpanan catatan bulan.
    const realisasiUntukCatatan = realisasiBulan[0];

    try {
      await fetchJson(
        `${API_ENDPOINTS.realisasiAdminBidang}/${encodeURIComponent(realisasiUntukCatatan.id)}`,
        {
          method: "PUT",
          body: JSON.stringify({
            realisasi_volume: realisasiUntukCatatan.volume,
            permasalahan: permasalahanBersih || null,
            upaya_tindak_lanjut: upayaBersih || null,
          }),
        }
      );

      const updated = { ...catatanBulanan };

      if (!permasalahanBersih && !upayaBersih) {
        delete updated[bulan];
      } else {
        updated[bulan] = {
          permasalahan: permasalahanBersih,
          upaya: upayaBersih,
        };
      }

      setCatatanBulanan(updated);

      showToast(
        "success",
        `Catatan bulan ${bulan} berhasil disimpan!`
      );
    } catch (error) {
      console.error("Gagal menyimpan catatan evaluasi:", error);

      showToast(
        "error",
        error instanceof Error
          ? error.message
          : "Gagal menyimpan catatan ke Backend."
      );
    }
  };

  // Simpan perubahan profil Admin Bidang melalui Backend.
  const handleSaveProfile = async (updates: {
    nama: string;
    nip: string;
    email: string;
  }): Promise<void> => {
    if (!currentUser) {
      throw new Error("Sesi pengguna tidak ditemukan.");
    }

    try {
      const result = await fetchJson(API_ENDPOINTS.updateProfile, {
        method: "PUT",
        body: JSON.stringify({
          name: updates.nama.trim(),
          nip: updates.nip.trim(),
          email: updates.email.trim().toLowerCase(),
        }),
      });

      const dataProfil = result.data;

      const updatedUser = saveUserProfile(currentUser, {
        nama: dataProfil?.name ?? updates.nama,
        nip: dataProfil?.nip ?? updates.nip,
        email: dataProfil?.email ?? updates.email,
      });

      setCurrentUserState(updatedUser);

      showToast(
        "success",
        result.message || "Profil berhasil diperbarui!"
      );
    } catch (error) {
      console.error("Gagal memperbarui profil Admin Bidang:", error);

      showToast(
        "error",
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat memperbarui profil."
      );

      throw error;
    }
  };

  const handleChangePassword = async (
    oldPassword: string,
    newPassword: string
  ): Promise<{ ok: boolean; message: string }> => {
    if (!currentUser) {
      return {
        ok: false,
        message: "Sesi pengguna tidak ditemukan.",
      };
    }

    try {
      const result = await fetchJson(API_ENDPOINTS.gantiPassword, {
        method: "POST",
        body: JSON.stringify({
          password_lama: oldPassword,
          password_baru: newPassword,
          password_baru_confirmation: newPassword,
        }),
      });

    const message = result.message || "Password berhasil diganti.";

    return {
      ok: true,
      message,
    };

    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat mengganti password.";

      showToast("error", message);

      return {
        ok: false,
        message,
      };
    }
  };

  // Proses logout setelah konfirmasi.
  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);

    const token = getToken();

    try {
      if (token) {
        await fetch(API_ENDPOINTS.logout, {
          method: "POST",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        });
      }
    } catch (error) {
      console.error("Gagal menghubungi server saat logout:", error);
    } finally {
      clearCurrentUser();
      localStorage.removeItem("lkk_token");
      localStorage.removeItem("lkk_user");

      setIsLogoutModalOpen(false);
      router.replace("/");
    }
  };

  // Total Target Volume dan Realisasi Volume tetap dihitung seperti sebelumnya.
  let totalTargetKeseluruhan = 0;
  let totalRealisasiKeseluruhan = 0;

  daftarTarget.forEach((target) => {
    totalTargetKeseluruhan += Number(target.targetVolume || 0);

    BULAN_LIST.forEach((bulan) => {
      const realisasi = riwayat.find(
        (item) =>
          item.target_id === target.id &&
          item.bulan.toLowerCase() === bulan.toLowerCase()
      );

      if (realisasi) {
        totalRealisasiKeseluruhan += Number(realisasi.volume || 0);
      }
    });
  });

    // Perhitungan kartu Beranda hanya menggunakan Target Sub Kegiatan.
  const totalTargetBeranda = targetBeranda.reduce(
    (total, target) =>
      total + Number(target.targetVolume || 0),
    0
  );

  const totalRealisasiBeranda = riwayatBeranda.reduce(
    (total, realisasi) =>
      total + Number(realisasi.volume || 0),
    0
  );

  return (
    <div className="min-h-screen bg-white font-sans pb-10">
      <ToastBanner toasts={toasts} onDismiss={dismissToast} />

      <AdminHeader
        user={currentUser}
        onOpenProfile={() => setActiveTab("profil")}
        onRequestLogout={() => setIsLogoutModalOpen(true)}
      />

      <AdminNavTabs
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <main className="max-w-[1400px] mx-auto p-4 sm:p-6 mt-2 sm:mt-4">
        {/* Periode Laporan Input Realisasi */}
        {activeTab === "input" && (
          <div className="mb-6 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 bg-gray-50 p-4 border border-gray-200 rounded-lg">
            <div>
              <h2 className="text-lg font-bold text-gray-800">
                Periode Laporan
              </h2>
              <p className="text-xs text-gray-500">
                Pilih tahun untuk melihat/menginput data.
              </p>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3">
              <label className="text-sm font-bold text-gray-700">
                Tahun:
              </label>

              <select
                value={selectedTahun}
                onChange={(e) => setSelectedTahun(e.target.value)}
                className="border border-gray-300 rounded-md px-4 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-[#1D4ED8] cursor-pointer bg-white"
                disabled={!selectedTahun}
              >
                {!selectedTahun && (
                  <option value="">Memuat...</option>
                )}

                {tahunTersedia.map((tahun) => (
                  <option key={tahun} value={tahun}>
                    {tahun}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {isLoadingData && (
          <p className="text-sm text-gray-500 mb-4">
            Memuat data dari server...
          </p>
        )}

        {activeTab === "beranda" && (
          <AdminBerandaTab
            totalTargetKeseluruhan={totalTargetBeranda}
            totalRealisasiKeseluruhan={totalRealisasiBeranda}
            persenTotalBidang={persenBeranda}
            daftarTarget={targetBeranda}
            riwayat={riwayatBeranda}
            catatanBulanan={catatanBeranda}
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
            tahunDipilih={selectedTahun}
          />
        )}

        {activeTab === "profil" && currentUser && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 max-w-4xl mx-auto">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#1D4ED8]">
                  Profil Saya
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Kelola informasi akun Admin Bidang Anda.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab("beranda")}
                className="self-start sm:self-auto px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 text-sm font-medium transition cursor-pointer"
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
        onChangeVolume={setVolume}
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