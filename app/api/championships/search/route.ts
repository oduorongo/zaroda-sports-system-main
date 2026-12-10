import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { championshipOrder, championshipWhere, parseFilters } from "@/lib/championship-search";

export const dynamic = "force-dynamic";

const PICKER_PAGE = 20;

/**
 * Public championship search for the Rankings and Medal Table pickers. Published championships only,
 * whoever asks. `id` fetches one championship (a shared link); otherwise the same filters as /championships.
 */
export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const select = {
    id: true, name: true, level: true, schoolLevel: true, location: true, county: true, startDate: true, endDate: true,
    tenant: { select: { organizationName: true } },
  } as const;
  if (params.id) {
    const one = await prisma.championship.findFirst({ where: { id: params.id, isPublished: true }, select });
    return NextResponse.json({ championships: one ? [one] : [], total: one ? 1 : 0 });
  }
  const f = parseFilters(params);
  const where = championshipWhere(f);
  const [total, championships] = await Promise.all([
    prisma.championship.count({ where }),
    prisma.championship.findMany({
      where,
      orderBy: championshipOrder(f),
      skip: (f.page - 1) * PICKER_PAGE,
      take: PICKER_PAGE,
      select,
    }),
  ]);
  return NextResponse.json({ championships, total, pageSize: PICKER_PAGE });
}
