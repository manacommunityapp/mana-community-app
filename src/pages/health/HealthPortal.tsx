import { Link, useSearchParams } from "react-router";
import { Phone } from "lucide-react";
import { Button } from "../../app/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../app/components/ui/tabs";
import { CRISIS_HELPLINES } from "../../constants/crisisHelplines";
import { AppointmentsSection, DoctorsSection, FamilySection, RecordsSection } from "./CareSections";
import { AdmissionsSection, MedicinesSection } from "./RequestSections";
import { AllowanceSection, CampsSection, HomecareSection, LabsSection } from "./ServiceSections";

const TABS = [
  { id: "doctors", label: "Doctors", Panel: DoctorsSection },
  { id: "appointments", label: "Appointments", Panel: AppointmentsSection },
  { id: "family", label: "Family", Panel: FamilySection },
  { id: "records", label: "Records", Panel: RecordsSection },
  { id: "labs", label: "Lab tests", Panel: LabsSection },
  { id: "homecare", label: "Home care", Panel: HomecareSection },
  { id: "medicines", label: "Medicines", Panel: MedicinesSection },
  { id: "admissions", label: "Hospital admission", Panel: AdmissionsSection },
  { id: "camps", label: "Camps", Panel: CampsSection },
  { id: "allowance", label: "Allowance", Panel: AllowanceSection },
] as const;

/** Everything here comes from the server. Services the server does not offer yet have no place on this page. */
export function HealthPortal() {
  const [params, setParams] = useSearchParams();
  const asked = params.get("tab");
  const tab = TABS.some((t) => t.id === asked) ? asked! : "doctors";

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6 text-left">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Health</h1>
        <nav aria-label="Emergency" className="flex flex-wrap gap-2">
          <Button asChild variant="destructive"><a href="tel:108"><Phone className="w-4 h-4" /> Call 108</a></Button>
          <Button asChild variant="outline"><Link to="/healthguard/sos">Send SOS</Link></Button>
          <Button asChild variant="outline"><Link to="/healthguard/ambulance">Ask for an ambulance</Link></Button>
        </nav>
      </header>

      <Tabs value={tab} onValueChange={(next) => setParams({ tab: next }, { replace: true })}>
        <TabsList className="flex flex-wrap h-auto justify-start">
          {TABS.map(({ id, label }) => <TabsTrigger key={id} value={id}>{label}</TabsTrigger>)}
        </TabsList>
        {TABS.map(({ id, Panel }) => (
          <TabsContent key={id} value={id} className="pt-4"><Panel /></TabsContent>
        ))}
      </Tabs>

      <section aria-label="Crisis helplines" className="rounded-lg border border-border p-4 space-y-2">
        <h2 className="font-semibold">Need to talk to someone?</h2>
        <ul className="grid gap-2 sm:grid-cols-3 text-sm">
          {CRISIS_HELPLINES.map((line) => (
            <li key={line.number}>
              <a className="font-medium underline" href={`tel:${line.number.replace(/\D/g, "")}`}>{line.name}: {line.number}</a>
              <p className="text-muted-foreground">{line.hours}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
