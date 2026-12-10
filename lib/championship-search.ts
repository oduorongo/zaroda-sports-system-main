// Public championship search (app/(public)/championships). Filters come from the URL so a search can be shared
// on WhatsApp and works without JavaScript. Only published championships are ever searched.
import type { GameCategory, Level, Prisma, SchoolLevel } from "@prisma/client";
import { KENYA_COUNTIES } from "@/lib/kenya-counties";
import { LEVEL_LABELS, todayUtcRange } from "@/lib/utils";
import { SCHOOL_LEVELS } from "@/lib/school-levels";

export const CATEGORY_LABELS: Record<GameCategory, string> = {
  BALL_GAMES: "Ball Games",
  ATHLETICS: "Athletics",
  MUSIC: "Music",
  OTHER_GAMES: "Other Games",
};

export const WHEN_OPTIONS = [
  { value: "current", label: "Now & upcoming" },
  { value: "ongoing", label: "On now" },
  { value: "upcoming", label: "Coming up" },
  { value: "past", label: "Finished" },
  { value: "all", label: "Any time" },
] as const;
export type When = (typeof WHEN_OPTIONS)[number]["value"];

export interface ChampionshipFilters {
  q: string;
  county: string;
  level: Level | "";
  schoolLevel: SchoolLevel | "";
  category: GameCategory | "";
  when: When;
  page: number;
}

export const PAGE_SIZE = 24;

const one = (v: string | string[] | undefined) => ((Array.isArray(v) ? v[0] : v) ?? "").trim();
const pick = <T extends string>(v: string, allowed: readonly T[]): T | "" => (allowed.includes(v as T) ? (v as T) : "");

/** Reads the URL's search params, dropping anything that is not a known value. */
export function parseFilters(params: Record<string, string | string[] | undefined>): ChampionshipFilters {
  const county = one(params.county);
  const page = Number.parseInt(one(params.page), 10);
  return {
    q: one(params.q).slice(0, 80),
    county: KENYA_COUNTIES.some((c) => c.name === county) ? county : "",
    level: pick(one(params.level), Object.keys(LEVEL_LABELS) as Level[]),
    schoolLevel: pick(one(params.schoolLevel), SCHOOL_LEVELS.map((s) => s.value) as SchoolLevel[]),
    category: pick(one(params.category), Object.keys(CATEGORY_LABELS) as GameCategory[]),
    when: pick(one(params.when), WHEN_OPTIONS.map((w) => w.value)) || "current",
    page: Number.isFinite(page) && page > 1 ? Math.min(page, 100) : 1,
  };
}

/** The Prisma filter for a search. `now` is only for tests. */
export function championshipWhere(f: ChampionshipFilters, now = new Date()): Prisma.ChampionshipWhereInput {
  const { startOfTodayUtc, startOfTomorrowUtc } = todayUtcRange(now);
  const and: Prisma.ChampionshipWhereInput[] = [{ isPublished: true }];
  // County is typed by hand when a championship is made: "MIGORI" and "Migori County" must still match.
  if (f.county) and.push({ county: { contains: f.county, mode: "insensitive" } });
  if (f.level) and.push({ level: f.level });
  if (f.schoolLevel) and.push({ schoolLevel: f.schoolLevel });
  if (f.category) and.push({ category: f.category });
  if (f.when === "ongoing") and.push({ startDate: { lt: startOfTomorrowUtc }, endDate: { gte: startOfTodayUtc } });
  if (f.when === "upcoming") and.push({ startDate: { gte: startOfTomorrowUtc } });
  if (f.when === "current") and.push({ endDate: { gte: startOfTodayUtc } });
  if (f.when === "past") and.push({ endDate: { lt: startOfTodayUtc } });
  // Every word must appear somewhere: "oruba zone athletics" narrows rather than widens.
  for (const word of f.q.split(/\s+/).filter(Boolean).slice(0, 6)) {
    const has = { contains: word, mode: "insensitive" as const };
    and.push({
      OR: [
        { name: has },
        { location: has },
        { county: has },
        { jurisdiction: has },
        { tenant: { organizationName: has } },
      ],
    });
  }
  return { AND: and };
}

/** Finished championships newest first; otherwise soonest first. */
export function championshipOrder(f: ChampionshipFilters): Prisma.ChampionshipOrderByWithRelationInput[] {
  return f.when === "past" ? [{ endDate: "desc" }, { name: "asc" }] : [{ startDate: "asc" }, { name: "asc" }];
}

/** The search's URL, for links that change one filter or the page. */
export function searchHref(f: ChampionshipFilters, change: Partial<ChampionshipFilters> = {}): string {
  const next = { ...f, page: 1, ...change };
  const params = new URLSearchParams();
  for (const key of ["q", "county", "level", "schoolLevel", "category"] as const) if (next[key]) params.set(key, next[key]);
  if (next.when !== "current") params.set("when", next.when);
  if (next.page > 1) params.set("page", String(next.page));
  const s = params.toString();
  return s ? `/championships?${s}` : "/championships";
}
