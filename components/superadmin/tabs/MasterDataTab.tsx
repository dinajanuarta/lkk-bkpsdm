"use client";

import { useEffect, useState } from "react";
import { MasterData, RealisasiItem, Urusan } from "@/types/lkk";
import { DAFTAR_BIDANG } from "@/lib/constants";
import { hitungKinerja } from "@/lib/kinerja";
import { API_BASE_URL, API_ENDPOINTS } from "@/lib/api";
import MasterDataModal from "@/components/superadmin/modals/MasterDataModal";
import KelolaMasterDataModal from "@/components/superadmin/modals/KelolaMasterDataModal";
import ConfirmModal from "@/components/common/ConfirmModal";
import type {
  TambahPayload,
  EditPayload,
} from "@/components/superadmin/modals/MasterDataModal";

interface MasterDataPreviewRow {
  tingkat: "urusan" | "program" | "kegiatan" | "sub_kegiatan" | "total";
  id: string | null;
  kode: string;
  nama: string;
  indikator: string | null;
  target_anggaran: number;
  target_volume: number | string;
  realisasi_anggaran: number;
  realisasi_volume: number | string;
  satuan: string;
  capaian_anggaran: number;
  capaian_outcome: number;
  rata_rata_capaian: number;
}

interface MasterDataPreviewResponse {
  tahun: number;
  bulan: number;
  nama_bulan: string;
  bidang: unknown;
  kode_bidang_urusan: string;
  kode_unit_organisasi: string;
  unit_organisasi: string;
  jumlah_program: number;
  jumlah_kegiatan: number;
  jumlah_sub_kegiatan: number;
  baris: MasterDataPreviewRow[];
  permasalahan: string;
  upaya_tindak_lanjut: string;
}

// TIPE DATA TARGET KINERJA DAN SATUAN
type TargetTingkat = "program" | "kegiatan" | "sub_kegiatan";

interface TargetKinerjaData {
  id_target_kinerja: string;
  tahun?: number;
  target_volume: number | string;
  target_anggaran: number | string;
  realisasi_anggaran?: number | string;
  id_satuan: string;
  bidang_id: number;
  status: string;
  indikator?: {
    program?: { id_program: string } | null;
    kegiatan?: { id_kegiatan: string } | null;
    subKegiatan?: { id_sub_kegiatan: string } | null;
    sub_kegiatan?: { id_sub_kegiatan: string } | null;
  };
  satuan?: {
    id_satuan: string;
    nama_satuan: string;
  };
  bidang?: {
    id: number;
    nama_bidang: string;
  };
}

interface SatuanData {
  id_satuan: string;
  nama_satuan: string;
}

interface MasterDataTabProps {
  dataList: MasterData[];
  urusans: Urusan[];
  bidangList: { id: number; nama_bidang: string }[];
  riwayatRealisasi: RealisasiItem[];

  filterBulan: string;
  filterBidang: string;
  selectedTahun: string;

  onTambah: (payload: TambahPayload) => Promise<void>;
  onEdit: (id: string, payload: EditPayload) => void;
  onHapusPermanen: (
    id: string,
    tipe: MasterData["tipe"]
  ) => Promise<boolean>;
  onNotify?: (
    type: "success" | "error" | "warning" | "info",
    message: string
  ) => void;

    onSimpanEditUrusan: (
    id: string,
    payload: {
      kode_urusan: string;
      nama_urusan: string;
    }
  ) => Promise<void> | void;

  onHapusUrusan: (id: string) => Promise<boolean>;
}

const KUNCI_TABEL = "master_tabel_terpilih";

type BarisTabel =
  | { jenis: "urusan"; urusan: Urusan }
  | { jenis: "item"; item: MasterData };

interface Opsi {
  value: string;
  judul: string;
  keterangan?: string;
}

interface DropdownHierarkiProps {
  label: string;
  placeholder: string;
  opsi: Opsi[];
  value: string;
  onChange: (value: string) => void;
  terbuka: boolean;
  onToggle: () => void;
  disabled?: boolean;
  labelSemua?: string;
}

/**
 * Mengambil ID urusan dari data program.
 */
const cariUrusanIdData = (item: MasterData): string => {
  return (item as MasterData & { urusan_id?: string }).urusan_id ?? "";
};

/**
 * Mencocokkan program berdasarkan ID urusan dari backend.
 */
const cocokUrusanData = (item: MasterData, urusanId: string): boolean => {
  if (!urusanId) return true;
  return cariUrusanIdData(item) === urusanId;
};

function IkonChevron({ naik }: { naik?: boolean }) {
  return (
    <svg
      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
        naik ? "rotate-180" : ""
      }`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.5 8.25l-7.5 7.5-7.5-7.5"
      />
    </svg>
  );
}

function DropdownHierarki({
  label,
  placeholder,
  opsi,
  value,
  onChange,
  terbuka,
  onToggle,
  disabled,
  labelSemua,
}: DropdownHierarkiProps) {
  const terpilih = opsi.find((o) => o.value === value);
  const teksTerpilih = terpilih
    ? terpilih.judul
    : value === "" && labelSemua
      ? labelSemua
      : "";

  if (!terbuka) {
    return (
      <button
        type="button"
        onClick={onToggle}
        disabled={disabled}
        className="w-full flex items-center justify-between gap-3 text-left border border-slate-200 rounded-lg px-4 py-2.5 bg-white hover:border-slate-300 disabled:bg-slate-50 disabled:cursor-not-allowed transition cursor-pointer"
      >
        <span className="min-w-0">
          <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
            {label}
          </span>
          <span
            className={`block text-sm font-semibold truncate ${
              teksTerpilih ? "text-slate-800" : "text-slate-400"
            }`}
          >
            {teksTerpilih || placeholder}
          </span>
        </span>
        <IkonChevron />
      </button>
    );
  }

  const barisOpsi = (o: Opsi) => {
    const aktif = o.value === value;

    return (
      <li key={o.value || "__semua__"}>
        <button
          type="button"
          onClick={() => onChange(o.value)}
          className={`w-full flex items-start gap-2 px-3 py-2.5 rounded-md text-left text-xs transition cursor-pointer ${
            aktif
              ? "bg-blue-50 text-[#1D4ED8] font-semibold"
              : "text-slate-700 hover:bg-slate-50"
          }`}
        >
          <span className="w-4 shrink-0">{aktif ? "✓" : ""}</span>
          <span className="min-w-0">
            <span className="block">{o.judul}</span>
            {o.keterangan && (
              <span
                className={`block mt-0.5 font-normal ${
                  aktif ? "text-blue-500" : "text-slate-400"
                }`}
              >
                {o.keterangan}
              </span>
            )}
          </span>
        </button>
      </li>
    );
  };

  return (
    <div className="border border-slate-300 rounded-lg bg-white overflow-hidden shadow-sm">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between px-4 py-3 text-left cursor-pointer"
      >
        <span className="text-sm font-semibold text-slate-800">
          Pilih {label}
        </span>
        <IkonChevron naik />
      </button>

      <ul className="border-t border-slate-100 max-h-72 overflow-y-auto p-1.5 space-y-0.5">
        {labelSemua && barisOpsi({ value: "", judul: labelSemua })}
        {opsi.map(barisOpsi)}

        {opsi.length === 0 && (
          <li className="px-3 py-3 text-xs text-slate-400">
            Belum ada data. Gunakan tombol Tambah untuk menambahkannya.
          </li>
        )}
      </ul>
    </div>
  );
}

export default function MasterDataTab({
  dataList,
  urusans,
  bidangList,
  riwayatRealisasi,
  filterBulan,
  filterBidang,
  selectedTahun,
  onTambah,
  onEdit,
  onHapusPermanen,
  onSimpanEditUrusan,
  onHapusUrusan,
  onNotify,
}: MasterDataTabProps) {
  const currentData = dataList;

  // STATE UNTUK REFRESH PREVIEW
  const [previewRefreshKey, setPreviewRefreshKey] = useState(0);


// REFRESH PREVIEW SETELAH TAMBAH MASTER DATA
const handleTambahDanRefresh = async (
  payload: TambahPayload
): Promise<void> => {
  await onTambah(payload);
  setPreviewRefreshKey((prev) => prev + 1);
};

  // PREVIEW MASTER DATA DARI BACKEND
  const [masterDataPreview, setMasterDataPreview] =
    useState<MasterDataPreviewResponse | null>(null);

  const [selectedBidangId, setSelectedBidangId] = useState("");

  const [isLoadingPreview, setIsLoadingPreview] = useState(true);
  const [hasLoadedPreview, setHasLoadedPreview] = useState(false);

  // STATE TARGET KINERJA DAN SATUAN
  const [targetKinerjaList, setTargetKinerjaList] = useState<
    TargetKinerjaData[]
  >([]);
  const [satuanList, setSatuanList] = useState<SatuanData[]>([]);
  const [targetModalItem, setTargetModalItem] = useState<MasterData | null>(
    null
  );
  const [targetModalTingkat, setTargetModalTingkat] =
    useState<TargetTingkat>("sub_kegiatan");
  const [targetVolumeInput, setTargetVolumeInput] = useState("");
  const [targetAnggaranInput, setTargetAnggaranInput] = useState("");
  const [targetSatuanInput, setTargetSatuanInput] = useState("");
  const [targetBidangInput, setTargetBidangInput] = useState("");
  const [isSavingTarget, setIsSavingTarget] = useState(false);
  
  // AMBIL DATA TARGET KINERJA DAN SATUAN DARI BACKEND
  useEffect(() => {
    let isMounted = true;

    const ambilDataTarget = async () => {
      try {
        const token = localStorage.getItem("lkk_token");

        if (!token) {
          throw new Error("Token login tidak ditemukan. Silakan login kembali.");
        }

        const headers = {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        };

        const [responseSatuan, responseTarget] = await Promise.all([
          fetch(`${API_BASE_URL}/satuan`, { headers }),
          fetch(`${API_BASE_URL}/super-admin/target-kinerja?per_page=100`, {
            headers,
          }),
        ]);

        const resultSatuan = await responseSatuan.json();
        const resultTarget = await responseTarget.json();

        if (!responseSatuan.ok) {
          throw new Error(
            resultSatuan.message || "Gagal mengambil data satuan."
          );
        }

        if (!responseTarget.ok) {
          throw new Error(
            resultTarget.message || "Gagal mengambil data Target Kinerja."
          );
        }

        // Endpoint Target Kinerja menggunakan pagination Backend (15 data/halaman).
        // Ambil seluruh halaman agar pencarian target lama tidak keliru dianggap kosong.
        const semuaTarget: TargetKinerjaData[] = Array.isArray(resultTarget.data)
          ? [...resultTarget.data]
          : Array.isArray(resultTarget.data?.data)
            ? [...resultTarget.data.data]
            : [];

        const halamanTerakhir = Number(
          resultTarget.last_page ?? resultTarget.data?.last_page ?? 1
        );

        for (let halaman = 2; halaman <= halamanTerakhir; halaman += 1) {
          const responseHalaman = await fetch(
            `${API_BASE_URL}/super-admin/target-kinerja?page=${halaman}` ,
            { headers }
          );
          const resultHalaman = await responseHalaman.json();

          if (!responseHalaman.ok) {
            throw new Error(
              resultHalaman.message ||
                `Gagal mengambil halaman ${halaman} Target Kinerja.`
            );
          }

          const dataHalaman = Array.isArray(resultHalaman.data)
            ? resultHalaman.data
            : Array.isArray(resultHalaman.data?.data)
              ? resultHalaman.data.data
              : [];

          semuaTarget.push(...dataHalaman);
        }

        if (!isMounted) return;

        setSatuanList(
          Array.isArray(resultSatuan.data) ? resultSatuan.data : []
        );
        setTargetKinerjaList(semuaTarget);
      } catch (error) {
        console.error("Gagal mengambil data Target Kinerja dan Satuan:", error);

        if (isMounted) {
          onNotify?.(
            "error",
            error instanceof Error
              ? error.message
              : "Terjadi kesalahan saat mengambil data Target Kinerja dan Satuan."
          );
        }
      }
    };

    ambilDataTarget();

    return () => {
      isMounted = false;
    };
  }, [onNotify, previewRefreshKey]);

  // AMBIL PREVIEW MASTER DATA BERDASARKAN BIDANG TERPILIH
  useEffect(() => {
    let isMounted = true;

      const ambilPreviewMasterData = async () => {

        try {
          const token = localStorage.getItem("lkk_token");

          if (!token) {
            throw new Error(
              "Token login tidak ditemukan. Silakan login kembali."
            );
          }

          const params = new URLSearchParams();

          if (/^\d{4}$/.test(selectedTahun)) {
            params.set("tahun", selectedTahun);
          }

          if (/^\d{1,2}$/.test(filterBulan)) {
            params.set("bulan", filterBulan);
          }

          const response = await fetch(
            `${API_ENDPOINTS.masterDataPreview}?${params.toString()}`,
            {
              headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
              },
            }
          );

          const result = await response.json();
          console.log("URL PREVIEW:", API_ENDPOINTS.masterDataPreview);
          console.log("STATUS PREVIEW:", response.status);
          console.log("RESPONSE PREVIEW:", result);

          if (!response.ok) {
            throw new Error(
              result.message ||
                "Gagal mengambil Preview Master Data dari Backend."
            );
          }

          if (!result.data || !Array.isArray(result.data.baris)) {
            throw new Error(
              "Format Preview Master Data dari Backend tidak sesuai."
            );
          }

          if (!isMounted) return;

          setMasterDataPreview(result.data);
          setHasLoadedPreview(true);
        } catch (error) {
          console.error("Gagal mengambil Preview Master Data:", error);

          if (isMounted) {
            setMasterDataPreview(null);
            setHasLoadedPreview(false);

            onNotify?.(
              "error",
              error instanceof Error
                ? error.message
                : "Terjadi kesalahan saat mengambil Preview Master Data."
            );
          }
        } finally {
          if (isMounted) {
            setIsLoadingPreview(false);
          }
        }
      };

      ambilPreviewMasterData();

      return () => {
        isMounted = false;
      };
    }, [
      onNotify,
      previewRefreshKey,
      selectedTahun,
      filterBulan,
      selectedBidangId,
    ]);

  // MENCARI TARGET BERDASARKAN TINGKAT DAN ID MASTER DATA
  const cariTarget = (tingkat: TargetTingkat, idData: string) => {
    return targetKinerjaList.find((target) => {
      if (
        target.tahun !== undefined &&
        String(target.tahun) !== String(selectedTahun)
      ) {
        return false;
      }

      const indikator = target.indikator;

      if (tingkat === "program") {
        return indikator?.program?.id_program === idData;
      }

      if (tingkat === "kegiatan") {
        return indikator?.kegiatan?.id_kegiatan === idData;
      }

      const subKegiatan =
        indikator?.sub_kegiatan ?? indikator?.subKegiatan;
      return subKegiatan?.id_sub_kegiatan === idData;
    });
  };

  const cariTargetSubKegiatan = (idSubKegiatan: string) =>
    cariTarget("sub_kegiatan", idSubKegiatan);


  const barisPreviewTampil: MasterDataPreviewRow[] =
    masterDataPreview?.baris ?? [];

  // MEMBUAT NOMOR BERTINGKAT UNTUK NAMA MASTER DATA
  const nomorNamaById = new Map<string, string>();

  let nomorProgram = 0;
  let nomorKegiatan = 0;
  let nomorSubKegiatan = 0;

  barisPreviewTampil.forEach((row) => {
    if (!row.id) return;

    if (row.tingkat === "program") {
      nomorProgram += 1;
      nomorKegiatan = 0;
      nomorSubKegiatan = 0;

      nomorNamaById.set(row.id, `${nomorProgram}.`);
    } else if (row.tingkat === "kegiatan") {
      nomorKegiatan += 1;
      nomorSubKegiatan = 0;

      nomorNamaById.set(
        row.id,
        `${nomorProgram}.${nomorKegiatan}.`
      );
    } else if (row.tingkat === "sub_kegiatan") {
      nomorSubKegiatan += 1;

      nomorNamaById.set(
        row.id,
        `${nomorProgram}.${nomorKegiatan}.${nomorSubKegiatan}.`
      );
    }
  });

  const [targetRealisasiInput, setTargetRealisasiInput] = useState("");

  const headerApi = () => {
    const token = localStorage.getItem("lkk_token");
    if (!token) throw new Error("Token login tidak ditemukan. Silakan login kembali.");
    return {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    };
  };

  const kirimApi = async (path: string, method = "GET", body?: unknown) => {
    const response = await fetch(API_BASE_URL + path, {
      method,
      headers: headerApi(),
      body: body ? JSON.stringify(body) : undefined,
    });
    const result = await response.json();
    if (!response.ok) {
      const pesan = result.errors
        ? Object.values(result.errors).flat().join(" ")
        : result.message;
      throw new Error(pesan || "Permintaan ke server gagal.");
    }
    return result;
  };

  // Bidang pemilik Sub Kegiatan, untuk mengisi form secara otomatis
  const cariBidangSub = async (idSub: string) => {
    for (const bidang of bidangList) {
      const result = await kirimApi("/super-admin/bidang/" + bidang.id + "/sub-kegiatan");
      if (result.data?.selected_ids?.includes(idSub)) return String(bidang.id);
    }
    return "";
  };

  const bukaFormTarget = async (item: MasterData, tingkat: TargetTingkat) => {
    const target = cariTarget(tingkat, item.id);
    let bidang = target ? String(target.bidang_id) : "";

    if (!bidang && tingkat === "sub_kegiatan") {
      try {
        bidang = await cariBidangSub(item.id);
      } catch (error) {
        console.error("Gagal mencari Bidang:", error);
      }
    }

    setTargetModalItem(item);
    setTargetModalTingkat(tingkat);
    setTargetVolumeInput(target ? String(target.target_volume) : "");
    setTargetAnggaranInput(target ? String(target.target_anggaran) : "");
    setTargetRealisasiInput(String(target?.realisasi_anggaran ?? "0"));
    setTargetSatuanInput(target?.id_satuan ?? "");
    setTargetBidangInput(bidang);
  };

  const handleSimpanTarget = async () => {
    if (!targetModalItem) return;

    const tingkat = targetModalTingkat;
    const isSub = tingkat === "sub_kegiatan";
    const volumeText = targetVolumeInput.trim();
    const anggaranText = targetAnggaranInput.trim();
    const realisasiText = targetRealisasiInput.trim();
    const polaAngka = /^\d{1,16}(\.\d{1,2})?$/;
    const angka = isSub ? [volumeText, anggaranText, realisasiText] : [volumeText];

    if (!targetSatuanInput || !targetBidangInput || !angka.every((v) => polaAngka.test(v))) {
      onNotify?.("warning", "Lengkapi semua isian. Angka tidak boleh negatif, maksimal 2 desimal.");
      return;
    }

    const lama = cariTarget(tingkat, targetModalItem.id);
    const targetBerubah =
      !lama ||
      Number(lama.target_volume) !== Number(volumeText) ||
      lama.id_satuan !== targetSatuanInput ||
      String(lama.bidang_id) !== targetBidangInput ||
      (isSub && Number(lama.target_anggaran) !== Number(anggaranText));
    const realisasiBerubah =
      isSub && Number(realisasiText) !== Number(lama?.realisasi_anggaran ?? 0);

    setIsSavingTarget(true);
    let targetTersimpan = false;

    try {
      let idTarget = lama?.id_target_kinerja;

      if (targetBerubah) {
        const result = await kirimApi(
          "/super-admin/target-kinerja" + (lama ? "/" + idTarget : ""),
          lama ? "PUT" : "POST",
          {
            tingkat,
            id_data: targetModalItem.id,
            bidang_id: Number(targetBidangInput),
            id_satuan: targetSatuanInput,
            target_volume: Number(volumeText),
            ...(isSub ? { target_anggaran: Number(anggaranText) } : {}),
          }
        );
        idTarget = result.data.id_target_kinerja;
        targetTersimpan = true;
      }

      if (realisasiBerubah) {
        await kirimApi("/super-admin/realisasi-anggaran/" + idTarget, "PUT", {
          realisasi_anggaran: Number(realisasiText),
        });
      }

      onNotify?.("success", "Data berhasil disimpan.");
      setTargetModalItem(null);
      setPreviewRefreshKey((prev) => prev + 1);
    } catch (error) {
      const pesan = error instanceof Error ? error.message : "Gagal menyimpan.";
      onNotify?.(
        "error",
        targetTersimpan ? "Target tersimpan, tetapi Realisasi Anggaran gagal: " + pesan : pesan
      );
      if (targetTersimpan) setPreviewRefreshKey((prev) => prev + 1);
    } finally {
      setIsSavingTarget(false);
    }
  };

  const bukaFormEdit = (item: MasterData) => {
    bukaFormTarget(item, item.tipe === "subkegiatan" ? "sub_kegiatan" : (item.tipe as TargetTingkat));
  };

  // SIMPAN EDIT SUB KEGIATAN KE TARGET KINERJA DAN REALISASI ANGGARAN
  const handleSimpanEditModal = async (
    id: string,
    payload: EditPayload
  ) => {
    const item = currentData.find((data) => data.id === id);

// SIMPAN TARGET KINERJA PROGRAM DAN KEGIATAN
if (item?.tipe === "program" || item?.tipe === "kegiatan") {
  const tingkat: TargetTingkat =
    item.tipe === "program" ? "program" : "kegiatan";

  const target = cariTarget(tingkat, id);

  if (!target) {
    throw new Error("Target Kinerja tidak ditemukan.");
  }

  const volumeText = payload.targetVolume?.trim() ?? "";
  const polaAngka = /^\d{1,16}(\.\d{1,2})?$/;

  if (!polaAngka.test(volumeText)) {
    throw new Error(
      "Target Volume harus berupa angka maksimal 16 digit dan 2 angka desimal."
    );
  }

  const volume = Number(volumeText);

  if (!Number.isFinite(volume) || volume < 0) {
    throw new Error("Target Volume tidak boleh bernilai negatif.");
  }

  const satuanTerpilih = satuanList.find(
    (satuan) => satuan.id_satuan === payload.satuan
  );

  if (!satuanTerpilih) {
    throw new Error("Satuan yang dipilih tidak ditemukan.");
  }

  const token = localStorage.getItem("lkk_token");

  if (!token) {
    throw new Error("Token login tidak ditemukan. Silakan login kembali.");
  }

  const response = await fetch(
    `${API_BASE_URL}/super-admin/target-kinerja/${target.id_target_kinerja}`,
    {
      method: "PUT",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        tingkat,
        id_data: id,
        bidang_id: target.bidang_id,
        id_satuan: satuanTerpilih.id_satuan,
        target_volume: volume,
      }),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    const pesanValidasi = result.errors
      ? Object.values(result.errors).flat().join(" ")
      : result.message;

    throw new Error(
      pesanValidasi || "Gagal memperbarui Target Kinerja."
    );
  }

      onNotify?.(
        "success",
        `Target Kinerja ${item.tipe} berhasil diperbarui.`
      );

      setModal(null);
      setPreviewRefreshKey((prev) => prev + 1);
      return;
    }

    // LOGIKA NON-TARGET KINERJA LAMA
    if (item?.tipe !== "subkegiatan") {
      await onEdit(id, payload);
      return;
    }

    const target = cariTargetSubKegiatan(id);

    if (!target) {
      throw new Error("Target Kinerja Sub Kegiatan tidak ditemukan.");
    }

    const polaAngka = /^\d{1,16}(\.\d{1,2})?$/;
    const volumeText = payload.targetVolume?.trim() ?? "";
    const anggaranText = payload.targetAnggaran?.trim() ?? "";
    const realisasiText = payload.realisasiAnggaran?.trim() ?? "";

    if (
      !polaAngka.test(volumeText) ||
      !polaAngka.test(anggaranText) ||
      !polaAngka.test(realisasiText)
    ) {
      throw new Error(
        "Target Volume, Target Anggaran, dan Realisasi Anggaran wajib berupa angka maksimal 16 digit dan 2 angka desimal."
      );
    }

      const satuanTerpilih = satuanList.find(
        (satuan) => satuan.id_satuan === payload.satuan
      );

    if (!satuanTerpilih) {
      throw new Error("Satuan yang dipilih tidak ditemukan.");
    }

    const volume = Number(volumeText);
    const anggaran = Number(anggaranText);
    const realisasi = Number(realisasiText);

    if (
      !Number.isFinite(volume) ||
      !Number.isFinite(anggaran) ||
      !Number.isFinite(realisasi) ||
      volume < 0 ||
      anggaran < 0 ||
      realisasi < 0
    ) {
      throw new Error("Nilai target dan realisasi tidak boleh negatif.");
    }

    const token = localStorage.getItem("lkk_token");

    if (!token) {
      throw new Error("Token login tidak ditemukan. Silakan login kembali.");
    }

    const headers = {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };

    const responseTarget = await fetch(
      `${API_BASE_URL}/super-admin/target-kinerja/${target.id_target_kinerja}`,
      {
        method: "PUT",
        headers,
        body: JSON.stringify({
          tingkat: "sub_kegiatan",
          id_data: id,
          bidang_id: target.bidang_id,
          id_satuan: satuanTerpilih.id_satuan,
          target_volume: volume,
          target_anggaran: anggaran,
        }),
      }
    );

    const resultTarget = await responseTarget.json();

    if (!responseTarget.ok) {
      const pesanValidasi = resultTarget.errors
        ? Object.values(resultTarget.errors).flat().join(" ")
        : resultTarget.message;
      throw new Error(pesanValidasi || "Gagal memperbarui Target Kinerja.");
    }

    const responseRealisasi = await fetch(
      `${API_BASE_URL}/super-admin/realisasi-anggaran/${target.id_target_kinerja}`,
      {
        method: "PUT",
        headers,
        body: JSON.stringify({ realisasi_anggaran: realisasi }),
      }
    );

    const resultRealisasi = await responseRealisasi.json();

    if (!responseRealisasi.ok) {
      const pesanValidasi = resultRealisasi.errors
        ? Object.values(resultRealisasi.errors).flat().join(" ")
        : resultRealisasi.message;
      throw new Error(
        pesanValidasi ||
          "Target Kinerja berhasil diperbarui, tetapi Realisasi Anggaran gagal diperbarui."
      );
    }

    onNotify?.("success", "Data Sub Kegiatan berhasil diperbarui.");
    setModal(null);
    setPreviewRefreshKey((prev) => prev + 1);
  };

  // STATE FILTER DAN DROPDOWN
  const [selectedUrusanId, setSelectedUrusanId] = useState("");
  const [selectedProgramId, setSelectedProgramId] = useState("");
  const [selectedKegiatanId, setSelectedKegiatanId] = useState("");
  const [selectedSubkegiatanId, setSelectedSubkegiatanId] = useState("");
  const [selectedIndikatorId, setSelectedIndikatorId] = useState("");
  const [dropdownTerbuka, setDropdownTerbuka] = useState<string | null>(null);

  const [idTersimpan, setIdTersimpan] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];

    try {
      return JSON.parse(localStorage.getItem(KUNCI_TABEL) || "[]");
    } catch {
      return [];
    }
  });

  const [pesanSimpan, setPesanSimpan] = useState("");

  const [modal, setModal] = useState<{
    mode: "tambah" | "edit";
    item?: MasterData;
    key: number;
  } | null>(null);

  const [isKelolaModalOpen, setIsKelolaModalOpen] = useState(false);

  // Popup Konfirmasi Delete
  const [confirmTarget, setConfirmTarget] = useState<{
    item: MasterData;
  } | null>(null);

  // Popup Konfirmasi Hapus Urusan
const [confirmHapusUrusan, setConfirmHapusUrusan] =
  useState<Urusan | null>(null);

const [isDeletingUrusan, setIsDeletingUrusan] = useState(false);

  const [isDeleting, setIsDeleting] = useState(false);

  // DATA HIERARKI UNTUK DROPDOWN
  const programs = currentData.filter(
    (d) => d.tipe === "program" && cocokUrusanData(d, selectedUrusanId)
  );

  const kegiatans = currentData.filter(
    (d) => d.tipe === "kegiatan" && d.parent_id === selectedProgramId
  );

  const subkegiatans = currentData.filter(
    (d) => d.tipe === "subkegiatan" && d.parent_id === selectedKegiatanId
  );

  const selectedSubItem = currentData.find(
    (d) => d.id === selectedSubkegiatanId
  );

  const extraIndikators = currentData.filter(
    (d) =>
      d.tipe === "indikator" && d.parent_id === selectedSubkegiatanId
  );

  const indikatorsAktif: MasterData[] = [
    ...(selectedSubItem &&
    selectedSubItem.indikator &&
    selectedSubItem.indikator !== "-"
      ? [selectedSubItem]
      : []),
    ...extraIndikators,
  ];

  const programDari = (d: MasterData): MasterData | undefined => {
    if (d.tipe === "program") return d;

    if (d.tipe === "indikator") {
      const sub = currentData.find((x) => x.id === d.parent_id);
      return sub ? programDari(sub) : undefined;
    }

    const induk = currentData.find((x) => x.id === d.parent_id);

    if (!induk) return undefined;

    return induk.tipe === "program"
      ? induk
      : currentData.find((x) => x.id === induk.parent_id);
  };

  // Kandidat indikator yang akan disimpan ke tabel
  const kandidat = currentData.filter((d) => {
    if (selectedUrusanId) {
      const prog = programDari(d);

      if (!prog || !cocokUrusanData(prog, selectedUrusanId)) {
        return false;
      }
    }

    if (selectedIndikatorId) {
      return d.id === selectedIndikatorId;
    }

    if (selectedSubkegiatanId) {
      return (
        d.id === selectedSubkegiatanId ||
        (d.tipe === "indikator" &&
          d.parent_id === selectedSubkegiatanId)
      );
    }

    if (selectedKegiatanId) {
      return (
        d.id === selectedKegiatanId ||
        (d.tipe === "subkegiatan" &&
          d.parent_id === selectedKegiatanId)
      );
    }

    if (selectedProgramId) {
      return programDari(d)?.id === selectedProgramId;
    }

    return true;
  });

  const urutKode = (a: MasterData, b: MasterData) =>
    a.kode.localeCompare(b.kode, undefined, {
      numeric: true,
      sensitivity: "base",
    });

  const kandidatBaru = kandidat.filter(
    (d) => !idTersimpan.includes(d.id)
  );

  const namaBidang = (id: string) =>
    DAFTAR_BIDANG.find((b) => b.id === id)?.nama ?? id;

  const isAdaPilihan =
    selectedBidangId !== "" &&
    selectedUrusanId !== "" &&
    selectedProgramId !== "" &&
    selectedKegiatanId !== "" &&
    selectedSubkegiatanId !== "" &&
    selectedIndikatorId !== "";

  const kinerja = hitungKinerja(currentData, (idSub) =>
    riwayatRealisasi
      .filter((r) => r.target_id === idSub)
      .reduce((sum, r) => sum + Number(r.volume), 0)
  );

  const idTampil = new Set<string>(idTersimpan);

  idTersimpan.forEach((id) => {
    let induk = currentData.find(
      (x) => x.id === currentData.find((d) => d.id === id)?.parent_id
    );

    while (induk) {
      idTampil.add(induk.id);

      const idInduk: string | null = induk.parent_id;

      induk = idInduk
        ? currentData.find((x) => x.id === idInduk)
        : undefined;
    }
  });

  const baris: BarisTabel[] = [];

  const programTampil = currentData
    .filter((d) => d.tipe === "program" && idTampil.has(d.id))
    .sort(urutKode);

  [...urusans.map((u) => u.id), ""].forEach((idUrusan) => {
    const programUrusan = programTampil.filter(
      (p) => cariUrusanIdData(p) === idUrusan
    );

    if (programUrusan.length === 0) return;

    const urusan = urusans.find((u) => u.id === idUrusan);

    if (urusan) {
      baris.push({ jenis: "urusan", urusan });
    }

    programUrusan.forEach((p) => {
      baris.push({ jenis: "item", item: p });

      currentData
        .filter(
          (d) =>
            d.tipe === "kegiatan" &&
            d.parent_id === p.id &&
            idTampil.has(d.id)
        )
        .sort(urutKode)
        .forEach((k) => {
          baris.push({ jenis: "item", item: k });

          currentData
            .filter(
              (d) =>
                d.tipe === "subkegiatan" &&
                d.parent_id === k.id &&
                idTampil.has(d.id)
            )
            .sort(urutKode)
            .forEach((sk) => {
              baris.push({ jenis: "item", item: sk });

              currentData
                .filter(
                  (d) =>
                    d.tipe === "indikator" &&
                    d.parent_id === sk.id &&
                    idTampil.has(d.id)
                )
                .sort(urutKode)
                .forEach((ind) => {
                  baris.push({ jenis: "item", item: ind });
                });
            });
        });
    });
  });

  const jumlahProgram =
    hasLoadedPreview && masterDataPreview
      ? barisPreviewTampil.filter((row) => row.tingkat === "program").length
      : baris.filter(
          (row) => row.jenis === "item" && row.item.tipe === "program"
        ).length;

  const jumlahSubKegiatan =
    hasLoadedPreview && masterDataPreview
      ? barisPreviewTampil.filter(
          (row) => row.tingkat === "sub_kegiatan"
        ).length
      : baris.filter(
          (row) => row.jenis === "item" && row.item.tipe === "subkegiatan"
        ).length;

  // Nomor urut hierarki untuk fallback
  const nomorItem: Record<string, string> = {};

  [...urusans.map((u) => u.id), ""].forEach((idUrusan) => {
    currentData
      .filter(
        (d) =>
          d.tipe === "program" &&
          cariUrusanIdData(d) === idUrusan
      )
      .sort(urutKode)
      .forEach((p, i) => {
        const noP = String(i + 1);
        nomorItem[p.id] = noP;

        currentData
          .filter((d) => d.tipe === "kegiatan" && d.parent_id === p.id)
          .sort(urutKode)
          .forEach((k, j) => {
            const noK = `${noP}.${j + 1}`;
            nomorItem[k.id] = noK;

            currentData
              .filter(
                (d) =>
                  d.tipe === "subkegiatan" &&
                  d.parent_id === k.id
              )
              .sort(urutKode)
              .forEach((sk, m) => {
                const noSk = `${noK}.${m + 1}`;
                nomorItem[sk.id] = noSk;

                currentData
                  .filter(
                    (d) =>
                      d.tipe === "indikator" &&
                      d.parent_id === sk.id
                  )
                  .sort(urutKode)
                  .forEach((ind, n) => {
                    nomorItem[ind.id] = `${noSk}.${n + 1}`;
                  });
              });
          });
      });
  });

  // FUNGSI TABEL DAN AKSI
  const simpanDaftar = (ids: string[]) => {
    setIdTersimpan(ids);
    localStorage.setItem(KUNCI_TABEL, JSON.stringify(ids));
  };

  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);

  const simpanKeTabel = async () => {
    if (!isAdaPilihan || sedangMenyimpan) return;
    setSedangMenyimpan(true);
    setPesanSimpan("");

    try {
      const path = "/super-admin/bidang/" + selectedBidangId + "/sub-kegiatan";
      const lama = (await kirimApi(path)).data?.selected_ids;

      // Tanpa daftar lama, alokasi sebelumnya bisa terhapus
      if (!Array.isArray(lama)) throw new Error("Daftar alokasi lama tidak terbaca.");

      if (lama.includes(selectedSubkegiatanId)) {
        onNotify?.("error", "Ditolak: Sub Kegiatan ini sudah ada di Bidang tersebut.");
        return;
      }

      await kirimApi(path, "PUT", { id_sub_kegiatan: [...lama, selectedSubkegiatanId] });

      setSelectedBidangId("");
      setSelectedUrusanId("");
      setSelectedProgramId("");
      setSelectedKegiatanId("");
      setSelectedSubkegiatanId("");
      setSelectedIndikatorId("");
      setPesanSimpan("✓ Data berhasil masuk ke Preview.");
      onNotify?.("success", "Alokasi berhasil disimpan.");
      setPreviewRefreshKey((prev) => prev + 1);
    } catch (error) {
      onNotify?.("error", error instanceof Error ? error.message : "Gagal menyimpan alokasi.");
    } finally {
      setSedangMenyimpan(false);
    }
  };

  const [barisDikeluarkan, setBarisDikeluarkan] = useState<MasterDataPreviewRow | null>(null);
  const [sedangMengeluarkan, setSedangMengeluarkan] = useState(false);

  const keluarkanDariPreview = async () => {
    if (!barisDikeluarkan) return;

    // Kumpulkan baris yang diklik beserta turunannya
    const level = { urusan: 0, program: 1, kegiatan: 2, sub_kegiatan: 3, total: 0 };
    const awal = barisPreviewTampil.findIndex(
      (r) => r.id === barisDikeluarkan.id && r.tingkat === barisDikeluarkan.tingkat
    );
    if (awal < 0) return;

    const kena = [barisPreviewTampil[awal]];
    for (const r of barisPreviewTampil.slice(awal + 1)) {
      if (level[r.tingkat] <= level[barisDikeluarkan.tingkat]) break;
      kena.push(r);
    }

        const targetTerkait = targetKinerjaList.filter((t) =>
      kena.some((r) => {
        const i = t.indikator;
        const id =
          r.tingkat === "program"
            ? i?.program?.id_program
            : r.tingkat === "kegiatan"
              ? i?.kegiatan?.id_kegiatan
              : (i?.sub_kegiatan ?? i?.subKegiatan)?.id_sub_kegiatan;
        return id === r.id;
      })
    );

    const adaNilai =
      kena.some(
        (r) =>
          Number(r.target_volume) || Number(r.target_anggaran) ||
          Number(r.realisasi_volume) || Number(r.realisasi_anggaran)
      ) ||
      targetTerkait.some(
        (t) =>
          Number(t.target_volume) || Number(t.target_anggaran) ||
          Number(t.realisasi_anggaran ?? 0)
      );

    if (adaNilai) {
      onNotify?.("error", "Ditolak: target atau realisasi sudah terisi.");
      return;
    }

    const idSub = kena.filter((r) => r.tingkat === "sub_kegiatan").map((r) => r.id);
    setSedangMengeluarkan(true);

    try {
      const perubahan: { path: string; sisa: string[] }[] = [];

      for (const bidang of bidangList) {
        const path = "/super-admin/bidang/" + bidang.id + "/sub-kegiatan";
        const lama = (await kirimApi(path)).data?.selected_ids;
        if (!Array.isArray(lama)) throw new Error("Daftar alokasi tidak terbaca.");

        const sisa = lama.filter((id: string) => !idSub.includes(id));
        if (sisa.length !== lama.length) perubahan.push({ path, sisa });
      }

      perubahan.sort((a, b) => a.sisa.length - b.sisa.length);

            for (const t of targetTerkait) {
        await kirimApi("/super-admin/target-kinerja/" + t.id_target_kinerja, "DELETE");
      }

      for (const p of perubahan) {
        await kirimApi(p.path, "PUT", { id_sub_kegiatan: p.sisa });
      }

      onNotify?.("success", "Data dikeluarkan dari Preview.");
      setBarisDikeluarkan(null);
    } catch (error) {
      onNotify?.("error", error instanceof Error ? error.message : "Gagal menghapus.");
    } finally {
      setSedangMengeluarkan(false);
      setPreviewRefreshKey((prev) => prev + 1);
    }
  };

  const turunanDari = (id: string): string[] => {
    const anak = currentData
      .filter((d) => d.parent_id === id)
      .map((d) => d.id);

    return anak.flatMap((a) => [a, ...turunanDari(a)]);
  };


  // ---------- Penanganan Hapus Master Data ----------
  const handleRequestDelete = (item: MasterData) => {
    setConfirmTarget({ item });
  };

  const handleRequestDeleteUrusan = (urusan: Urusan) => {
    setConfirmHapusUrusan(urusan);
  };

  const handleConfirmHapusUrusan = async () => {
    if (!confirmHapusUrusan) return;

    setIsDeletingUrusan(true);

    try {
      const berhasil = await onHapusUrusan(confirmHapusUrusan.id);

      // Jika penghapusan gagal, modal tetap terbuka.
      if (!berhasil) return;

      setConfirmHapusUrusan(null);
    } finally {
      setIsDeletingUrusan(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmTarget) return;

    setIsDeleting(true);

    try {
      const { item } = confirmTarget;

      const berhasil = await onHapusPermanen(item.id, item.tipe);

      // Jika Backend menolak penghapusan, popup tetap terbuka.
      if (!berhasil) return;

      // Hapus ID item beserta seluruh turunannya dari daftar tabel.
      const semuaIdDihapus = new Set([
        item.id,
        ...turunanDari(item.id),
      ]);

      simpanDaftar(
        idTersimpan.filter((id) => !semuaIdDihapus.has(id))
      );

      // Bersihkan pilihan dropdown jika item yang dipilih ikut terhapus.
      if (semuaIdDihapus.has(selectedProgramId)) {
        setSelectedProgramId("");
      }

      if (semuaIdDihapus.has(selectedKegiatanId)) {
        setSelectedKegiatanId("");
      }

      if (semuaIdDihapus.has(selectedSubkegiatanId)) {
        setSelectedSubkegiatanId("");
      }

      if (semuaIdDihapus.has(selectedIndikatorId)) {
        setSelectedIndikatorId("");
      }

      setConfirmTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const formatAngka = (val: string | number) => {
    const num = Number(val || 0);
    return new Intl.NumberFormat("id-ID").format(num);
  };

  const desimal = (v: number) =>
    Number(v || 0).toLocaleString("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const formatVolume = (val: string | number) => {
    if (val === null || val === undefined || val === "") return "";

    const num = Number(val);

    if (!Number.isFinite(num)) return String(val);

    return Number.isInteger(num) ? formatAngka(num) : desimal(num);
  };

  const toggle = (kunci: string) =>
    setDropdownTerbuka((prev) =>
      prev === kunci ? null : kunci
    );

  // ---- Opsi untuk tiap dropdown ----
  const opsiBidang: Opsi[] = bidangList.map((b) => ({
    value: String(b.id),
    judul: b.nama_bidang,
  }));

  const opsiUrusan: Opsi[] = urusans.map((u) => ({
    value: u.id,
    judul: `${
      (u as Urusan & { kode?: string }).kode
        ? `${(u as Urusan & { kode?: string }).kode} - `
        : ""
    }${u.nama}`,
  }));

  const opsiProgram: Opsi[] = programs.map((p) => ({
    value: p.id,
    judul: `${p.kode} - ${p.nama}`,
    keterangan: p.indikator,
  }));

  const opsiKegiatan: Opsi[] = kegiatans.map((k) => ({
    value: k.id,
    judul: `${k.kode} - ${k.nama}`,
    keterangan: k.indikator,
  }));

  const opsiSub: Opsi[] = subkegiatans.map((s) => ({
    value: s.id,
    judul: `${s.kode} - ${s.nama}`,
    keterangan: s.indikator,
  }));

  const opsiIndikator: Opsi[] = indikatorsAktif.map((ind) => ({
    value: ind.id,
    judul: `${ind.kode} - ${ind.indikator}`,
    keterangan: `Target: ${ind.targetVolume} ${ind.satuan} · Pagu: Rp ${formatAngka(
      ind.targetAnggaran
    )}`,
  }));

  // ---- Nilai awal popup Tambah ----
  const programAktif = currentData.find(
    (p) => p.id === selectedProgramId
  );

  const urusanDefault =
    selectedUrusanId ||
    (programAktif ? cariUrusanIdData(programAktif) : "");

  const defaults = {
    bidang_id: selectedBidangId,
    urusan_id: urusanDefault,
    programId: urusanDefault ? selectedProgramId : "",
    kegiatanId: urusanDefault ? selectedKegiatanId : "",
    subkegiatanId: selectedSubkegiatanId,
  };

  const renderPreviewRow = (
    row: MasterDataPreviewRow,
    index: number
  ) => {
    const itemLokal = row.id
      ? currentData.find((item) => item.id === row.id)
      : undefined;

    const isUrusan = row.tingkat === "urusan";
    const isTotal = row.tingkat === "total";
    const isProgram = row.tingkat === "program";
    const isKegiatan = row.tingkat === "kegiatan";
    const isSubKegiatan = row.tingkat === "sub_kegiatan";

    const warnaBaris = isProgram
      ? "bg-[#F79646] font-bold"
      : isKegiatan
        ? "bg-[#FDE9D9] font-semibold"
        : isUrusan || isTotal
          ? "bg-white font-bold"
          : "bg-white";

    const indent = isProgram
      ? ""
      : isKegiatan
        ? "pl-3"
        : isSubKegiatan
          ? "pl-6"
          : "";

const nomorUrut = row.id
  ? nomorNamaById.get(row.id)?.replace(/\.$/, "")
  : undefined;

const namaBaris = isTotal
  ? row.nama || "TOTAL"
  : isUrusan
    ? row.nama.toUpperCase()
    : row.nama;

    return (
      <tr
        key={`${row.tingkat}-${row.id ?? "tanpa-id"}-${index}`}
        className={`${warnaBaris} align-top`}
      >
        <td className="border border-black p-1.5 text-left whitespace-nowrap">
          {row.kode}
        </td>

        <td className="border border-black p-1.5 text-left">
       {nomorUrut ? (
        <div className="grid grid-cols-[32px_minmax(0,1fr)] items-start gap-x-1">
          <span className="text-center whitespace-nowrap">
            {nomorUrut}
          </span>

          <span className="min-w-0">
            {namaBaris}
          </span>
        </div>
      ) : (
        <span>{namaBaris}</span>
      )}
                </td>

        <td className="border border-black p-1.5 text-left">
          {row.indikator ?? ""}
        </td>

        <td className="border border-black p-1.5 text-right tabular-nums whitespace-nowrap">
          {formatAngka(row.target_anggaran)}
        </td>

        <td className="border border-black p-1.5 text-center tabular-nums">
          {formatVolume(row.target_volume)}
        </td>

        <td className="border border-black p-1.5 text-right tabular-nums whitespace-nowrap">
          {formatAngka(row.realisasi_anggaran)}
        </td>

        <td className="border border-black p-1.5 text-center tabular-nums">
          {formatVolume(row.realisasi_volume)}
        </td>

        <td className="border border-black p-1.5 text-center">
          {row.satuan}
        </td>

        <td className="border border-black p-1.5 text-center tabular-nums">
          {desimal(row.capaian_anggaran)}
        </td>

        <td className="border border-black p-1.5 text-center tabular-nums">
          {desimal(row.capaian_outcome)}
        </td>

        <td className="border border-black p-1.5 text-center tabular-nums">
          {isTotal ? desimal(row.rata_rata_capaian) : ""}
        </td>

        <td className="border border-black p-1 text-center whitespace-nowrap bg-white font-normal">
          {!isUrusan && !isTotal && itemLokal ? (
            <div className="inline-flex items-center justify-center gap-0.5">

              {/* Tombol Edit */}
              <button
                type="button"
                onClick={() => bukaFormEdit(itemLokal)}
                title={`Edit ${
                  isProgram
                    ? "program"
                    : isKegiatan
                      ? "kegiatan"
                      : "sub kegiatan"
                }`}
                className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition cursor-pointer"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125"
                  />
                </svg>
              </button>

              {/* Tombol Hapus */}
              <button
                type="button"
                onClick={() => handleRequestDelete(itemLokal)}
                title="Hapus data master"
                className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition cursor-pointer"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                  />
                </svg>
              </button>
            </div>
          ) : null}
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-20 text-slate-800">
      {/* HEADER HALAMAN */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            Perencanaan / Program & Program & Indikator
          </p>

          <h2 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Program & indikator
          </h2>

          <p className="text-xs text-slate-500 mt-1">
            Kelola urusan, program, kegiatan, sub kegiatan, dan indikator dalam
            satu hierarki.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsKelolaModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold px-4 py-2.5 rounded-lg shadow-xs transition cursor-pointer"
          >
            <svg
              className="w-4 h-4 text-slate-600"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75"
              />
            </svg>
            Kelola Data
          </button>

          <button
            type="button"
            onClick={() =>
              setModal({ mode: "tambah", key: Date.now() })
            }
            className="inline-flex items-center justify-center gap-2 bg-[#1D4ED8] hover:bg-[#2563EB] text-white text-sm font-semibold px-4 py-2.5 rounded-lg shadow-sm transition cursor-pointer"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 4.5v15m7.5-7.5h-15"
              />
            </svg>
            Tambah
          </button>
        </div>
      </div>

      <div className="bg-white p-4 sm:p-6 rounded-xl border border-slate-200/80 shadow-xs">
        <h3 className="text-base font-bold text-slate-900">
          Hierarki perencanaan
        </h3>

        <p className="text-xs text-slate-500 mt-0.5 pb-4 border-b border-slate-100">
          Pilih dari tingkat urusan hingga indikator.
        </p>

        <div className="space-y-3 mt-4">
          <DropdownHierarki
            label="Bidang"
            placeholder="Pilih bidang"
            opsi={opsiBidang}
            value={selectedBidangId}
            labelSemua="Semua Bidang"
            terbuka={dropdownTerbuka === "bidang"}
            onToggle={() => toggle("bidang")}
            onChange={(v) => {
              setSelectedBidangId(v);
              setDropdownTerbuka(null);
              setPesanSimpan("");
            }}
          />

          <DropdownHierarki
            label="Urusan"
            placeholder="Pilih urusan"
            opsi={opsiUrusan}
            value={selectedUrusanId}
            labelSemua="Semua Urusan"
            terbuka={dropdownTerbuka === "urusan"}
            onToggle={() => toggle("urusan")}
            onChange={(v) => {
              setSelectedUrusanId(v);
              setSelectedProgramId("");
              setSelectedKegiatanId("");
              setSelectedSubkegiatanId("");
              setSelectedIndikatorId("");
              setDropdownTerbuka(null);
              setPesanSimpan("");
            }}
          />

          <DropdownHierarki
            label="Program"
            placeholder="Pilih program"
            opsi={opsiProgram}
            value={selectedProgramId}
            labelSemua="Semua Program"
            terbuka={dropdownTerbuka === "program"}
            onToggle={() => toggle("program")}
            onChange={(v) => {
              setSelectedProgramId(v);
              setSelectedKegiatanId("");
              setSelectedSubkegiatanId("");
              setSelectedIndikatorId("");
              setDropdownTerbuka(null);
              setPesanSimpan("");
            }}
          />

          <DropdownHierarki
            label="Kegiatan"
            placeholder="Pilih kegiatan"
            opsi={opsiKegiatan}
            value={selectedKegiatanId}
            labelSemua="Semua Kegiatan"
            disabled={!selectedProgramId}
            terbuka={dropdownTerbuka === "kegiatan"}
            onToggle={() => toggle("kegiatan")}
            onChange={(v) => {
              setSelectedKegiatanId(v);
              setSelectedSubkegiatanId("");
              setSelectedIndikatorId("");
              setDropdownTerbuka(null);
              setPesanSimpan("");
            }}
          />

          <DropdownHierarki
            label="Sub Kegiatan"
            placeholder="Pilih sub kegiatan"
            opsi={opsiSub}
            value={selectedSubkegiatanId}
            labelSemua="Semua Sub Kegiatan"
            disabled={!selectedKegiatanId}
            terbuka={dropdownTerbuka === "sub"}
            onToggle={() => toggle("sub")}
            onChange={(v) => {
              setSelectedSubkegiatanId(v);
              setSelectedIndikatorId("");
              setDropdownTerbuka(null);
              setPesanSimpan("");
            }}
          />

          <DropdownHierarki
            label="Indikator"
            placeholder="Pilih indikator"
            opsi={opsiIndikator}
            value={selectedIndikatorId}
            labelSemua="Semua Indikator"
            disabled={!selectedSubkegiatanId}
            terbuka={dropdownTerbuka === "indikator"}
            onToggle={() => toggle("indikator")}
            onChange={(v) => {
              setSelectedIndikatorId(v);
              setDropdownTerbuka(null);
              setPesanSimpan("");
            }}
          />
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className={pesanSimpan ? "text-xs text-emerald-600 font-semibold" : "text-xs text-slate-500"}>
            {pesanSimpan || "Pilih Bidang sampai Indikator, lalu Simpan."}
          </p>

          <button
            type="button"
            onClick={simpanKeTabel}
            disabled={!isAdaPilihan || sedangMenyimpan}
            className="w-full sm:w-auto px-6 py-2.5 rounded-lg text-sm font-semibold text-white shadow-sm bg-[#1D4ED8] hover:bg-[#2563EB] cursor-pointer disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {sedangMenyimpan ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </div>

                    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
                      <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-white border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                          <h3 className="text-sm font-bold text-slate-800">
                            Evaluasi Kinerja dan Realisasi Anggaran SKPD
                          </h3>

                          <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-md">
                            {jumlahProgram} Program · {jumlahSubKegiatan} Sub Kegiatan
                          </span>
                        </div>
                      </div>

                      <div className="overflow-x-auto p-3 sm:p-4">
                        <table className="w-full min-w-[1250px] text-[11px] border-collapse border border-black">
                          <thead>
                            <tr className="bg-[#B7DEE8] text-black">
                              <th
                                rowSpan={2}
                                className="border border-black p-1.5 align-middle w-[130px]"
                              >
                                KODE PROGRAM, KEGIATAN & SUB KEGIATAN
                              </th>

                              <th
                                rowSpan={2}
                                className="border border-black p-1.5 align-middle min-w-[220px]"
                              >
                                NAMA PROGRAM, KEGIATAN & SUB KEGIATAN
                              </th>

                              <th
                                rowSpan={2}
                                className="border border-black p-1.5 align-middle min-w-[220px]"
                              >
                                INDIKATOR/TOLOK UKUR KINERJA
                              </th>

                              <th colSpan={2} className="border border-black p-1.5">
                                TARGET KINERJA
                              </th>

                              <th colSpan={2} className="border border-black p-1.5">
                                REALISASI KINERJA
                              </th>

                              <th
                                rowSpan={2}
                                className="border border-black p-1.5 align-middle"
                              >
                                SATUAN
                              </th>

                              <th colSpan={2} className="border border-black p-1.5">
                                CAPAIAN KINERJA (%)
                              </th>

                              <th
                                rowSpan={2}
                                className="border border-black p-1.5 align-middle"
                              >
                                KETERANGAN/ RATA-RATA CAPAIAN KINERJA (%)
                              </th>

                              <th
                                rowSpan={3}
                                className="border border-black p-1.5 align-middle w-[96px]"
                              >
                                AKSI
                              </th>
                            </tr>

                            <tr className="bg-[#B7DEE8] text-black">
                              <th className="border border-black p-1.5">
                                ANGGARAN (Rp)
                              </th>

                              <th className="border border-black p-1.5">
                                KOEFISIEN/ VOLUME
                              </th>

                              <th className="border border-black p-1.5">
                                ANGGARAN (Rp)
                              </th>

                              <th className="border border-black p-1.5">
                                KOEFISIEN/ VOLUME
                              </th>

                              <th className="border border-black p-1.5">
                                ANGGARAN/ KEUANGAN
                              </th>

                              <th className="border border-black p-1.5">
                                OUTCOME/ OUTPUT
                              </th>
                            </tr>

                            <tr className="bg-[#FFFF00] font-bold text-center text-black">
                              {[
                                "(1)",
                                "(2)",
                                "(3)",
                                "(4)",
                                "(5)",
                                "(6)",
                                "(7)",
                                "(8)",
                                "(9)",
                                "(10)",
                                "(11)",
                              ].map((n) => (
                                <td key={n} className="border border-black p-0.5">
                                  {n}
                                </td>
                              ))}
                            </tr>
                          </thead>
                      <tbody>
                        {isLoadingPreview ? (
                          <tr>
                            <td
                              colSpan={12}
                              className="border border-black py-10 text-center text-slate-400 text-sm"
                            >
                              Memuat Preview Master Data dari Backend...
                            </td>
                          </tr>
                        ) : !hasLoadedPreview || !masterDataPreview ? (
                          <tr>
                            <td
                              colSpan={12}
                              className="border border-black py-10 text-center text-red-500 text-sm"
                            >
                              Preview Master Data gagal dimuat. Silakan muat ulang Preview.
                            </td>
                          </tr>
                        ) : barisPreviewTampil.length === 0 ? (
                          <tr>
                            <td
                              colSpan={12}
                              className="border border-black py-10 text-center text-slate-400 text-sm"
                            >
                              Belum ada Master Data yang ditugaskan untuk Bidang ini.
                            </td>
                          </tr>
                        ) : (
                          barisPreviewTampil.map((row, index) =>
                            renderPreviewRow(row, index)
                          )
                        )}
                      </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <MasterDataModal
          key={modal.key}
          mode={modal.mode}
          dataList={currentData}
          urusans={urusans}
          satuanList={satuanList}
          editItem={modal.item}
          defaults={defaults}
          onClose={() => setModal(null)}
          onSimpanTambah={handleTambahDanRefresh}
          onSimpanEdit={handleSimpanEditModal}
        />
      )}

      {/* POPUP TARGET KINERJA */}
      {targetModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg max-h-[92vh] flex flex-col rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 sm:px-6 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {cariTarget(targetModalTingkat, targetModalItem.id)
                    ? "Edit Target Kinerja"
                    : "Tambah Target Kinerja"}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Lengkapi target untuk {targetModalTingkat === "program"
                    ? "Program"
                    : targetModalTingkat === "kegiatan"
                      ? "Kegiatan"
                      : "Sub Kegiatan"} berikut.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setTargetModalItem(null)}
                disabled={isSavingTarget}
                className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 px-4 sm:px-6 py-5 overflow-y-auto">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  {targetModalTingkat === "program"
                    ? "Program"
                    : targetModalTingkat === "kegiatan"
                      ? "Kegiatan"
                      : "Sub Kegiatan"}
                </label>
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700">
                  {targetModalItem.kode} - {targetModalItem.nama}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Target Volume / Koefisien
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={targetVolumeInput}
                  onChange={(e) => setTargetVolumeInput(e.target.value)}
                  placeholder="Masukkan target volume"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Satuan
                </label>
                <select
                  value={targetSatuanInput}
                  onChange={(e) => setTargetSatuanInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">Pilih satuan</option>
                  {satuanList.map((satuan) => (
                    <option
                      key={satuan.id_satuan}
                      value={satuan.id_satuan}
                    >
                      {satuan.nama_satuan}
                    </option>
                  ))}
                </select>
              </div>

              {targetModalTingkat === "sub_kegiatan" ? (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Target Anggaran (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={targetAnggaranInput}
                    onChange={(e) => setTargetAnggaranInput(e.target.value)}
                    placeholder="Masukkan target anggaran"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              ) : (
                <p className="rounded-lg bg-blue-50 px-3 py-2.5 text-xs text-blue-700">
                  Target anggaran dihitung otomatis dari tingkat di bawahnya dan tidak perlu diinput.
                </p>
              )}

              {targetModalTingkat === "sub_kegiatan" && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Realisasi Anggaran (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={targetRealisasiInput}
                    onChange={(e) => setTargetRealisasiInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Bidang Penanggung Jawab
                </label>
                <select
                  value={targetBidangInput}
                  onChange={(e) => setTargetBidangInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">Pilih bidang</option>
                  {bidangList.map((bidang) => (
                    <option key={bidang.id} value={bidang.id}>
                      {bidang.nama_bidang}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 border-t border-slate-200 px-4 sm:px-6 py-4">
              <button
                type="button"
                onClick={() => setTargetModalItem(null)}
                disabled={isSavingTarget}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={handleSimpanTarget}
                disabled={isSavingTarget}
                className="rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2563EB] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSavingTarget ? "Menyimpan..." : "Simpan Target"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POPUP KELOLA SEMUA DATA MASTER */}
      {isKelolaModalOpen && (
        <KelolaMasterDataModal
          allData={currentData}
          urusans={urusans}
          onClose={() => setIsKelolaModalOpen(false)}
          onSimpanEdit={onEdit}
          onRequestDelete={handleRequestDelete}
          onSimpanEditUrusan={onSimpanEditUrusan}
          onRequestDeleteUrusan={handleRequestDeleteUrusan}
        />
      )}

      {/* POPUP KONFIRMASI HAPUS */}
      <ConfirmModal
        isOpen={!!confirmTarget}
        title="Konfirmasi Hapus Data"
        message="Jika data ini dihapus, seluruh data turunan yang berkaitan dengan data tersebut juga akan ikut terhapus. Penghapusan ini dapat memengaruhi data laporan yang terkait."
        itemName={
          confirmTarget
            ? `${confirmTarget.item.kode} - ${
                confirmTarget.item.tipe === "indikator"
                  ? confirmTarget.item.indikator
                  : confirmTarget.item.nama
              }`
            : undefined
        }
        confirmLabel="Ya, Hapus"
        variant="danger"
        isLoading={isDeleting}
                onConfirm={handleConfirmAction}
        onCancel={() => setConfirmTarget(null)}
      />

      {/* POPUP KONFIRMASI HAPUS */}
      <ConfirmModal
        isOpen={!!confirmTarget}
        title="Konfirmasi Hapus Data"
        message="Jika data ini dihapus, seluruh data turunan yang berkaitan dengan data tersebut juga akan ikut terhapus. Penghapusan ini dapat memengaruhi data laporan yang terkait."
        itemName={
          confirmTarget
            ? `${confirmTarget.item.kode} - ${
                confirmTarget.item.tipe === "indikator"
                  ? confirmTarget.item.indikator
                  : confirmTarget.item.nama
              }`
            : undefined
        }
        confirmLabel="Ya, Hapus"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmTarget(null)}
      />

      {/* POPUP KONFIRMASI HAPUS URUSAN */}
      <ConfirmModal
        isOpen={!!confirmHapusUrusan}
        title="Yakin ingin menghapus data ini?"
        message="Jika data ini dihapus, seluruh data yang berkaitan di bawahnya juga akan ikut terhapus, mulai dari Program, Kegiatan, Sub Kegiatan, Indikator, Target Kinerja, hingga Realisasi."
        itemName={
          confirmHapusUrusan
            ? `${confirmHapusUrusan.kode ?? ""} - ${confirmHapusUrusan.nama}`
            : undefined
        }
        confirmLabel="Ya, Hapus"
        variant="danger"
        isLoading={isDeletingUrusan}
        onConfirm={handleConfirmHapusUrusan}
        onCancel={() => setConfirmHapusUrusan(null)}
      />
    </div>
  );
}