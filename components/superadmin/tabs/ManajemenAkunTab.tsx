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
            <label className="block text-gray-700 mb-1">Username</label>
            <input 
              type="text" 
              value={newUsername} 
              onChange={(e) => setNewUsername(e.target.value)} 
              className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500" 
              required
            />
          </div>
          <div>
            <label className="block text-gray-700 mb-1">Password</label>
            <input 
              type="text" 
              value={newPassword} 
              onChange={(e) => setNewPassword(e.target.value)} 
              className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500" 
              required
            />
          </div>
          <div>
            <label className="block text-gray-700 mb-1">Bidang</label>
            <select 
              value={newBidangId} 
              onChange={(e) => setNewBidangId(e.target.value)} 
              className="w-full border border-gray-300 rounded p-2 outline-none focus:ring-2 focus:ring-blue-500"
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
              className="bg-[#1e3a8a] text-white px-6 py-2 rounded shadow hover:bg-blue-900 transition font-medium cursor-pointer"
            >
              {editAdminId ? "Simpan Perubahan" : "Tambah Akun"}
            </button>
            {editAdminId && (
              <button 
                type="button" 
                onClick={onBatalEdit} 
                className="bg-gray-200 text-gray-700 px-6 py-2 rounded shadow hover:bg-gray-300 transition font-medium cursor-pointer"
              >
                Batal Edit
              </button>
            )}
          </div>
        </form>
      </div>

      {/* TABEL DAFTAR AKUN */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
        <h3 className="font-bold text-gray-800 text-lg mb-4">Daftar Akun Pengguna</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="bg-[#1e3a8a] text-white">
                <th className="border p-3">ID User</th>
                <th className="border p-3">Username</th>
                <th className="border p-3">Password</th>
                <th className="border p-3">Bidang</th>
                <th className="border p-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {adminList.map((adm) => (
                <tr key={adm.id} className="bg-[#fef3c7] hover:bg-yellow-100 transition">
                  <td className="border p-3">{adm.id}</td>
                  <td className="border p-3 font-semibold text-[#1e3a8a]">{adm.username}</td>
                  <td className="border p-3">{adm.password}</td>
                  <td className="border p-3">{getNamaBidang(adm.bidang_id)}</td>
                  <td className="border p-3 text-center space-x-1">
                    <button 
                      onClick={() => onEditAdmin(adm)} 
                      className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded text-xs font-medium cursor-pointer"
                    >
                      Edit
                    </button>
                    <button 
                      onClick={() => onHapusAdmin(adm.id)} 
                      className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-xs font-medium cursor-pointer"
                    >
                      Hapus
                    </button>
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
