import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { startInspection } from "./actions";

export default async function SiteDetail({
  params,
}: {
  params: Promise<{ id: string; siteId: string }>;
}) {
  const { id, siteId } = await params;
  const supabase = await createClient();

  const { data: site } = await supabase
    .from("sites")
    .select("*, org:organizations(id, name)")
    .eq("id", siteId)
    .maybeSingle();

  if (!site) notFound();

  const [{ data: inspections }, { data: openSail }] = await Promise.all([
    supabase
      .from("inspections")
      .select("id, type, visit_date, status, report_number")
      .eq("site_id", siteId)
      .order("visit_date", { ascending: false })
      .limit(20),
    supabase
      .from("sail_items")
      .select("id, title, priority, status, due_date, category")
      .eq("site_id", siteId)
      .in("status", ["open", "in_progress"])
      .order("due_date", { ascending: true, nullsFirst: false }),
  ]);

  const org = Array.isArray(site.org) ? site.org[0] : site.org;

  return (
    <div className="space-y-8">
      <div>
        <Link
          href={`/dashboard/clients/${id}`}
          className="text-xs text-zinc-500 hover:text-zinc-900"
        >
          ← {org?.name ?? "Client"}
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-900">{site.name}</h1>
        <div className="mt-1 text-sm text-zinc-500">
          {[site.address, site.city, site.state, site.zip].filter(Boolean).join(", ")}
        </div>
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-medium text-zinc-900">Site visits</h2>
          <form action={startInspection}>
            <input type="hidden" name="site_id" value={site.id} />
            <input type="hidden" name="organization_id" value={site.organization_id} />
            <button
              type="submit"
              className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-800"
            >
              + Start H&S site visit
            </button>
          </form>
        </div>
        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
          {inspections && inspections.length > 0 ? (
            <table className="min-w-full divide-y divide-zinc-200 text-sm">
              <thead className="bg-zinc-50">
                <tr>
                  <Th>Date</Th>
                  <Th>Report #</Th>
                  <Th>Type</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {inspections.map((i) => (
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
                    <td className="px-4 py-2 text-zinc-700">
                      {labelForType(i.type)}
                    </td>
                    <td className="px-4 py-2 text-zinc-700">
                      {i.status.replace("_", " ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="px-6 py-8 text-center text-sm text-zinc-500">
              No visits yet.
            </div>
          )}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-medium text-zinc-900">Open SAIL items</h2>
        </div>
        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
          {openSail && openSail.length > 0 ? (
            <table className="min-w-full divide-y divide-zinc-200 text-sm">
              <thead className="bg-zinc-50">
                <tr>
                  <Th>Title</Th>
                  <Th>Category</Th>
                  <Th>Priority</Th>
                  <Th>Due</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {openSail.map((s) => (
                  <tr key={s.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-2 text-zinc-900">{s.title}</td>
                    <td className="px-4 py-2 text-zinc-700">{s.category ?? "—"}</td>
                    <td className="px-4 py-2">
                      <PriorityBadge priority={s.priority} />
                    </td>
                    <td className="px-4 py-2 text-zinc-700">
                      {formatDate(s.due_date) || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="px-6 py-8 text-center text-sm text-zinc-500">
              No open SAIL items.
            </div>
          )}
        </div>
      </section>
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

function PriorityBadge({ priority }: { priority: string }) {
  const color =
    priority === "critical"
      ? "bg-red-100 text-red-800"
      : priority === "high"
        ? "bg-orange-100 text-orange-800"
        : priority === "medium"
          ? "bg-amber-100 text-amber-800"
          : "bg-zinc-100 text-zinc-700";
  return (
    <span className={`inline-flex rounded px-2 py-0.5 text-xs ${color}`}>
      {priority}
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
