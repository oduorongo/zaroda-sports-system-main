import Link from "next/link";
import { MapPin, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, LEVEL_LABELS } from "@/lib/utils";
import type { Level, SchoolLevel } from "@prisma/client";

export interface ChampionshipCardData {
  id: string;
  name: string;
  level: Level;
  schoolLevel: SchoolLevel;
  location: string;
  county: string;
  startDate: Date;
  endDate: Date;
  tenant: { organizationName: string };
}

export function ChampionshipCard({ c, live }: { c: ChampionshipCardData; live?: boolean }) {
  return (
    <Link href={`/championship/${c.id}`}>
      <Card className={`h-full border-2 transition-colors ${live ? "border-primary/40 hover:border-primary" : "border-accent/40 hover:border-accent"}`}>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <Badge variant="secondary">{LEVEL_LABELS[c.level]}</Badge>
            <Badge variant="outline">{c.schoolLevel.replace("_", " ")}</Badge>
          </div>
          <CardTitle className="mt-2 font-extrabold">{c.name}</CardTitle>
          <CardDescription className="font-semibold">{c.tenant.organizationName}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm font-medium text-foreground">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0" /> {c.location}, {c.county}
          </p>
          <p className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0" /> {formatDate(c.startDate)} - {formatDate(c.endDate)}
          </p>
        </CardContent>
      </Card>
    </Link>
  );
}
