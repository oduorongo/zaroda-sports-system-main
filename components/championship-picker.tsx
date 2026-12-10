"use client";

import * as React from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Search, MapPin, Calendar, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { apiGet } from "@/lib/api-client";
import { formatDate, LEVEL_LABELS } from "@/lib/utils";
import { KENYA_COUNTIES } from "@/lib/kenya-counties";
import { WHEN_OPTIONS } from "@/lib/championship-search";

export interface PickedChampionship {
  id: string;
  name: string;
  level: string;
  schoolLevel: string;
  location: string;
  county: string;
  startDate: string;
  endDate: string;
  tenant: { organizationName: string };
}

interface SearchResult {
  championships: PickedChampionship[];
  total: number;
  pageSize?: number;
}

const select =
  "h-10 w-full rounded-md border-[1.5px] border-border bg-surface px-3 text-sm text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent";

function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/**
 * Pick a championship by searching instead of scrolling one long list: countywide there can be hundreds.
 * The choice is kept in the page address (?championship=<id>) so a results page can be shared.
 */
export function ChampionshipPicker(props: { children: (c: PickedChampionship) => React.ReactNode }) {
  // useSearchParams needs a Suspense boundary so the page around it can still be prerendered.
  return (
    <React.Suspense fallback={<p className="text-muted">Loading...</p>}>
      <Picker {...props} />
    </React.Suspense>
  );
}

function Picker({ children }: { children: (c: PickedChampionship) => React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const pickedId = params.get("championship") ?? "";

  const [q, setQ] = React.useState("");
  const [county, setCounty] = React.useState("");
  const [when, setWhen] = React.useState("current");
  const [page, setPage] = React.useState(1);
  const debouncedQ = useDebounced(q.trim());
  React.useEffect(() => setPage(1), [debouncedQ, county, when]);

  const picked = useQuery({
    queryKey: ["championship-pick", pickedId],
    queryFn: () => apiGet<SearchResult>(`/api/championships/search?id=${encodeURIComponent(pickedId)}`),
    enabled: !!pickedId,
  });
  const search = useQuery({
    queryKey: ["championship-search", debouncedQ, county, when, page],
    queryFn: () =>
      apiGet<SearchResult>(`/api/championships/search?${new URLSearchParams({ q: debouncedQ, county, when, page: String(page) })}`),
    enabled: !pickedId,
    placeholderData: (prev) => prev,
  });

  const choose = (id: string) => {
    const next = new URLSearchParams(params.toString());
    if (id) next.set("championship", id);
    else next.delete("championship");
    const s = next.toString();
    router.push(s ? `${pathname}?${s}` : pathname, { scroll: false });
  };

  const chosen = picked.data?.championships[0];
  if (pickedId) {
    if (picked.isLoading) return <p className="text-muted">Loading championship...</p>;
    if (!chosen) {
      return (
        <div className="space-y-3">
          <p className="text-muted">That championship could not be found. It may not be published.</p>
          <Button variant="outline" onClick={() => choose("")}>Find another championship</Button>
        </div>
      );
    }
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-raised p-4">
          <div className="min-w-0">
            <p className="font-extrabold text-foreground">{chosen.name}</p>
            <p className="text-sm text-muted">
              {chosen.tenant.organizationName} · {chosen.county} · {formatDate(chosen.startDate)}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => choose("")}>
            <X className="h-4 w-4" /> Change championship
          </Button>
        </div>
        {children(chosen)}
      </div>
    );
  }

  const rows = search.data?.championships ?? [];
  const total = search.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / (search.data?.pageSize ?? 20)));
  return (
    <div className="space-y-4">
      <div className="space-y-2 rounded-lg border border-border bg-surface-raised p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search championship, school, zone or venue"
            aria-label="Search championships"
            className="pl-9"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select value={county} onChange={(e) => setCounty(e.target.value)} className={select} aria-label="County">
            <option value="">All counties</option>
            {KENYA_COUNTIES.map((c) => (
              <option key={c.name} value={c.name}>{c.name}</option>
            ))}
          </select>
          <select value={when} onChange={(e) => setWhen(e.target.value)} className={select} aria-label="When">
            {WHEN_OPTIONS.map((w) => (
              <option key={w.value} value={w.value}>{w.label}</option>
            ))}
          </select>
        </div>
      </div>

      <p className="text-sm font-semibold text-muted">
        {search.isLoading ? "Searching..." : total === 0 ? "No championships match. Try fewer words, another county or any time." : `${total.toLocaleString("en-KE")} championship${total === 1 ? "" : "s"} - tap one`}
      </p>
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
        {rows.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => choose(c.id)} className="w-full px-4 py-3 text-left transition-colors hover:bg-surface-overlay">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-foreground">{c.name}</span>
                <Badge variant="secondary">{LEVEL_LABELS[c.level as keyof typeof LEVEL_LABELS] ?? c.level}</Badge>
              </div>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                <span>{c.tenant.organizationName}</span>
                <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {c.location}, {c.county}</span>
                <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {formatDate(c.startDate)} - {formatDate(c.endDate)}</span>
              </div>
            </button>
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span className="text-sm text-muted">Page {page} of {pages}</span>
          <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
    </div>
  );
}
