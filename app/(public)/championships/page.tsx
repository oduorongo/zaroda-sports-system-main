import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChampionshipCard } from "@/components/championship-card";
import { prisma } from "@/lib/prisma";
import { KENYA_COUNTIES } from "@/lib/kenya-counties";
import { LEVEL_LABELS, todayUtcRange } from "@/lib/utils";
import { SCHOOL_LEVELS } from "@/lib/school-levels";
import {
  CATEGORY_LABELS,
  PAGE_SIZE,
  WHEN_OPTIONS,
  championshipOrder,
  championshipWhere,
  parseFilters,
  searchHref,
} from "@/lib/championship-search";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Find a championship | Zaroda Sports",
  description: "Search school and open championships across Kenya by name, school, county, level, sport and date.",
  alternates: { canonical: "https://zarodasports.live/championships" },
};

const select =
  "h-10 w-full rounded-md border-[1.5px] border-border bg-surface px-3 text-sm text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent";

export default async function ChampionshipsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const f = parseFilters(await searchParams);
  const where = championshipWhere(f);
  const [total, rows] = await Promise.all([
    prisma.championship.count({ where }),
    prisma.championship.findMany({
      where,
      orderBy: championshipOrder(f),
      skip: (f.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { tenant: { select: { organizationName: true } } },
    }),
  ]);
  const { startOfTodayUtc, startOfTomorrowUtc } = todayUtcRange();
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = !!(f.q || f.county || f.level || f.schoolLevel || f.category || f.when !== "current");
  const active: [string, Partial<typeof f>][] = [];
  if (f.q) active.push([`"${f.q}"`, { q: "" }]);
  if (f.county) active.push([f.county, { county: "" }]);
  if (f.level) active.push([LEVEL_LABELS[f.level], { level: "" }]);
  if (f.schoolLevel) active.push([SCHOOL_LEVELS.find((l) => l.value === f.schoolLevel)?.label ?? f.schoolLevel, { schoolLevel: "" }]);
  if (f.category) active.push([CATEGORY_LABELS[f.category], { category: "" }]);
  if (f.when !== "all") active.push([WHEN_OPTIONS.find((w) => w.value === f.when)?.label ?? f.when, { when: "all" }]);

  return (
    <div className="container py-10">
      <h1 className="text-3xl font-extrabold text-foreground">Find a championship</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Search by championship, school, organiser, venue, zone or sub-county, then narrow by county, level, sport and date.
      </p>

      <form action="/championships" method="get" className="mt-6 space-y-3 rounded-lg border border-border bg-surface-raised p-4">
        <div className="flex gap-2">
          <Input name="q" defaultValue={f.q} placeholder="e.g. Oruba zone, Kanyamkago, St. Mary's" aria-label="Search championships" />
          <Button type="submit" className="shrink-0">
            <Search className="h-4 w-4" /> Search
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
          <label className="text-xs font-semibold text-muted">
            County
            <select name="county" defaultValue={f.county} className={`${select} mt-1`}>
              <option value="">All counties</option>
              {KENYA_COUNTIES.map((c) => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-muted">
            Level
            <select name="level" defaultValue={f.level} className={`${select} mt-1`}>
              <option value="">All levels</option>
              {Object.entries(LEVEL_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-muted">
            Schools
            <select name="schoolLevel" defaultValue={f.schoolLevel} className={`${select} mt-1`}>
              <option value="">All schools</option>
              {SCHOOL_LEVELS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-muted">
            Sport
            <select name="category" defaultValue={f.category} className={`${select} mt-1`}>
              <option value="">All sports</option>
              {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </label>
          <label className="col-span-2 text-xs font-semibold text-muted md:col-span-1">
            When
            <select name="when" defaultValue={f.when} className={`${select} mt-1`}>
              {WHEN_OPTIONS.map((w) => (
                <option key={w.value} value={w.value}>{w.label}</option>
              ))}
            </select>
          </label>
        </div>
        {filtered && (
          <Link href="/championships" className="inline-block text-sm text-primary hover:underline">
            Clear search
          </Link>
        )}
      </form>

      <p className="mt-6 text-sm font-semibold text-muted">
        {total === 0 ? "No championships match." : `${total.toLocaleString("en-KE")} championship${total === 1 ? "" : "s"}`}
        {total > PAGE_SIZE ? ` · page ${f.page} of ${pages}` : ""}
      </p>
      {total === 0 && filtered && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Remove a filter:</span>
          {active.map(([label, change]) => (
            <Link key={label} href={searchHref(f, change)} className="rounded-full border border-border bg-surface px-3 py-1 font-semibold text-foreground hover:border-primary">
              {label} ✕
            </Link>
          ))}
        </div>
      )}

      <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((c) => (
          <ChampionshipCard key={c.id} c={c} live={c.startDate < startOfTomorrowUtc && c.endDate >= startOfTodayUtc} />
        ))}
      </div>

      {pages > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Pages">
          {f.page > 1 && (
            <Button variant="outline" asChild>
              <Link href={searchHref(f, { page: f.page - 1 })}>Previous</Link>
            </Button>
          )}
          <span className="text-sm text-muted">Page {f.page} of {pages}</span>
          {f.page < pages && (
            <Button variant="outline" asChild>
              <Link href={searchHref(f, { page: f.page + 1 })}>Next</Link>
            </Button>
          )}
        </nav>
      )}
    </div>
  );
}
