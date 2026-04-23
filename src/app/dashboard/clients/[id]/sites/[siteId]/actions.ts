"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function genReportNumber() {
  // REP-yymmdd-XXXX (random)
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(-2)}${String(d.getMonth() + 1).padStart(
    2,
    "0",
  )}${String(d.getDate()).padStart(2, "0")}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `REP-${ymd}-${rand}`;
}

export async function startInspection(formData: FormData) {
  const site_id = String(formData.get("site_id") ?? "");
  const organization_id = String(formData.get("organization_id") ?? "");
  if (!site_id || !organization_id) redirect("/dashboard");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const today = new Date().toISOString().slice(0, 10);

  const { data, error } = await supabase
    .from("inspections")
    .insert({
      site_id,
      organization_id,
      type: "hs_site_visit",
      report_number: genReportNumber(),
      visit_date: today,
      completed_by: user?.id ?? null,
      status: "draft",
    })
    .select("id")
    .single();

  if (error || !data) {
    redirect(
      `/dashboard/clients/${organization_id}/sites/${site_id}?error=${encodeURIComponent(
        error?.message ?? "insert_failed",
      )}`,
    );
  }

  redirect(`/dashboard/inspections/${data.id}`);
}
