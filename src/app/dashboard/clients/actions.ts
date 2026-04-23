"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function str(fd: FormData, k: string) {
  const v = fd.get(k);
  return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
}

export async function createClientOrg(formData: FormData) {
  const name = str(formData, "name");
  if (!name) redirect("/dashboard/clients?error=name_required");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organizations")
    .insert({
      name,
      type: "client",
      industry: str(formData, "industry"),
      naics_code: str(formData, "naics_code"),
      city: str(formData, "city"),
      state: str(formData, "state"),
      subscription_tier: str(formData, "subscription_tier"),
      primary_contact_name: str(formData, "primary_contact_name"),
      primary_contact_email: str(formData, "primary_contact_email"),
    })
    .select("id")
    .single();

  if (error) {
    redirect(`/dashboard/clients?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/dashboard/clients");
  redirect(`/dashboard/clients/${data!.id}`);
}

export async function createSite(formData: FormData) {
  const organization_id = str(formData, "organization_id");
  const name = str(formData, "name");
  if (!organization_id || !name) {
    redirect(`/dashboard/clients/${organization_id ?? ""}?error=missing`);
  }

  const supabase = await createClient();
  const { error } = await supabase.from("sites").insert({
    organization_id,
    name,
    address: str(formData, "address"),
    city: str(formData, "city"),
    state: str(formData, "state"),
    zip: str(formData, "zip"),
    visit_frequency: str(formData, "visit_frequency"),
  });

  if (error) {
    redirect(
      `/dashboard/clients/${organization_id}?error=${encodeURIComponent(error.message)}`,
    );
  }

  revalidatePath(`/dashboard/clients/${organization_id}`);
  redirect(`/dashboard/clients/${organization_id}`);
}
