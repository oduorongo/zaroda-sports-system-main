"use client";

import * as React from "react";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { Medal } from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LaneChip } from "@/components/ui/lane-chip";
import { FinishLineRule } from "@/components/ui/finish-line-rule";
import { PanelErrorBoundary } from "@/components/error-boundary";
import { ResultsActions } from "@/components/championship/results-actions";
import { apiGet } from "@/lib/api-client";
import { ChampionshipPicker } from "@/components/championship-picker";

interface MedalRow {
  entityId: string;
  entityName: string;
  gold: number;
  silver: number;
  bronze: number;
  total: number;
  position: number;
}

function MedalTableExplorer() {
  return <ChampionshipPicker>{(c) => <MedalTable key={c.id} championshipId={c.id} championshipName={c.name} />}</ChampionshipPicker>;
}

function MedalTable({ championshipId, championshipName }: { championshipId: string; championshipName: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["medal-table", championshipId],
    queryFn: () => apiGet<{ medalTable: MedalRow[] }>(`/api/medal-table?championshipId=${championshipId}`),
    enabled: !!championshipId,
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <ResultsActions championshipId={championshipId} championshipName={championshipName} />
      </div>

      {isLoading && <p className="text-muted">Loading medal table...</p>}

      {!isLoading && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Medal className="h-5 w-5 text-[#C99A2E]" /> Medal Table
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Institution</TableHead>
                  <TableHead>Gold</TableHead>
                  <TableHead>Silver</TableHead>
                  <TableHead>Bronze</TableHead>
                  <TableHead>Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data?.medalTable ?? []).map((row) => (
                  <TableRow key={row.entityId}>
                    <TableCell>
                      <LaneChip value={row.position} rank={row.position} />
                    </TableCell>
                    <TableCell className="font-medium">{row.entityName}</TableCell>
                    <TableCell className="font-mono tabular-nums text-[#C99A2E]">{row.gold}</TableCell>
                    <TableCell className="font-mono tabular-nums text-[#8A93A3]">{row.silver}</TableCell>
                    <TableCell className="font-mono tabular-nums text-[#A9682F]">{row.bronze}</TableCell>
                    <TableCell className="font-mono text-base font-bold tabular-nums text-primary">{row.total}</TableCell>
                  </TableRow>
                ))}
                {(data?.medalTable ?? []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted">
                      No medals recorded yet for this championship.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function MedalTablePage() {
  return (
    <div>
      <section className="relative flex h-56 items-end overflow-hidden sm:h-64">
        <Image src="/images/hero.png" alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(100deg,#0A1633,rgba(10,22,51,0.7),rgba(10,22,51,0.35))]" />
        <div className="container relative pb-8">
          <h1 className="font-heading text-3xl font-extrabold text-white sm:text-4xl">Medal Table</h1>
          <p className="mt-2 max-w-xl text-white/80">Gold, silver, and bronze counts by institution.</p>
        </div>
        <FinishLineRule className="absolute inset-x-0 bottom-0" />
      </section>

      <div className="container py-16">
        <PanelErrorBoundary fallbackTitle="Medal table failed to load">
          <MedalTableExplorer />
        </PanelErrorBoundary>
      </div>
    </div>
  );
}
