// Database types mirroring supabase/migrations/0001_initial_schema.sql
// Generate real types later via: npx supabase gen types typescript --linked > src/lib/types/database.ts

export type UserRole = "usc_admin" | "usc_advisor" | "client_admin" | "client_user";
export type OrgType = "usc" | "client";
export type InspectionType = "hs_site_visit" | "environmental" | "compliance_assessment";
export type InspectionStatus = "draft" | "in_review" | "final";
export type SailPriority = "low" | "medium" | "high" | "critical";
export type SailStatus = "open" | "in_progress" | "closed" | "verified";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Organization {
  id: string;
  name: string;
  type: OrgType;
  industry: string | null;
  naics_code: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  primary_contact_name: string | null;
  primary_contact_email: string | null;
  primary_contact_phone: string | null;
  subscription_tier: string | null;
  created_at: string;
  updated_at: string;
}

export interface Site {
  id: string;
  organization_id: string;
  name: string;
  address: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  visit_frequency: string | null;
  created_at: string;
  updated_at: string;
}

export interface Inspection {
  id: string;
  organization_id: string;
  site_id: string;
  type: InspectionType;
  report_number: string | null;
  visit_date: string;
  completed_by: string | null;
  assisted_by: string | null;
  status: InspectionStatus;
  facility_inspection: Record<string, unknown>;
  injury_incident_review: Record<string, unknown>;
  employee_training: Record<string, unknown>;
  safety_committee: Record<string, unknown>;
  ehs_programs: Record<string, unknown>;
  other_activities: Record<string, unknown>;
  environmental: Record<string, unknown>;
  industrial_hygiene: Record<string, unknown>;
  site_priorities: Record<string, unknown>;
  follow_up_items: Record<string, unknown>;
  psa_contact_verified: boolean;
  finalized_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SailItem {
  id: string;
  organization_id: string;
  site_id: string;
  created_inspection_id: string | null;
  title: string;
  description: string | null;
  category: string | null;
  priority: SailPriority;
  assigned_to: string | null;
  assigned_to_name: string | null;
  due_date: string | null;
  status: SailStatus;
  closed_at: string | null;
  closed_by: string | null;
  closure_notes: string | null;
  regulatory_reference: string | null;
  created_at: string;
  updated_at: string;
}
