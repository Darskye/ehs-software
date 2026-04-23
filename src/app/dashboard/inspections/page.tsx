import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";

export default async function InspectionsIndex() {
  const supabase = await createClient();
  const { data: inspections } = await supabase
    .from("inspections")
    .select("id, type, visit_date, status, report_number, site:sites(name), org:organizations(name)")
    .order("visit_date", { ascending: false })
    .limit(100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900">Inspections</h1>
        <p className="mt-1 text-sm text-zinc-500">
          All site visits across your portfolio (most recent 100).
        </p>
      </div>
      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
        {inspections && inspections.length > 0 ? (
          <table className="min-w-full divide-y divide-zinc-200 text-sm">
            <thead className="bg-zinc-50">
              <tr>
                <Th>Date</Th>
                <Th>Report #</Th>
                <Th>Client</Th>
                <Th>Site</Th>
                <Th>Type</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {inspections.map((i) => {
                const site = Array.isArray(i.site) ? i.site[0] : i.site;
                const org = Array.isArray(i.org) ? i.org[0] : i.org;
                return (
                  <tr key={i.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-2">
                      <Link
                        href={`/dashboard/inspections/${i.id}`}
                        className="font-medium text-zinc-900 hover:underline"
                      >
                        {formatDate(i.visit_date)}
                      </Link>
                    </td>
                    <td className="px-4 py-2 text-zinc-700">
                      {i.report_number ?? "—"}
                    </td>
                    <td className="px-4 py-2 text-zinc-700">{org?.name ?? "—"}</td>
                    <td className="px-4 py-2 text-zinc-700">{site?.name ?? "—"}</td>
                    <td className="px-4 py-2 text-zinc-700">
                      {labelForType(i.type)}
                    </td>
                    <td className="px-4 py-2 text-zinc-700">
                      {i.status.replace("_", " ")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="px-6 py-10 text-center text-sm text-zinc-500">
            No inspections yet.
          </div>
        )}
      </div>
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
