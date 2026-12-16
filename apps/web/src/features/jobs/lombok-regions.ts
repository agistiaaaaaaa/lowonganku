export interface Region {
  name: string;
  match: RegExp;
  /** Bujur timur dan lintang selatan perkiraan, untuk peta ilustrasi. */
  at: [lon: number, lat: number];
  /** Label di kiri titik, untuk daerah dekat pantai timur. */
  labelLeft?: boolean;
}

/** Diperiksa berurutan: tempat yang spesifik dulu, lalu kabupaten sebagai cadangan. */
export const REGIONS: Region[] = [
  { name: 'Mataram', match: /mataram|ampenan|cakranegara/i, at: [116.125, 8.6] },
  { name: 'Senggigi', match: /senggigi/i, at: [116.062, 8.49] },
  { name: 'Sekotong', match: /sekotong/i, at: [115.95, 8.775] },
  { name: 'Praya', match: /\bpraya\b/i, at: [116.285, 8.7] },
  { name: 'Pujut', match: /pujut|mandalika|kuta\b/i, at: [116.31, 8.835] },
  { name: 'Selong', match: /selong(?!\s*belanak)/i, at: [116.53, 8.645], labelLeft: true },
  { name: 'Lombok Utara', match: /lombok utara|tanjung|pemenang|\bgili\b/i, at: [116.22, 8.375] },
  { name: 'Lombok Barat', match: /lombok barat|gerung|lembar/i, at: [116.12, 8.685] },
  { name: 'Lombok Tengah', match: /lombok tengah|selong\s*belanak/i, at: [116.36, 8.77] },
  { name: 'Lombok Timur', match: /lombok timur/i, at: [116.6, 8.545], labelLeft: true },
];

export const OTHER_REGION = 'Daerah lain';

export const regionOf = (location: string): string => REGIONS.find((r) => r.match.test(location))?.name ?? OTHER_REGION;
