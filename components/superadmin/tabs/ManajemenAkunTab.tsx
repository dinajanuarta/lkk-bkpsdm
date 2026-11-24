"use client";

import { AdminAccount } from "@/types/lkk";
import { DAFTAR_BIDANG } from "@/lib/constants";

interface ManajemenAkunTabProps {
  adminList: AdminAccount[];
  newUsername: string;
  setNewUsername: (val: string) => void;
  newPassword: string;
  setNewPassword: (val: string) => void;
  newBidangId: string;
  setNewBidangId: (val: string) => void;
  editAdminId: string | null;
  onBatalEdit: () => void;
  onSimpanAdmin: (e: React.FormEvent) => void;
  onEditAdmin: (adm: AdminAccount) => void;
  onHapusAdmin: (id: string) => void;
  getNamaBidang: (id: string) => string;
}

export default function ManajemenAkunTab({
  adminList,
  newUsername,
  setNewUsername,
  newPassword,
  setNewPassword,
  newBidangId,
  setNewBidangId,
  editAdminId,
  onBatalEdit,
  onSimpanAdmin,
  onEditAdmin,
  onHapusAdmin,
  getNamaBidang,
}: ManajemenAkunTabProps) {
  return (
    <div className="space-y-6">
      {/* FORM TAMBAH / EDIT AKUN */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="font-bold text-gray-800 mb-4 text-lg">Form Tambah / Edit Akun</h3>
        <form onSubmit={onSimpanAdmin} className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm items-end">
          <div>
            <label className="block text-gray-700 mb-1 font-semibold">Username</label>
            <input 
              type="text" 
              value={newUsername} 
              onChange={(e) => setNewUsername(e.target.value)} 
              className="w-full border border-gray-300 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-[#1D4ED8]" 
              required
            />
          </div>
          <div>
            <label className="block text-gray-700 mb-1 font-semibold">Password</label>
            <input 
              type="text" 
              value={newPassword} 
              onChange={(e) => setNewPassword(e.target.value)} 
              className="w-full border border-gray-300 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-[#1D4ED8]" 
              required
            />
          </div>
          <div>
            <label className="block text-gray-700 mb-1 font-semibold">Bidang</label>
            <select 
              value={newBidangId} 
              onChange={(e) => setNewBidangId(e.target.value)} 
              className="w-full border border-gray-300 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              required
            >
              <option value="">-- Pilih Bidang --</option>
              {DAFTAR_BIDANG.map((b) => (
                <option key={b.id} value={b.id}>{b.nama}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3 flex gap-3 mt-2">
            <button 
              type="submit" 
              className="bg-[#1D4ED8] text-white px-6 py-2.5 rounded-lg shadow-md hover:bg-[#2563EB] transition font-bold text-sm cursor-pointer"
            >
              {editAdminId ? "Simpan Perubahan" : "Tambah Akun"}
            </button>
            {editAdminId && (
              <button 
                type="button" 
                onClick={onBatalEdit} 
                className="bg-gray-200 text-gray-700 px-6 py-2.5 rounded-lg shadow-sm hover:bg-gray-300 transition font-bold text-sm cursor-pointer"
              >
                Batal Edit
              </button>
            )}
          </div>
        </form>
      </div>

      {/* TABEL DAFTAR AKUN */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-4 border-b bg-gray-50">
          <h3 className="font-bold text-gray-800 text-lg">Daftar Akun Pengguna</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-[#1D4ED8] text-white">
              <tr>
                <th className="border-b border-blue-800 p-4 font-semibold">ID User</th>
                <th className="border-b border-blue-800 p-4 font-semibold">Username</th>
                <th className="border-b border-blue-800 p-4 font-semibold">Password</th>
                <th className="border-b border-blue-800 p-4 font-semibold">Bidang</th>
                <th className="border-b border-blue-800 p-4 text-center font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {adminList.map((adm, index) => (
                <tr key={adm.id} className={`hover:bg-[#FBCFE8]/20 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                  <td className="p-4 text-gray-600 font-mono">{adm.id}</td>
                  <td className="p-4 font-bold text-[#1D4ED8]">{adm.username}</td>
                  <td className="p-4 text-gray-600">{adm.password}</td>
                  <td className="p-4 text-gray-700">{getNamaBidang(adm.bidang_id)}</td>
                  <td className="p-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button 
                        onClick={() => onEditAdmin(adm)} 
                        className="bg-amber-400 hover:bg-amber-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm transition cursor-pointer"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={() => onHapusAdmin(adm.id)} 
                        className="bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm transition cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}