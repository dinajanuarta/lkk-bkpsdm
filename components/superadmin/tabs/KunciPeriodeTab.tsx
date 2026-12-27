"use client";

import { BULAN_LIST } from "@/lib/constants";

export interface PeriodeItem {
  id_periode: string;
  tahun: number | string;
  bulan: number | string;
  nama_periode: string;
  status: "Terbuka" | "Terkunci";
}

interface KunciPeriodeTabProps {
  selectedTahun: string;
  setSelectedTahun: (tahun: string) => void;
  periods: PeriodeItem[];
  toggleLockPeriod: (bulan: string) => void;
  isLoading: boolean;
  updatingPeriod: string | null;
}

export default function KunciPeriodeTab({
  selectedTahun,
  setSelectedTahun,
  periods,
  toggleLockPeriod,
  isLoading,
  updatingPeriod,
}: KunciPeriodeTabProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6 max-w-4xl">
      <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-2">
        Pengaturan Kunci Periode
      </h3>

      <p className="text-sm text-gray-500 mb-6">
        Kunci periode bulanan secara manual. Admin Bidang tidak dapat mengubah data realisasi di periode yang sudah dikunci.
      </p>

      <div className="mb-6 flex flex-wrap items-center gap-3 sm:gap-4">
        <label className="font-semibold text-gray-700">
          Pilih Tahun:
        </label>

        <select
          value={selectedTahun}
          onChange={(e) => setSelectedTahun(e.target.value)}
          className="border rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-[#1D4ED8]"
        >
          <option value="2026">2026</option>
          <option value="2025">2025</option>
        </select>
      </div>

      {isLoading ? (
        <div className="py-10 text-center text-sm text-gray-500">
          Memuat data periode...
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {BULAN_LIST.map((bulan, index) => {
            const nomorBulan = index + 1;

            const periode = periods.find(
              (item) =>
                Number(item.tahun) === Number(selectedTahun) &&
                Number(item.bulan) === nomorBulan
            );

            const isAvailable = !!periode;
            const isLocked = periode?.status === "Terkunci";

            const isUpdating =
              updatingPeriod === periode?.id_periode;

            return (
              <button
                key={bulan}
                type="button"
                disabled={!isAvailable || isUpdating || updatingPeriod !== null}
                onClick={() => toggleLockPeriod(bulan)}
                className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center transition ${
                  !isAvailable
                    ? "bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed"
                    : isLocked
                      ? "bg-red-50 border-red-300 text-red-700 hover:bg-red-100 cursor-pointer"
                      : "bg-green-50 border-green-300 text-green-700 hover:bg-green-100 cursor-pointer"
                }`}
              >
                <span className="font-bold text-base">
                  {bulan}
                </span>

                <span className="text-xs mt-1 font-semibold">
                  {!isAvailable
                    ? "Belum Tersedia"
                    : isUpdating
                      ? "Memproses..."
                      : isLocked
                        ? "🔒 Terkunci"
                        : "🔓 Terbuka"}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}