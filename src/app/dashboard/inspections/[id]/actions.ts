"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const SECTION_FIELDS = new Set([
  "facility_inspection",
  "injury_incident_review",
  "employee_training",
  "safety_committee",
  "ehs_programs",
  "other_activities",
  "environmental",
  "industrial_hygiene",
  "site_priorities",
  "follow_up_items",
]);

function nullable(v: FormDataEntryValue | null): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" ? null : t;
}

export async function updateInspectionSection(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const field = String(formData.get("field") ?? "");
  if (!id || !SECTION_FIELDS.has(field)) {
    redirect(`/dashboard/inspections/${id}?error=bad_field`);
  }

  const section: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    if (key === "id" || key === "field") continue;
    if (typeof value === "string") {
      section[key] = value;
    }
  }
  // Any unchecked checkbox won't be in formData — normalize known booleans.
  for (const boolKey of ["training_completed", "meeting_held"]) {
    if (Object.prototype.hasOwnProperty.call(section, boolKey)) {
      section[boolKey] = section[boolKey] === "on" || section[boolKey] === "true";
    }
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("inspections")
    .update({ [field]: section })
    .eq("id", id);

  if (error) {
    redirect(`/dashboard/inspections/${id}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(`/dashboard/inspections/${id}`);
}

export async function finalizeInspection(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/dashboard");

  const supabase = await createClient();
  const { error } = await supabase
    .from("inspections")
    .update({ status: "final", finalized_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    redirect(`/dashboard/inspections/${id}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(`/dashboard/inspections/${id}`);
  redirect(`/dashboard/inspections/${id}`);
}

export async function addSailItem(formData: FormData) {
  const inspection_id = nullable(formData.get("inspection_id"));
  const site_id = nullable(formData.get("site_id"));
  const organization_id = nullable(formData.get("organization_id"));
  const title = nullable(formData.get("title"));
  if (!inspection_id || !site_id || !organization_id || !title) {
    redirect(`/dashboard/inspections/${inspection_id ?? ""}?error=missing`);
  }

  const supabase = await createClient();
  const { error } = await supabase.from("sail_items").insert({
    created_inspection_id: inspection_id,
    site_id,
    organization_id,
    title,
    description: nullable(formData.get("description")),
    category: nullable(formData.get("category")),
    priority: (nullable(formData.get("priority")) ?? "medium") as
      | "low"
      | "medium"
      | "high"
      | "critical",
    assigned_to_name: nullable(formData.get("assigned_to_name")),
    due_date: nullable(formData.get("due_date")),
    regulatory_reference: nullable(formData.get("regulatory_reference")),
    status: "open",
  });

  if (error) {
    redirect(
      `/dashboard/inspections/${inspection_id}?error=${encodeURIComponent(error.message)}`,
    );
  }

  revalidatePath(`/dashboard/inspections/${inspection_id}`);
}

export async function closeSailItem(formData: FormData) {
  const id = nullable(formData.get("id"));
  const inspection_id = nullable(formData.get("inspection_id"));
  if (!id) redirect(`/dashboard/inspections/${inspection_id ?? ""}`);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase
    .from("sail_items")
    .update({
      status: "closed",
      closure_notes: nullable(formData.get("closure_notes")),
      closed_at: new Date().toISOString(),
      closed_by: user?.id ?? null,
    })
    .eq("id", id);

  if (error) {
    redirect(
      `/dashboard/inspections/${inspection_id}?error=${encodeURIComponent(error.message)}`,
    );
  }

  if (inspection_id) {
    revalidatePath(`/dashboard/inspections/${inspection_id}`);
  }
}
