import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";

export default async function DashboardOverview() {
  const supabase = await createClient();

  const [{ count: clientCount }, { count: siteCount }, { count: openSail }, { data: recent }] =
    await Promise.all([
      supabase
        .from("organizations")
        .select("id", { count: "exact", head: true })
        .eq("type", "client"),
      supabase.from("sites").select("id", { count: "exact", head: true }),
      supabase
        .from("sail_items")
        .select("id", { count: "exact", head: true })
        .in("status", ["open", "in_progress"]),
      supabase
        .from("inspections")
        .select("id, visit_date, type, status, site:sites(name), org:organizations(name)")
        .order("visit_date", { ascending: false })
        .limit(5),
    ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900">Overview</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Portfolio status across all assigned clients.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Client organizations" value={clientCount ?? 0} />
        <Stat label="Sites" value={siteCount ?? 0} />
        <Stat label="Open SAIL items" value={openSail ?? 0} />
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-medium text-zinc-900">Recent inspections</h2>
          <Link
            href="/dashboard/inspections"
            className="text-xs text-zinc-600 hover:text-zinc-900"
          >
            View all →
          </Link>
        </div>
        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
          {recent && recent.length > 0 ? (
            <table className="min-w-full divide-y divide-zinc-200 text-sm">
              <thead className="bg-zinc-50">
                <tr>
                  <Th>Date</Th>
                  <Th>Client</Th>
                  <Th>Site</Th>
                  <Th>Type</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {recent.map((r) => {
                  const site = Array.isArray(r.site) ? r.site[0] : r.site;
                  const org = Array.isArray(r.org) ? r.org[0] : r.org;
                  return (
                    <tr key={r.id}>
                      <Td>{formatDate(r.visit_date)}</Td>
                      <Td>{org?.name ?? "—"}</Td>
                      <Td>{site?.name ?? "—"}</Td>
                      <Td>{labelForType(r.type)}</Td>
                      <Td>
                        <StatusBadge status={r.status} />
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="px-6 py-10 text-center text-sm text-zinc-500">
              No inspections yet. Create one from a site page.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4">
      <div className="text-xs uppercase tracking-wide text-zinc-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-zinc-900">{value}</div>
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
      {children}
    </th>
  );
}

function Td({ children }: { children: React.ReactNode }) {
  return <td className="px-4 py-2 text-zinc-700">{children}</td>;
}

function StatusBadge({ status }: { status: string }) {
  const color =
    status === "final"
      ? "bg-emerald-100 text-emerald-800"
      : status === "in_review"
        ? "bg-amber-100 text-amber-800"
        : "bg-zinc-100 text-zinc-700";
  return (
    <span className={`inline-flex rounded px-2 py-0.5 text-xs ${color}`}>
      {status.replace("_", " ")}
    </span>
  );
}

function labelForType(t: string) {
  switch (t) {
    case "hs_site_visit":
      return "H&S Site Visit";
    case "environmental":
      return "Environmental";
    case "compliance_assessment":
      return "Compliance Assessment";
    default:
      return t;
  }
}
