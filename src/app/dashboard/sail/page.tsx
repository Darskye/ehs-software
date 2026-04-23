import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";

export default async function SailPortfolio({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status = "open" } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("sail_items")
    .select(
      "id, title, category, priority, status, due_date, assigned_to_name, site:sites(name), org:organizations(name)",
    )
    .order("due_date", { ascending: true, nullsFirst: false })
    .limit(200);

  if (status === "open") {
    query = query.in("status", ["open", "in_progress"]);
  } else if (status === "closed") {
    query = query.in("status", ["closed", "verified"]);
  }

  const { data: items } = await query;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">SAIL items</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Corrective actions across all clients.
          </p>
        </div>
        <div className="flex gap-1 text-xs">
          <TabLink href="/dashboard/sail?status=open" active={status === "open"}>
            Open
          </TabLink>
          <TabLink href="/dashboard/sail?status=closed" active={status === "closed"}>
            Closed
          </TabLink>
          <TabLink href="/dashboard/sail?status=all" active={status === "all"}>
            All
          </TabLink>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
        {items && items.length > 0 ? (
          <table className="min-w-full divide-y divide-zinc-200 text-sm">
            <thead className="bg-zinc-50">
              <tr>
                <Th>Title</Th>
                <Th>Client / Site</Th>
                <Th>Category</Th>
                <Th>Priority</Th>
                <Th>Due</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {items.map((s) => {
                const site = Array.isArray(s.site) ? s.site[0] : s.site;
                const org = Array.isArray(s.org) ? s.org[0] : s.org;
                return (
                  <tr key={s.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-2 text-zinc-900">{s.title}</td>
                    <td className="px-4 py-2 text-zinc-700">
                      {org?.name ?? "—"}
                      {site?.name && (
                        <span className="text-zinc-400"> · {site.name}</span>
                      )}
                    </td>
                    <td className="px-4 py-2 text-zinc-700">{s.category ?? "—"}</td>
                    <td className="px-4 py-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-xs ${priorityColor(
                          s.priority,
                        )}`}
                      >
                        {s.priority}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-zinc-700">
                      {formatDate(s.due_date) || "—"}
                    </td>
                    <td className="px-4 py-2 text-zinc-700">
                      {s.status.replace("_", " ")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="px-6 py-10 text-center text-sm text-zinc-500">
            No SAIL items match this filter.
          </div>
        )}
      </div>
    </div>
  );
}

function TabLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      className={`rounded-md px-2.5 py-1 ${
        active ? "bg-zinc-900 text-white" : "bg-white text-zinc-700 border border-zinc-200"
      }`}
    >
      {children}
    </a>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
      {children}
    </th>
  );
}

function priorityColor(p: string) {
  if (p === "critical") return "bg-red-100 text-red-800";
  if (p === "high") return "bg-orange-100 text-orange-800";
  if (p === "medium") return "bg-amber-100 text-amber-800";
  return "bg-zinc-100 text-zinc-700";
}
