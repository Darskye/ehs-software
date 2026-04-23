import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createClientOrg } from "./actions";

export default async function ClientsPage() {
  const supabase = await createClient();
  const { data: orgs } = await supabase
    .from("organizations")
    .select("id, name, industry, city, state, subscription_tier")
    .eq("type", "client")
    .order("name");

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">Clients</h1>
          <p className="mt-1 text-sm text-zinc-500">
            All client organizations in your portfolio.
          </p>
        </div>
      </div>

      <details className="rounded-lg border border-zinc-200 bg-white p-4">
        <summary className="cursor-pointer text-sm font-medium text-zinc-900">
          + New client
        </summary>
        <form action={createClientOrg} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field name="name" label="Client name" required />
          <Field name="industry" label="Industry" />
          <Field name="naics_code" label="NAICS code" />
          <Field name="subscription_tier" label="Subscription tier" />
          <Field name="city" label="City" />
          <Field name="state" label="State" />
          <Field name="primary_contact_name" label="Primary contact" />
          <Field name="primary_contact_email" label="Contact email" type="email" />
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-800"
            >
              Create client
            </button>
          </div>
        </form>
      </details>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
        {orgs && orgs.length > 0 ? (
          <table className="min-w-full divide-y divide-zinc-200 text-sm">
            <thead className="bg-zinc-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Name
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Industry
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Location
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
                  Tier
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {orgs.map((o) => (
                <tr key={o.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-2">
                    <Link
                      href={`/dashboard/clients/${o.id}`}
                      className="font-medium text-zinc-900 hover:underline"
                    >
                      {o.name}
                    </Link>
                  </td>
                  <td className="px-4 py-2 text-zinc-700">{o.industry ?? "—"}</td>
                  <td className="px-4 py-2 text-zinc-700">
                    {[o.city, o.state].filter(Boolean).join(", ") || "—"}
                  </td>
                  <td className="px-4 py-2 text-zinc-700">
                    {o.subscription_tier ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="px-6 py-10 text-center text-sm text-zinc-500">
            No clients yet. Add one above.
          </div>
        )}
      </div>
    </div>
  );
}

function Field({
  name,
  label,
  type = "text",
  required,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-zinc-700">{label}</label>
      <input
        name={name}
        type={type}
        required={required}
        className="mt-1 block w-full rounded-md border border-zinc-300 px-2 py-1.5 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
      />
    </div>
  );
}
