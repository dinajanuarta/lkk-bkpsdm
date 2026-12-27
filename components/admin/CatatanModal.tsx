"use client";

import { MasterData } from "@/types/lkk";

// Catatan evaluasi kinerja disimpan per sub kegiatan (key = id sub kegiatan)
export interface CatatanSubKegiatan {
  permasalahan: string;
  upaya: string;
}
export type CatatanMap = Record<string, CatatanSubKegiatan>;

interface CatatanModalProps {
  isOpen: boolean;
  target: MasterData | null;
  permasalahan: string;
  upaya: string;
  onChangePermasalahan: (val: string) => void;
  onChangeUpaya: (val: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function CatatanModal({
  isOpen,
  target,
  permasalahan,
  upaya,
  onChangePermasalahan,
  onChangeUpaya,
  onClose,
  onSubmit,
}: CatatanModalProps) {
  if (!isOpen || !target) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
        <div className="flex justify-between items-center p-4 border-b bg-gray-50 rounded-t-xl">
          <h3 className="text-lg font-bold text-[#1e3a8a]">Catatan Evaluasi Kinerja</h3>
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
            <p className="text-gray-600">Sub Kegiatan:</p>
            <p className="font-bold text-[#1e3a8a]">{target.nama}</p>
            <p className="text-gray-600 mt-2">Indikator:</p>
            <p className="font-medium text-gray-800">{target.indikator}</p>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">
              PERMASALAHAN ATAU FAKTOR PENGHAMBAT :
            </label>
            <textarea
              rows={4}
              value={permasalahan}
              onChange={(e) => onChangePermasalahan(e.target.value)}
              placeholder="1. ..."
              autoFocus
              className="w-full border border-gray-300 rounded p-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
            ></textarea>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">
              UPAYA TINDAK LANJUT YANG TELAH DILAKUKAN :
            </label>
            <textarea
              rows={4}
              value={upaya}
              onChange={(e) => onChangeUpaya(e.target.value)}
              placeholder="1. ..."
              className="w-full border border-gray-300 rounded p-2.5 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
            ></textarea>
          </div>

          <div className="flex justify-end gap-3 pt-2">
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