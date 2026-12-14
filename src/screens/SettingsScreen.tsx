/* Settings: one place for learning defaults, backup, catalogs and app info.
   Safe areas: the page sits inside the padded .screen, the toast sits above the tab bar. */
import { useState } from "react";
import { AboutSection } from "../components/AboutSection";
import { AppearanceSection } from "../components/AppearanceSection";
import { CatalogsSection } from "../components/CatalogsSection";
import { DangerSection } from "../components/DangerSection";
import { DataSection } from "../components/DataSection";
import { ImportReportBox } from "../components/ImportReportBox";
import { LearningSection } from "../components/LearningSection";
import { BackLink } from "../components/parts";
import { useApp } from "../context";
import type { ImportReport } from "../more-flow";

type ReportSource = "data" | "catalogs";

export function SettingsScreen() {
  const { navigate } = useApp();
  // The result of an import or restore stands directly under the section that caused it
  const [reportSource, setReportSource] = useState<ReportSource | null>(null);
  const [report, setReport] = useState<ImportReport | null>(null);

  function reportFrom(source: ReportSource) {
    return (next: ImportReport | null) => {
      setReportSource(next ? source : null);
      setReport(next);
    };
  }
  const reportOf = (source: ReportSource) =>
    report && reportSource === source ? <ImportReportBox report={report} /> : null;

  return (
    <section className="screen">
      <BackLink label="Home" onClick={() => navigate({ name: "home" })} />
      <h1>Settings</h1>

      <h2 className="group-title">Learning</h2>
      <LearningSection />

      <h2 className="group-title">Appearance and input</h2>
      <AppearanceSection />

      <h2 className="group-title" id="settings-data">
        Your data
      </h2>
      <DataSection onReport={reportFrom("data")} />
      {reportOf("data")}

      <h2 className="group-title">Catalogs</h2>
      <CatalogsSection onReport={reportFrom("catalogs")} />
      {reportOf("catalogs")}

      <h2 className="group-title">Danger zone</h2>
      <DangerSection />

      <h2 className="group-title">About</h2>
      <AboutSection />
    </section>
  );
}
