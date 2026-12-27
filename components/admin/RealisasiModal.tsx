"use client";

import { MasterData } from "@/types/lkk";

interface RealisasiModalProps {
  isOpen: boolean;
  target: MasterData | null;
  bulanAktif: string;
  volume: string;
  onChangeVolume: (val: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function RealisasiModal({
  isOpen,
  target,
  bulanAktif,
  volume,
  onChangeVolume,
  onClose,
  onSubmit,
}: RealisasiModalProps) {
  if (!isOpen || !target) return null;

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[92vh] overflow-y-auto">
        <div className="flex justify-between items-center p-4 border-b bg-gray-50 rounded-t-xl">
          <h3 className="text-lg font-bold text-[#1e3a8a]">
            Input Realisasi
          </h3>

          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 text-2xl font-bold cursor-pointer"
          >
            &times;
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-4 sm:p-6 space-y-4">
          <div className="bg-blue-50 p-3 rounded border border-blue-200 text-sm">
            <div>
              <p className="text-gray-600">Sub Kegiatan:</p>
              <p className="font-bold text-[#1e3a8a]">
                {target.nama_subkegiatan || target.nama}
              </p>
            </div>

            <div className="mt-3">
              <p className="text-gray-600">Indikator:</p>
              <p className="font-bold text-[#1e3a8a]">
                {target.indikator}
              </p>
            </div>

            <p className="text-gray-600 mt-3">
              Bulan:{" "}
              <span className="font-bold text-black">
                {bulanAktif}
              </span>
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Volume Realisasi
            </label>

            <input
              type="number"
              value={volume}
              onChange={(e) => onChangeVolume(e.target.value)}
              className="w-full border border-gray-300 rounded p-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-lg font-bold text-center"
              autoFocus
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded bg-gray-200 text-gray-700 hover:bg-gray-300 font-medium transition cursor-pointer"
            >
              Batal
            </button>

            <button
              type="submit"
              className="px-6 py-2 rounded bg-green-600 text-white hover:bg-green-700 font-medium shadow transition cursor-pointer"
            >
              Simpan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}