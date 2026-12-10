import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Trophy, Medal, Timer, ShieldCheck, ArrowRight, Users, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ChampionshipCard } from "@/components/championship-card";
import { TestimonialsSection } from "@/components/testimonials-section";
import { prisma } from "@/lib/prisma";
import { championshipsRunByTenant } from "@/lib/testimonials";
import { todayUtcRange } from "@/lib/utils";

export const revalidate = 60;

// Countywide, many championships run at once: the home page shows a few and links to the search.
const HOME_LIST = 6;
// The proof line under the hero only appears once the numbers say something.
const PROOF_MIN = 10;

export const metadata: Metadata = {
  title: "Zaroda Sports Management System | Championship & Athletics Management for Kenyan Schools",
  description:
    "Run school championships and athletics meets from registration to final rankings - built for Kenyan zones, sub-counties, counties, and national tournaments.",
  // Explicit canonical + JSON-LD WebSite/Organization schema below tell
  // search engines the homepage - not /guide or any other page - is the
  // primary entity for brand-name searches like "Zaroda Sports".
  alternates: { canonical: "https://zarodasports.live/" },
};

const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Zaroda Sports",
  alternateName: "Zaroda Sports Management System",
  url: "https://zarodasports.live/",
};

const ORGANIZATION_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Zaroda Sports",
  url: "https://zarodasports.live/",
  logo: "https://zarodasports.live/images/logo.png",
};

export default async function LandingPage() {
  const { startOfTodayUtc, startOfTomorrowUtc } = todayUtcRange();
  const ongoingWhere = { isPublished: true, startDate: { lt: startOfTomorrowUtc }, endDate: { gte: startOfTodayUtc } };
  const upcomingWhere = { isPublished: true, startDate: { gte: startOfTomorrowUtc } };
  const [ongoingChampionships, upcomingChampionships, ongoingCount, upcomingCount, publishedCount, counties, featuredTestimonials] = await Promise.all([
    prisma.championship.findMany({
      where: ongoingWhere,
      orderBy: { startDate: "asc" },
      take: HOME_LIST,
      include: { tenant: { select: { organizationName: true } } },
    }),
    prisma.championship.findMany({
      where: upcomingWhere,
      orderBy: { startDate: "asc" },
      take: HOME_LIST,
      include: { tenant: { select: { organizationName: true } } },
    }),
    prisma.championship.count({ where: ongoingWhere }),
    prisma.championship.count({ where: upcomingWhere }),
    prisma.championship.count({ where: { isPublished: true } }),
    prisma.championship.groupBy({ by: ["county"], where: { isPublished: true } }),
    // Only ones the author agreed to have used publicly AND the super admin
    // has featured - see app/admin/testimonials.
    prisma.testimonial.findMany({
      where: { status: "FEATURED", allowPublicUse: true },
      orderBy: { createdAt: "desc" },
      take: 12,
      select: {
        id: true,
        authorName: true,
        authorRole: true,
        organizationName: true,
        message: true,
        rating: true,
        tenantId: true,
      },
    }),
  ]);
  const championshipsRun = await championshipsRunByTenant(featuredTestimonials.map((t) => t.tenantId));
  const testimonials = featuredTestimonials.map(({ tenantId, ...t }) => ({
    ...t,
    championshipsRun: tenantId ? (championshipsRun.get(tenantId) ?? 0) : 0,
  }));

  return (
    <div>
      {/* eslint-disable-next-line react/no-danger */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_JSON_LD) }} />
      {/* eslint-disable-next-line react/no-danger */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION_JSON_LD) }} />

      <section className="relative overflow-hidden border-b border-border">
        <Image
          src="/images/hero.png"
          alt="Young athletes in Zaroda Sports jerseys competing in basketball and football"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        {/* Navy wash - keeps the photo visible while still grounding the section in the brand color */}
        <div className="absolute inset-0 bg-linear-to-b from-navy/90 via-navy/70 to-navy/40" />
        {/* Subtle diagonal sheen for a glass-like highlight across the photo */}
        <div className="absolute inset-0 bg-linear-to-tr from-transparent via-white/5 to-transparent" />

        <div className="container relative flex flex-col items-center gap-6 py-24 text-center">
          <span className="rounded-full border border-white/30 bg-white/15 px-4 py-1 text-sm font-medium text-white backdrop-blur-xs">
            Built for Kenyan school &amp; open championships
          </span>
          <h1 className="max-w-3xl font-heading text-4xl font-extrabold leading-tight text-white drop-shadow-[0_2px_16px_rgba(6,15,46,0.9)] sm:text-6xl">
            <span className="text-gold">Run your championship</span> from registration to final standings
          </h1>
          <p className="max-w-2xl text-lg text-white/90 drop-shadow-[0_2px_10px_rgba(6,15,46,0.9)]">
            Register teams, check athletes in at the call room and capture results live. Standings, progression and
            rankings update automatically for ball games, athletics and more.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" asChild className="bg-gold text-navy hover:bg-gold/90">
              <Link href="/signup">
                Create a free account <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="border-white/70 bg-transparent text-white hover:bg-white/10">
              <Link href="/pricing">See pricing</Link>
            </Button>
          </div>
          <form action="/championships" method="get" className="mt-2 flex w-full max-w-xl gap-2" role="search">
            <Input
              name="q"
              placeholder="Find a championship, school or zone"
              aria-label="Find a championship"
              className="h-11 border-white/40 bg-white/95 text-navy placeholder:text-slate-500"
            />
            <Button type="submit" size="lg" className="h-11 shrink-0 px-4" aria-label="Search">
              <Search className="h-4 w-4" />
            </Button>
          </form>
          {publishedCount >= PROOF_MIN && (
            <p className="text-sm font-medium text-white/80">
              {publishedCount.toLocaleString("en-KE")} championships run on Zaroda Sports across {counties.length} {counties.length === 1 ? "county" : "counties"}
            </p>
          )}
        </div>
      </section>

      {ongoingChampionships.length > 0 && (
        <section className="border-b border-border bg-surface-raised py-14">
          <div className="container">
            <h2 className="text-center text-2xl font-extrabold text-foreground">Ongoing Championships</h2>
            <p className="mx-auto mt-2 max-w-2xl text-center text-muted">
              Tap a championship below to view live results, standings, and rankings.
            </p>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {ongoingChampionships.map((c) => (
                <ChampionshipCard key={c.id} c={c} live />
              ))}
            </div>
            <SeeAll count={ongoingCount} shown={ongoingChampionships.length} href="/championships?when=ongoing" />
          </div>
        </section>
      )}

      {upcomingChampionships.length > 0 && (
        <section className="border-b border-border py-14">
          <div className="container">
            <h2 className="text-center text-2xl font-extrabold text-foreground">Upcoming Championships</h2>
            <p className="mx-auto mt-2 max-w-2xl text-center text-muted">
              Championships coming up soon - tap one to see its details.
            </p>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {upcomingChampionships.map((c) => (
                <ChampionshipCard key={c.id} c={c} />
              ))}
            </div>
            <SeeAll count={upcomingCount} shown={upcomingChampionships.length} href="/championships?when=upcoming" />
          </div>
        </section>
      )}

      <section className="container py-20">
        <h2 className="text-center text-2xl font-bold text-foreground">Free Inter School tier, pay only when you level up</h2>
        <p className="mx-auto mt-2 max-w-2xl text-center text-muted">
          Every school or organizer gets unlimited Inter School-level championships at no cost, forever. Unlock Zone through
          National with an affordable one-time Essential subscription per level.
        </p>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <FeatureCard
            icon={<Trophy className="h-6 w-6 text-primary" />}
            title="Full event lifecycle"
            description="Registration, heats, lane seeding, call-room check-in, and results capture in one place."
          />
          <FeatureCard
            icon={<Timer className="h-6 w-6 text-primary" />}
            title="Athletics & ball games"
            description="Time parsing, bib ranges, and sport-specific standings for football, basketball, rugby & more."
          />
          <FeatureCard
            icon={<Medal className="h-6 w-6 text-primary" />}
            title="Public rankings"
            description="County/regional-style standings, medal tables, and printable PDF result sheets."
          />
          <FeatureCard
            icon={<ShieldCheck className="h-6 w-6 text-primary" />}
            title="Role-based access"
            description="Tenant owners, tournament admins, scorekeepers and officials each see only what they should."
          />
        </div>
      </section>

      <TestimonialsSection testimonials={testimonials} />

      <section className="border-t border-border bg-surface-raised py-20">
        <div className="container flex flex-col items-center gap-6 text-center">
          <Users className="h-10 w-10 text-primary" />
          <h2 className="text-2xl font-bold text-foreground">Ready to run your first championship?</h2>
          <p className="max-w-xl text-muted">
            Sign up as a school or an open-tournament organizer. Your first Inter School championship is free and never
            counts against any quota.
          </p>
          <Button size="lg" asChild>
            <Link href="/signup">Create your free account</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}

function SeeAll({ count, shown, href }: { count: number; shown: number; href: string }) {
  return (
    <div className="mt-8 text-center">
      <Button variant="outline" asChild>
        <Link href={href}>{count > shown ? `See all ${count.toLocaleString("en-KE")} and search` : "Search all championships"}</Link>
      </Button>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <Card>
      <CardHeader>
        <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-md bg-navy-light/40">{icon}</div>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent />
    </Card>
  );
}
