import { describe, it, expect } from "vitest";
import { parseFilters, championshipWhere, searchHref, championshipOrder } from "@/lib/championship-search";

const NOW = new Date("2026-12-10T09:00:00Z");
const TODAY = new Date("2026-12-10T00:00:00Z");
const TOMORROW = new Date("2026-12-11T00:00:00Z");

describe("parseFilters", () => {
  it("keeps known values and drops the rest", () => {
    const f = parseFilters({ q: "  Oruba  ", county: "Migori", level: "ZONE", schoolLevel: "PRIMARY_JS", category: "ATHLETICS", when: "past", page: "3" });
    expect(f).toEqual({ q: "Oruba", county: "Migori", level: "ZONE", schoolLevel: "PRIMARY_JS", category: "ATHLETICS", when: "past", page: 3 });
    const bad = parseFilters({ county: "Atlantis", level: "GALAXY", schoolLevel: "x", category: "y", when: "soon", page: "-2" });
    expect(bad).toEqual({ q: "", county: "", level: "", schoolLevel: "", category: "", when: "current", page: 1 });
  });
});

describe("championshipWhere", () => {
  it("only ever searches published championships", () => {
    expect(championshipWhere(parseFilters({ when: "all" }), NOW)).toEqual({ AND: [{ isPublished: true }] });
  });

  it("defaults to championships that have not finished", () => {
    expect(championshipWhere(parseFilters({}), NOW).AND).toContainEqual({ endDate: { gte: TODAY } });
  });

  it("splits on now / coming up / finished by whole UTC days", () => {
    expect(championshipWhere(parseFilters({ when: "ongoing" }), NOW).AND).toContainEqual({ startDate: { lt: TOMORROW }, endDate: { gte: TODAY } });
    expect(championshipWhere(parseFilters({ when: "upcoming" }), NOW).AND).toContainEqual({ startDate: { gte: TOMORROW } });
    expect(championshipWhere(parseFilters({ when: "past" }), NOW).AND).toContainEqual({ endDate: { lt: TODAY } });
  });

  it("needs every search word to match somewhere", () => {
    const and = championshipWhere(parseFilters({ q: "oruba athletics", county: "Migori" }), NOW).AND as unknown[];
    expect(and).toContainEqual({ county: { contains: "Migori", mode: "insensitive" } });
    expect(and.filter((c) => typeof c === "object" && c && "OR" in c)).toHaveLength(2);
  });
});

describe("searchHref and order", () => {
  it("builds a short shareable link and resets the page when a filter changes", () => {
    const f = parseFilters({ q: "oruba", county: "Migori", page: "2" });
    expect(searchHref(f)).toBe("/championships?q=oruba&county=Migori");
    expect(searchHref(f, { page: 3 })).toBe("/championships?q=oruba&county=Migori&page=3");
    expect(searchHref(parseFilters({}))).toBe("/championships");
    expect(searchHref(parseFilters({ when: "past" }))).toBe("/championships?when=past");
  });
  it("lists finished championships newest first", () => {
    expect(championshipOrder(parseFilters({ when: "past" }))[0]).toEqual({ endDate: "desc" });
    expect(championshipOrder(parseFilters({}))[0]).toEqual({ startDate: "asc" });
  });
});
