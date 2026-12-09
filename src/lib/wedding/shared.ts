export const weddingEvents = [
  {
    id: 'jiangxi',
    title: '江西 · 德兴',
    date: '2027 年 5 月 1 日',
    weekday: '星期六',
    datetime: '2027-05-01T11:28:00+08:00',
    place: '江西省上饶市德兴市花桥镇',
  },
  {
    id: 'hubei',
    title: '湖北 · 襄阳',
    date: '2027 年 6 月 12 日',
    weekday: '星期六',
    datetime: '2027-06-12T11:28:00+08:00',
    place: '湖北省襄阳市和美酒店',
  },
] as const;

export function normalizeWeddingName(name: string) {
  return name.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase();
}

export type WeddingReceipt = {
  id: string;
  name: string;
  jiangxiGuests: number | null;
  hubeiGuests: number | null;
  notes: string;
  version: number;
  updatedAt: string;
};

export const weddingGuestSides = [
  { value: 'GROOM', label: '男方' },
  { value: 'BRIDE', label: '女方' },
] as const;

export type WeddingGuestSide = (typeof weddingGuestSides)[number]['value'];
export const weddingAdminNoteLimit = 2000;

export type WeddingList = {
  items: (WeddingReceipt & { guestSide: WeddingGuestSide | null; adminNote?: string })[];
  total: number;
  page: number;
  pageSize: number;
  summary: {
    jiangxi: { replies: number; guests: number };
    hubei: { replies: number; guests: number };
  };
};
