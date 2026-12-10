"use client";

import * as React from "react";
import Image from "next/image";
import { FinishLineRule } from "@/components/ui/finish-line-rule";
import { PanelErrorBoundary } from "@/components/error-boundary";
import { StandingsPanel } from "@/components/championship/standings-panel";
import { ChampionshipPicker } from "@/components/championship-picker";

function RankingsExplorer() {
  return (
    <ChampionshipPicker>
      {(c) => <StandingsPanel key={c.id} championshipId={c.id} championshipName={c.name} />}
    </ChampionshipPicker>
  );
}

export default function RankingsPage() {
  return (
    <div className="relative">
      <div className="fixed inset-0 -z-10">
        <Image src="/images/team-bg.png" alt="" fill priority sizes="100vw" className="object-cover object-top" />
        <div className="absolute inset-0 bg-[#0A1633]/85" />
      </div>

      <section className="relative flex h-56 items-end overflow-hidden sm:h-64">
        <div className="container relative pb-8">
          <h1 className="font-heading text-3xl font-extrabold text-white sm:text-4xl">Rankings</h1>
          <p className="mt-2 max-w-xl text-white/80">County/regional-style standings, filterable by school level.</p>
        </div>
        <FinishLineRule className="absolute inset-x-0 bottom-0" />
      </section>

      <div className="container py-16">
        <div className="rounded-xl border border-white/10 bg-background/95 p-6 shadow-2xl backdrop-blur-xs sm:p-8">
          <PanelErrorBoundary fallbackTitle="Rankings failed to load">
            <RankingsExplorer />
          </PanelErrorBoundary>
        </div>
      </div>
    </div>
  );
}
