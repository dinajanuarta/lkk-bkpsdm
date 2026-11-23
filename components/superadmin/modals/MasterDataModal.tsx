"use client";

import { MasterData, MasterDataTipe, MasterFormData } from "@/types/lkk";
import { DAFTAR_BIDANG } from "@/lib/constants";

interface MasterDataModalProps {
  modalTipe: MasterDataTipe | null;
  editMasterId: string | null;
  formData: MasterFormData;
  setFormData: React.Dispatch<React.SetStateAction<MasterFormData>>;
  dataList: MasterData[];
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export default function MasterDataModal({
  modalTipe,
  editMasterId,
  formData,
  setFormData,
  dataList,
  onClose,
  onSubmit,
}: MasterDataModalProps) {
  if (!modalTipe) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6">
        <div className="flex justify-between items-center mb-4 border-b pb-2">
          <h3 className="font-bold text-[#1e3a8a] capitalize">
            {editMasterId ? `Edit ${modalTipe}` : `Tambah ${modalTipe}`}
          </h3>
          <button 
            type="button"
            onClick={onClose} 
            className="text-2xl text-gray-400 hover:text-red-500 cursor-pointer"
          >
            &times;
          </button>
        </div>
        
        <form onSubmit={onSubmit} className="space-y-4 text-sm">
          
          {/* 1. DROPDOWN BIDANG (HANYA JIKA BUKAN EDIT) */}
          {modalTipe === "program" && !editMasterId && (
            <div>
              <label className="block text-gray-700 mb-1 font-semibold">Pilih Bidang Penanggung Jawab</label>
              <select 
                value={formData.bidang_id} 
                onChange={(e) => setFormData({...formData, bidang_id: e.target.value})} 
                className="w-full border border-gray-300 rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none"
                required
              >
                {DAFTAR_BIDANG.map((b) => (
                  <option key={b.id} value={b.id}>{b.nama}</option>
                ))}
              </select>
            </div>
          )}

          {/* 2. DROPDOWN PROGRAM (HANYA JIKA KEGIATAN BARU) */}
          {modalTipe === "kegiatan" && !editMasterId && (
            <div>
              <label className="block text-gray-700 mb-1 font-semibold">Pilih Program Induk</label>
              <select 
                value={formData.program_id} 
                onChange={(e) => setFormData({...formData, program_id: e.target.value})} 
                className="w-full border border-gray-300 rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none"
                required
              >
                <option value="">-- Pilih Program --</option>
                {dataList.filter(d => d.tipe === "program").map(p => (
                  <option key={p.id} value={p.id}>{p.kode} - {p.nama}</option>
                ))}
              </select>
            </div>
          )}

          {/* 3. DROPDOWN KEGIATAN (HANYA JIKA SUBKEGIATAN BARU) */}
          {modalTipe === "subkegiatan" && !editMasterId && (
            <div>
              <label className="block text-gray-700 mb-1 font-semibold">Pilih Kegiatan Induk</label>
              <select 
                value={formData.kegiatan_id} 
                onChange={(e) => setFormData({...formData, kegiatan_id: e.target.value})} 
                className="w-full border border-gray-300 rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none"
                required
              >
                <option value="">-- Pilih Kegiatan --</option>
                {dataList.filter(d => d.tipe === "kegiatan").map(k => (
                  <option key={k.id} value={k.id}>{k.kode} - {k.nama}</option>
                ))}
              </select>
            </div>
          )}

          {/* INPUT MANUAL KODE & NAMA (JIKA BUKAN EDIT) */}
          {!editMasterId && (
            <>
              <div>
                <label className="block text-gray-700 mb-1">Kode {modalTipe}</label>
                <input 
                  type="text" 
                  value={formData.kode} 
                  onChange={e => setFormData({...formData, kode: e.target.value})} 
                  className="w-full border rounded p-2" 
                  required 
                />
              </div>
              <div>
                <label className="block text-gray-700 mb-1">Nama {modalTipe}</label>
                <input 
                  type="text" 
                  value={formData.nama} 
                  onChange={e => setFormData({...formData, nama: e.target.value})} 
                  className="w-full border rounded p-2" 
                  required 
                />
              </div>
            </>
          )}

          {/* INPUT INDIKATOR */}
          <div>
            <label className="block text-gray-700 mb-1 font-semibold text-blue-800">
              Indikator / Tolok Ukur Kinerja {modalTipe}
            </label>
            <input 
              type="text" 
              value={formData.indikator} 
              onChange={e => setFormData({...formData, indikator: e.target.value})} 
              className="w-full border border-blue-300 rounded p-2 bg-blue-50" 
              placeholder="Contoh: Persentase capaian kinerja..." 
              required 
            />
          </div>

          {/* INPUT TARGET VOLUME, SATUAN, ANGGARAN */}
          {modalTipe === "subkegiatan" && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-gray-700 mb-1">Target Vol</label>
                <input 
                  type="number" 
                  value={formData.targetVol} 
                  onChange={e => setFormData({...formData, targetVol: e.target.value})} 
                  className="w-full border rounded p-2" 
                  required 
                />
              </div>
              <div>
                <label className="block text-gray-700 mb-1">Satuan</label>
                <input 
                  type="text" 
                  value={formData.satuan} 
                  onChange={e => setFormData({...formData, satuan: e.target.value})} 
                  className="w-full border rounded p-2" 
                  required 
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-gray-700 mb-1">Pagu Anggaran (Rp)</label>
            <input 
              type="number" 
              value={formData.targetAnggaran} 
              onChange={e => setFormData({...formData, targetAnggaran: e.target.value})} 
              className="w-full border rounded p-2" 
              required 
            />
          </div>

          <div className="flex justify-end gap-2 mt-6">
            <button 
              type="button" 
              onClick={onClose} 
              className="px-4 py-2 bg-gray-200 rounded cursor-pointer"
            >
              Batal
            </button>
            <button 
              type="submit" 
              className="px-4 py-2 bg-[#1e3a8a] text-white rounded cursor-pointer"
            >
              {editMasterId ? "Simpan Perubahan" : "Simpan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
