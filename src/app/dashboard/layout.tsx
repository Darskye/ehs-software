import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../login/actions";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email, role")
    .eq("id", user.id)
    .maybeSingle();

  const displayName = profile?.full_name ?? profile?.email ?? user.email ?? "";
  const isUsc = profile?.role === "usc_admin" || profile?.role === "usc_advisor";

  return (
    <div className="flex min-h-screen flex-1 bg-zinc-50">
      <aside className="hidden w-56 shrink-0 border-r border-zinc-200 bg-white md:flex md:flex-col">
        <div className="px-4 py-5">
          <div className="text-sm font-semibold text-zinc-900">EHS Platform</div>
          <div className="mt-0.5 text-xs text-zinc-500">US Compliance</div>
        </div>
        <nav className="flex-1 space-y-0.5 px-2 pb-4 text-sm">
          <NavLink href="/dashboard" label="Overview" />
          <NavLink href="/dashboard/clients" label="Clients" />
          <NavLink href="/dashboard/sail" label="SAIL items" />
          <NavLink href="/dashboard/inspections" label="Inspections" />
        </nav>
        <div className="border-t border-zinc-200 p-3">
          <div className="truncate text-xs text-zinc-500">{displayName}</div>
          <div className="truncate text-[11px] text-zinc-400">
            {profile?.role ?? "no role"}
          </div>
          <form action={signOut}>
            <button
              type="submit"
              className="mt-2 w-full rounded-md border border-zinc-200 px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-50"
            >
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <main className="flex-1 overflow-x-hidden">
        {!isUsc && (
          <div className="border-b border-amber-200 bg-amber-50 px-6 py-2 text-xs text-amber-900">
            Signed in as a client user — write actions require USC staff role.
          </div>
        )}
        <div className="px-6 py-6 md:px-10 md:py-8">{children}</div>
      </main>
    </div>
  );
}

function NavLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="block rounded-md px-3 py-1.5 text-zinc-700 hover:bg-zinc-100"
    >
      {label}
    </Link>
  );
}
