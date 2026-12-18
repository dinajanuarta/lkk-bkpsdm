import { MasterData, RealisasiItem } from "@/types/lkk";

export interface RelasiCheckResult {
  isUsed: boolean;
  hasChildren: boolean;
  hasRealisasi: boolean;
  reasons: string[];
}

export const getDescendantIds = (
  parentId: string,
  dataList: MasterData[]
): string[] => {
  const children = dataList.filter(
    (item) => item.parent_id === parentId
  );

  let ids = children.map((child) => child.id);

  children.forEach((child) => {
    ids = [...ids, ...getDescendantIds(child.id, dataList)];
  });

  return ids;
};

export const cekRelasiMasterData = (
  item: MasterData,
  dataList: MasterData[],
  riwayatRealisasi: RealisasiItem[]
): RelasiCheckResult => {
  const children = dataList.filter(
    (data) => data.parent_id === item.id
  );

  const hasChildren = children.length > 0;

  const descendantIds = getDescendantIds(item.id, dataList);
  const allRelatedIds = [item.id, ...descendantIds];

  const hasRiwayatRealisasi = riwayatRealisasi.some(
    (realisasi) => allRelatedIds.includes(realisasi.target_id)
  );

  const hasRealisasiAnggaran = dataList
    .filter((data) => allRelatedIds.includes(data.id))
    .some((data) => Number(data.realisasiAnggaran || 0) > 0);

  const hasRealisasi =
    hasRiwayatRealisasi || hasRealisasiAnggaran;

  const reasons: string[] = [];

  if (hasRealisasi) {
    reasons.push(
      "memiliki data realisasi kinerja atau riwayat laporan"
    );
  }

  return {
    isUsed: hasRealisasi,
    hasChildren,
    hasRealisasi,
    reasons,
  };
};