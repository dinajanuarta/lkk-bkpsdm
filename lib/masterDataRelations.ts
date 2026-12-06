import { MasterData, RealisasiItem } from "@/types/lkk";

export interface RelasiCheckResult {
  isUsed: boolean;
  hasChildren: boolean;
  hasRealisasi: boolean;
  reasons: string[];
}

export const getDescendantIds = (parentId: string, dataList: MasterData[]): string[] => {
  const children = dataList.filter((item) => item.parent_id === parentId);
  let ids = children.map((c) => c.id);
  children.forEach((c) => {
    ids = [...ids, ...getDescendantIds(c.id, dataList)];
  });
  return ids;
};

export const cekRelasiMasterData = (
  item: MasterData,
  dataList: MasterData[],
  riwayatRealisasi: RealisasiItem[]
): RelasiCheckResult => {
  const children = dataList.filter((d) => d.parent_id === item.id);
  const hasChildren = children.length > 0;
  const descendantIds = getDescendantIds(item.id, dataList);
  const allRelatedIds = [item.id, ...descendantIds];

  const hasRiwayatRealisasi = riwayatRealisasi.some((r) => allRelatedIds.includes(r.target_id));
  const hasRealisasiAnggaran = dataList
    .filter((d) => allRelatedIds.includes(d.id))
    .some((d) => Number(d.realisasiAnggaran || 0) > 0);

  const hasRealisasi = hasRiwayatRealisasi || hasRealisasiAnggaran;
  const reasons: string[] = [];

  if (hasChildren) {
    reasons.push("memiliki data turunan di bawahnya");
  }
  if (hasRealisasi) {
    reasons.push("memiliki data realisasi kinerja atau riwayat laporan");
  }

  return {
    isUsed: hasChildren || hasRealisasi,
    hasChildren,
    hasRealisasi,
    reasons,
  };
};
