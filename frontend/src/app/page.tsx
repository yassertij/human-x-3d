import { Home } from "@/components/home";
import { SYSTEM_INFO } from "@/data/systems";
import { TRAINING_GROUPS } from "@/data/training";
import { MODELS, STRUCTURES } from "@/lib/anatomy/registry";
import { SYSTEMS } from "@/lib/anatomy/types";

/** Counts on the server, so the home page does not download the whole registry. */
export default function HomePage() {
  const { body, femaleBody } = STRUCTURES;
  return (
    <Home
      male={body.length} female={femaleBody.length}
      groups={TRAINING_GROUPS.map(({ id, label }) => ({ id, label }))}
      coverage={SYSTEMS.map((id) => {
        const { color, label, labelFr, missing, missingFr } = SYSTEM_INFO[id];
        const count = (rows: typeof body) => rows.filter((s) => s.system === id).length;
        return { id, color, label: [labelFr, label], male: count(body), female: count(femaleBody), missing: [missingFr, missing] };
      })}
      credits={Object.values(MODELS).map((m) => ({ label: [m.labelFr, m.label], credit: m.credit, url: m.creditUrl }))}
    />
  );
}
