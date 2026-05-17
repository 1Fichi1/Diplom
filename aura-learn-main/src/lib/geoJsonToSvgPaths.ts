/** Equirectangular projection to SVG viewBox coordinates. */
const W = 1000;
const H = 480;

export function projectLonLat(lon: number, lat: number): [number, number] {
  const x = ((lon + 180) / 360) * W;
  const y = ((90 - lat) / 180) * H;
  return [x, y];
}

function ringToPath(ring: number[][]): string {
  if (!ring.length) return "";
  const [x0, y0] = projectLonLat(ring[0][0], ring[0][1]);
  let d = `M ${x0.toFixed(2)} ${y0.toFixed(2)}`;
  for (let i = 1; i < ring.length; i++) {
    const [x, y] = projectLonLat(ring[i][0], ring[i][1]);
    d += ` L ${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  d += " Z";
  return d;
}

/** Outer ring only (stroke outline). */
function polygonToPath(coords: number[][][]): string {
  if (!coords.length) return "";
  return ringToPath(coords[0]);
}

export type SvgCountryPath = {
  id: string;
  name: string;
  d: string;
};

type GeoJsonPolygon = { type: "Polygon"; coordinates: number[][][] };
type GeoJsonMultiPolygon = { type: "MultiPolygon"; coordinates: number[][][][] };

function isGeoPolygon(g: unknown): g is GeoJsonPolygon {
  return typeof g === "object" && g !== null && (g as GeoJsonPolygon).type === "Polygon";
}

function isGeoMultiPolygon(g: unknown): g is GeoJsonMultiPolygon {
  return typeof g === "object" && g !== null && (g as GeoJsonMultiPolygon).type === "MultiPolygon";
}

export function geoJsonFeaturesToSvgPaths(geojson: {
  type: string;
  features: Array<{ geometry?: unknown; properties?: Record<string, unknown> }>;
}): SvgCountryPath[] {
  const out: SvgCountryPath[] = [];
  const seenIds = new Set<string>();
  let anon = 0;
  for (const f of geojson.features) {
    const props = f.properties ?? {};
    const name =
      (props.NAME as string) ||
      (props.name as string) ||
      (props.ADMIN as string) ||
      "—";
    let iso = (props.ISO_A2 as string) || (props.iso_a2 as string) || name;
    if (!iso || iso === "-99") {
      anon += 1;
      iso = `land-${anon}`;
    }
    const geom = f.geometry;
    if (geom == null) continue;
    let d = "";
    if (isGeoPolygon(geom)) {
      d = polygonToPath(geom.coordinates);
    } else if (isGeoMultiPolygon(geom)) {
      d = geom.coordinates
        .map((poly) => polygonToPath(poly))
        .filter(Boolean)
        .join(" ");
    }
    if (!d) continue;
    if (name.toLowerCase().includes("antarctica") || iso === "AQ") continue;
    while (seenIds.has(iso)) {
      anon += 1;
      iso = `dup-${anon}`;
    }
    seenIds.add(iso);
    out.push({ id: iso, name, d });
  }
  return out;
}
