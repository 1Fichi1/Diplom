import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { geoJsonFeaturesToSvgPaths, type SvgCountryPath } from "@/lib/geoJsonToSvgPaths";

const GEOJSON_URL =
  "https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson";

export function LandingWorldMap() {
  const [paths, setPaths] = useState<SvgCountryPath[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(GEOJSON_URL);
        if (!res.ok) throw new Error(String(res.status));
        const geo = (await res.json()) as Parameters<typeof geoJsonFeaturesToSvgPaths>[0];
        const next = geoJsonFeaturesToSvgPaths(geo);
        if (!cancelled) {
          setPaths(next);
          setError(null);
        }
      } catch {
        if (!cancelled) setError("Не удалось загрузить карту");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const onLeave = useCallback(() => setHovered(null), []);

  return (
    <div className="w-full flex flex-col items-center gap-3 min-h-[220px] md:min-h-[260px]">
      {loading && (
        <p className="text-xs text-muted-foreground animate-pulse">Загрузка карты…</p>
      )}
      {error && !loading && (
        <p className="text-xs text-destructive text-center px-2">{error}</p>
      )}
      <svg
        viewBox="0 0 1000 480"
        className="w-full max-h-[240px] md:max-h-[280px]"
        role="img"
        aria-label="Карта мира: контуры стран"
        onPointerLeave={onLeave}
      >
        <title>Карта мира</title>
        {paths.map((r) => {
          const active = hovered === r.id;
          return (
            <path
              key={r.id}
              d={r.d}
              className={cn(
                "transition-[fill,stroke,opacity] duration-150 cursor-pointer stroke-[hsl(var(--border))]/80",
                active
                  ? "fill-primary/25 stroke-primary/60"
                  : "fill-muted-foreground/[0.08] hover:fill-primary/15 stroke-[hsl(var(--muted-foreground))]/35"
              )}
              strokeWidth={active ? 0.55 : 0.35}
              vectorEffect="non-scaling-stroke"
              onPointerEnter={() => setHovered(r.id)}
              onFocus={() => setHovered(r.id)}
              onBlur={onLeave}
              tabIndex={0}
            />
          );
        })}
      </svg>
      <p className="text-xs text-muted-foreground min-h-[1rem] text-center px-2">
        {hovered ? paths.find((x) => x.id === hovered)?.name : "Наведите курсор на страну"}
      </p>
    </div>
  );
}
