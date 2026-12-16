import { REGIONS, type Region } from './lombok-regions';

type Point = [number, number];

const project = ([lon, lat]: readonly [number, number]): Point => [(lon - 115.78) * 989, (lat - 8.17) * 1000];

/** Kurva halus tertutup melewati semua titik (Catmull-Rom). */
function curve(p: Point[]): string {
  const n = p.length;
  let d = `M${p[0]}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [p[(i - 1 + n) % n], p[i], p[(i + 1) % n], p[(i + 2) % n]];
    d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map((v) => v.toFixed(1)).join(' ')}`;
  }
  return `${d}Z`;
}

/** Garis pantai perkiraan, digambar untuk ilustrasi; bukan data peta resmi. */
const COAST = curve(([
  [115.83, 8.72], [115.9, 8.71], [115.96, 8.74], [116.02, 8.728], [116.05, 8.752], [116.072, 8.74], [116.066, 8.68], [116.078, 8.62], [116.068, 8.57], [116.05, 8.52], [116.034, 8.49],
  [116.042, 8.44], [116.08, 8.4], [116.11, 8.36], [116.15, 8.35], [116.22, 8.31], [116.28, 8.262], [116.39, 8.22], [116.47, 8.236], [116.55, 8.276], [116.66, 8.315], [116.73, 8.36], [116.722, 8.42],
  [116.68, 8.47], [116.66, 8.51], [116.64, 8.56], [116.6, 8.63], [116.57, 8.7], [116.52, 8.765], [116.535, 8.81], [116.6, 8.86], [116.52, 8.89], [116.46, 8.905], [116.452, 8.855], [116.425, 8.85],
  [116.4, 8.885], [116.37, 8.93], [116.335, 8.915], [116.28, 8.9], [116.22, 8.905], [116.16, 8.868], [116.08, 8.885], [116, 8.852], [115.95, 8.822], [115.88, 8.802], [115.83, 8.765],
] as Point[]).map(project));

const [PEAK_X, PEAK_Y] = project([116.457, 8.41]);
const CONTOURS = [190, 150, 112, 78, 48].map((r) => curve(Array.from({ length: 14 }, (_, i): Point => {
  const t = (i / 14) * Math.PI * 2;
  const k = 1 + 0.1 * Math.sin(t * 3 + 1) + 0.07 * Math.cos(t * 5);
  return [PEAK_X + Math.cos(t) * r * 1.5 * k - r * 0.12, PEAK_Y + Math.sin(t) * r * 0.86 * k];
})));
const GILI = ([[116.03, 8.352], [116.053, 8.352], [116.076, 8.36]] as Point[]).map(project);
const WAVES = ['M60 250q18-12 36 0t36 0', 'M840 560q18-12 36 0t36 0 36 0', 'M20 420q18-12 36 0t36 0', 'M700 775q18-12 36 0t36 0', 'M160 130q18-12 36 0t36 0 36 0'];

function Pin({ region, index, count, active, onPick }: { region: Region; index: number; count?: number; active: boolean; onPick: () => void }) {
  const [x, y] = project(region.at);
  return (
    <g className="map-pin" data-active={active} style={{ animationDelay: `${index * 0.5}s` }} onClick={onPick}>
      <circle className="map-pulse" cx={x} cy={y} r="28" style={{ animationDelay: `${index * 0.5}s` }} />
      <circle className="map-halo" cx={x} cy={y} r="54" />
      <circle className="map-dot" cx={x} cy={y} r="34" />
      {count !== undefined && <text className="map-count" x={x} y={y + 9}>{count}</text>}
      <text className="map-name" x={x + (region.labelLeft ? -48 : 48)} y={y + 9} textAnchor={region.labelLeft ? 'end' : 'start'}>{region.name}</text>
    </g>
  );
}

/**
 * Peta ilustrasi Lombok. Hanya untuk penunjuk (mouse/sentuh): pilihan yang sama tersedia sebagai tombol
 * di sebelahnya, jadi peta disembunyikan dari pembaca layar agar tidak terbaca dua kali.
 */
export function LombokMap({ counts, active, exact, onPick }: { counts: Map<string, number>; active?: string; exact: boolean; onPick: (name: string) => void }) {
  return (
    <svg viewBox="10 30 970 760" className="lombok-map block w-full overflow-visible" aria-hidden>
      <defs>
        <linearGradient id="lombok-land" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#1d534b" /><stop offset="1" stopColor="#0f3d3a" /></linearGradient>
        <clipPath id="lombok-clip"><path d={COAST} /></clipPath>
      </defs>
      <g className="map-sea">{WAVES.map((d) => <path key={d} d={d} />)}</g>
      <path d={COAST} fill="none" stroke="#c9d8d1" strokeWidth="46" strokeLinejoin="round" />
      <path d={COAST} fill="none" stroke="#dbe5de" strokeWidth="26" strokeLinejoin="round" />
      <path d={COAST} fill="#082f2b" transform="translate(0 14)" />
      <path d={COAST} fill="url(#lombok-land)" />
      <g clipPath="url(#lombok-clip)">
        {CONTOURS.map((d, i) => <path key={d} d={d} fill="#e8c37e" fillOpacity={0.035 + i * 0.02} stroke="#e8c37e" strokeOpacity={0.22 + i * 0.1} strokeWidth="1.5" />)}
      </g>
      {/* Rinjani dan danau Segara Anak */}
      <g transform={`translate(${PEAK_X} ${PEAK_Y})`}>
        <path d="M-26 4c-6-22 18-34 34-24-16 2-22 12-16 24 2 10-14 12-18 0Z" fill="#9fd0c5" />
        <path d="M6 12 30-30 54 12Z" fill="#e8c37e" /><path d="M30-30 54 12H34Z" fill="#b98a33" />
        <text className="map-place" x="64" y="8" fill="#f5efe3">Rinjani</text>
      </g>
      {GILI.map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="8" ry="10" fill="#1d534b" />)}
      <text className="map-place" x={GILI[0][0] - 18} y={GILI[0][1] + 7} textAnchor="end" fill="#5b6765">Tiga Gili</text>
      {REGIONS.filter((r) => counts.has(r.name)).map((r, i) => (
        <Pin key={r.name} region={r} index={i} count={exact ? counts.get(r.name) : undefined} active={r.name === active} onPick={() => onPick(r.name)} />
      ))}
    </svg>
  );
}
