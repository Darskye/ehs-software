import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import {
  addSailItem,
  closeSailItem,
  finalizeInspection,
  updateInspectionSection,
} from "./actions";

export default async function InspectionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: inspection } = await supabase
    .from("inspections")
    .select("*, site:sites(id, name, organization_id), org:organizations(id, name)")
    .eq("id", id)
    .maybeSingle();

  if (!inspection) notFound();

  const { data: sailItems } = await supabase
    .from("sail_items")
    .select("id, title, description, category, priority, status, due_date, assigned_to_name, closure_notes")
    .eq("created_inspection_id", id)
    .order("created_at", { ascending: true });

  const site = Array.isArray(inspection.site) ? inspection.site[0] : inspection.site;
  const org = Array.isArray(inspection.org) ? inspection.org[0] : inspection.org;
  const readonly = inspection.status === "final";

  return (
    <div className="space-y-8">
      <div>
        <Link
          href={`/dashboard/clients/${org?.id}/sites/${site?.id}`}
          className="text-xs text-zinc-500 hover:text-zinc-900"
        >
          ← {site?.name}
        </Link>
        <div className="mt-2 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-zinc-900">
              H&S Site Visit — {formatDate(inspection.visit_date)}
            </h1>
            <div className="mt-1 text-sm text-zinc-500">
              {org?.name} · {inspection.report_number} ·{" "}
              <span className="font-medium">{inspection.status.replace("_", " ")}</span>
            </div>
          </div>
          {!readonly && (
            <form action={finalizeInspection}>
              <input type="hidden" name="id" value={inspection.id} />
              <button
                type="submit"
                className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-800 hover:bg-emerald-100"
              >
                Finalize
              </button>
            </form>
          )}
        </div>
      </div>

      <Section
        inspectionId={inspection.id}
        field="facility_inspection"
        title="Facility Inspection"
        data={inspection.facility_inspection}
        readonly={readonly}
      />
      <Section
        inspectionId={inspection.id}
        field="injury_incident_review"
        title="Injury & Incident Review"
        data={inspection.injury_incident_review}
        readonly={readonly}
        extraFields={[
          {
            name: "recordable_ytd",
            label: "Recordable injuries YTD",
            type: "number",
          },
        ]}
      />
      <Section
        inspectionId={inspection.id}
        field="employee_training"
        title="Employee Training"
        data={inspection.employee_training}
        readonly={readonly}
        extraFields={[
          {
            name: "training_completed",
            label: "Training completed during visit?",
            type: "checkbox",
          },
          { name: "topic", label: "Topic" },
        ]}
      />
      <Section
        inspectionId={inspection.id}
        field="safety_committee"
        title="Safety Committee / ERT"
        data={inspection.safety_committee}
        readonly={readonly}
        extraFields={[
          { name: "meeting_held", label: "Meeting held?", type: "checkbox" },
          { name: "topics", label: "Topics discussed" },
        ]}
      />
      <Section
        inspectionId={inspection.id}
        field="ehs_programs"
        title="EHS Programs, Activities & Support"
        data={inspection.ehs_programs}
        readonly={readonly}
      />
      <Section
        inspectionId={inspection.id}
        field="environmental"
        title="Environmental"
        data={inspection.environmental}
        readonly={readonly}
      />
      <Section
        inspectionId={inspection.id}
        field="industrial_hygiene"
        title="Industrial Hygiene"
        data={inspection.industrial_hygiene}
        readonly={readonly}
      />
      <Section
        inspectionId={inspection.id}
        field="site_priorities"
        title="EHS Site Priorities"
        data={inspection.site_priorities}
        readonly={readonly}
        extraFields={[
          { name: "priority_1", label: "Priority 1" },
          { name: "priority_2", label: "Priority 2" },
        ]}
      />

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-medium text-zinc-900">
            SAIL items from this visit
          </h2>
        </div>

        {!readonly && (
          <details className="mb-4 rounded-lg border border-zinc-200 bg-white p-4">
            <summary className="cursor-pointer text-sm font-medium text-zinc-900">
              + Add SAIL item
            </summary>
            <form
              action={addSailItem}
              className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              <input type="hidden" name="inspection_id" value={inspection.id} />
              <input type="hidden" name="site_id" value={inspection.site_id} />
              <input
                type="hidden"
                name="organization_id"
                value={inspection.organization_id}
              />
              <div className="sm:col-span-2">
                <Label>Title</Label>
                <input
                  name="title"
                  required
                  className="input"
                />
              </div>
              <div className="sm:col-span-2">
                <Label>Description</Label>
                <textarea name="description" rows={3} className="input" />
              </div>
              <div>
                <Label>Category</Label>
                <input name="category" className="input" placeholder="e.g., PPE, LOTO" />
              </div>
              <div>
                <Label>Priority</Label>
                <select name="priority" defaultValue="medium" className="input">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div>
                <Label>Assigned to (name)</Label>
                <input name="assigned_to_name" className="input" />
              </div>
              <div>
                <Label>Due date</Label>
                <input name="due_date" type="date" className="input" />
              </div>
              <div className="sm:col-span-2">
                <Label>Regulatory reference</Label>
                <input
                  name="regulatory_reference"
                  className="input"
                  placeholder="e.g., 29 CFR 1910.147"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-800"
                >
                  Add SAIL item
                </button>
              </div>
            </form>
          </details>
        )}

        <div className="space-y-3">
          {sailItems && sailItems.length > 0 ? (
            sailItems.map((s) => (
              <div
                key={s.id}
                className="rounded-lg border border-zinc-200 bg-white p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-zinc-900">{s.title}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-xs ${priorityColor(
                          s.priority,
                        )}`}
                      >
                        {s.priority}
                      </span>
                      <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs text-zinc-700">
                        {s.status.replace("_", " ")}
                      </span>
                    </div>
                    {s.description && (
                      <p className="mt-1 text-sm text-zinc-600">{s.description}</p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-x-4 text-xs text-zinc-500">
                      {s.category && <span>{s.category}</span>}
                      {s.assigned_to_name && <span>@ {s.assigned_to_name}</span>}
                      {s.due_date && <span>due {formatDate(s.due_date)}</span>}
                    </div>
                    {s.closure_notes && (
                      <p className="mt-2 text-xs italic text-zinc-500">
                        Closed: {s.closure_notes}
                      </p>
                    )}
                  </div>
                  {s.status !== "closed" && s.status !== "verified" && (
                    <form action={closeSailItem}>
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="inspection_id" value={inspection.id} />
                      <input
                        name="closure_notes"
                        placeholder="Closure notes"
                        className="mr-2 rounded-md border border-zinc-300 px-2 py-1 text-xs"
                      />
                      <button className="rounded-md border border-zinc-300 px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-50">
                        Close
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-lg border border-dashed border-zinc-200 bg-white px-4 py-8 text-center text-sm text-zinc-500">
              No SAIL items yet for this visit.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function Section({
  inspectionId,
  field,
  title,
  data,
  readonly,
  extraFields,
}: {
  inspectionId: string;
  field: string;
  title: string;
  data: Record<string, unknown> | null;
  readonly: boolean;
  extraFields?: { name: string; label: string; type?: string }[];
}) {
  const d = (data ?? {}) as Record<string, unknown>;
  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-5">
      <h3 className="mb-3 text-sm font-semibold text-zinc-900">{title}</h3>
      <form action={updateInspectionSection} className="space-y-3">
        <input type="hidden" name="id" value={inspectionId} />
        <input type="hidden" name="field" value={field} />
        {extraFields?.map((f) => {
          const value = (d[f.name] as string | boolean | undefined) ?? "";
          if (f.type === "checkbox") {
            return (
              <label
                key={f.name}
                className="flex items-center gap-2 text-sm text-zinc-700"
              >
                <input
                  type="checkbox"
                  name={f.name}
                  defaultChecked={value === true || value === "true"}
                  disabled={readonly}
                />
                {f.label}
              </label>
            );
          }
          return (
            <div key={f.name}>
              <Label>{f.label}</Label>
              <input
                name={f.name}
                type={f.type ?? "text"}
                defaultValue={String(value)}
                disabled={readonly}
                className="input"
              />
            </div>
          );
        })}
        <div>
          <Label>Notes</Label>
          <textarea
            name="notes"
            rows={3}
            defaultValue={(d["notes"] as string) ?? ""}
            disabled={readonly}
            className="input"
          />
        </div>
        {!readonly && (
          <button
            type="submit"
            className="rounded-md border border-zinc-300 bg-white px-3 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Save section
          </button>
        )}
      </form>
    </section>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <label className="block text-xs font-medium text-zinc-700">{children}</label>;
}

function priorityColor(p: string) {
  if (p === "critical") return "bg-red-100 text-red-800";
  if (p === "high") return "bg-orange-100 text-orange-800";
  if (p === "medium") return "bg-amber-100 text-amber-800";
  return "bg-zinc-100 text-zinc-700";
}
