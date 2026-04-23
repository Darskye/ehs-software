import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createSite } from "../actions";

export default async function ClientDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: org } = await supabase
    .from("organizations")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!org) notFound();

  const [{ data: sites }, { count: openSail }] = await Promise.all([
    supabase
      .from("sites")
      .select("id, name, city, state, visit_frequency")
      .eq("organization_id", id)
      .order("name"),
    supabase
      .from("sail_items")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", id)
      .in("status", ["open", "in_progress"]),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/dashboard/clients"
          className="text-xs text-zinc-500 hover:text-zinc-900"
        >
          ← All clients
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-900">{org.name}</h1>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-zinc-500">
          {org.industry && <span>{org.industry}</span>}
          {org.naics_code && <span>NAICS {org.naics_code}</span>}
          {org.subscription_tier && <span>{org.subscription_tier}</span>}
          {(org.city || org.state) && (
            <span>{[org.city, org.state].filter(Boolean).join(", ")}</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Sites" value={sites?.length ?? 0} />
        <Stat label="Open SAIL items" value={openSail ?? 0} />
        <Stat label="Primary contact" value={org.primary_contact_name ?? "—"} />
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-medium text-zinc-900">Sites</h2>
        </div>

        <details className="mb-4 rounded-lg border border-zinc-200 bg-white p-4">
          <summary className="cursor-pointer text-sm font-medium text-zinc-900">
            + New site
          </summary>
          <form action={createSite} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input type="hidden" name="organization_id" value={org.id} />
            <Field name="name" label="Site name" required />
            <Field name="visit_frequency" label="Visit frequency (monthly/quarterly/…)" />
            <Field name="address" label="Address" />
            <Field name="city" label="City" />
            <Field name="state" label="State" />
            <Field name="zip" label="ZIP" />
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-800"
              >
                Create site
              </button>
            </div>
          </form>
        </details>

        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
          {sites && sites.length > 0 ? (
            <table className="min-w-full divide-y divide-zinc-200 text-sm">
              <thead className="bg-zinc-50">
                <tr>
                  <Th>Site</Th>
                  <Th>Location</Th>
                  <Th>Visit frequency</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {sites.map((s) => (
                  <tr key={s.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-2">
                      <Link
                        href={`/dashboard/clients/${org.id}/sites/${s.id}`}
                        className="font-medium text-zinc-900 hover:underline"
                      >
                        {s.name}
                      </Link>
                    </td>
                    <td className="px-4 py-2 text-zinc-700">
                      {[s.city, s.state].filter(Boolean).join(", ") || "—"}
                    </td>
                    <td className="px-4 py-2 text-zinc-700">
                      {s.visit_frequency ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="px-6 py-10 text-center text-sm text-zinc-500">
              No sites yet.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4">
      <div className="text-xs uppercase tracking-wide text-zinc-500">{label}</div>
      <div className="mt-1 truncate text-lg font-semibold text-zinc-900">{value}</div>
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

function Field({
  name,
  label,
  required,
}: {
  name: string;
  label: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-zinc-700">{label}</label>
      <input
        name={name}
        required={required}
        className="mt-1 block w-full rounded-md border border-zinc-300 px-2 py-1.5 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
      />
    </div>
  );
}
