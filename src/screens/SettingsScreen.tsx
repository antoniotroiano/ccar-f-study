/* Settings: one place for learning defaults, backup, catalogs and app info.
   Safe areas: the page sits inside the padded .screen, the toast sits above the tab bar. */
import { useState, type ReactNode } from "react";
import { AboutSection } from "../components/AboutSection";
import { AppearanceSection } from "../components/AppearanceSection";
import { CatalogsSection } from "../components/CatalogsSection";
import { DangerSection } from "../components/DangerSection";
import { ExamSection } from "../components/ExamSection";
import { DataSection } from "../components/DataSection";
import { ImportReportBox } from "../components/ImportReportBox";
import { RoundsSection } from "../components/RoundsSection";
import { BackLink } from "../components/parts";
import { SettingsTabs, type SettingsSectionId } from "../components/SettingsTabs";
import { useApp } from "../context";
import type { ImportReport } from "../more-flow";

type ReportSource = "data" | "catalogs";

type PanelProps = {
  id: SettingsSectionId;
  title: string;
  className?: string;
  children: ReactNode;
};

// The heading carries the id and can take focus, so the jump links and the Home links land on it
function SettingsPanel({ id, title, className, children }: PanelProps) {
  return (
    <div className={className ? `panel ${className}` : "panel"}>
      <h2 className="group-title" id={id} tabIndex={-1}>
        {title}
      </h2>
      {children}
    </div>
  );
}

export function SettingsScreen() {
  const { navigate } = useApp();
  // The result of an import or restore stands directly under the section that caused it
  const [reportSource, setReportSource] = useState<ReportSource | null>(null);
  const [report, setReport] = useState<ImportReport | null>(null);
  // Exporting from either place changes "Last backup", so the data section reads it again
  const [exportedFile, setExportedFile] = useState<string | null>(null);

  function reportFrom(source: ReportSource) {
    return (next: ImportReport | null) => {
      setReportSource(next ? source : null);
      setReport(next);
    };
  }
  function backupExported(fileName: string) {
    setExportedFile(fileName);
    setReportSource(null);
    setReport(null);
  }
  const reportOf = (source: ReportSource) =>
    report && reportSource === source ? <ImportReportBox report={report} /> : null;

  return (
    <section className="screen screen-settings">
      <BackLink label="Home" onClick={() => navigate({ name: "home" })} />
      <h1 className="page-title">
        Your <strong>settings</strong>
      </h1>
      <p className="settings-help">
        Not sure what a setting does?{" "}
        <button className="link-button" type="button" onClick={() => navigate({ name: "help" })}>
          Open Help
        </button>
      </p>
      <SettingsTabs />

      <div className="settings-group" role="group" aria-labelledby="settings-level-study">
        <p className="settings-level" id="settings-level-study">
          Study
        </p>
        <SettingsPanel id="settings-rounds" title="Rounds">
          <RoundsSection />
        </SettingsPanel>
        <SettingsPanel id="settings-exam" title="Exam">
          <ExamSection />
        </SettingsPanel>
        <SettingsPanel id="settings-appearance" title="Appearance">
          <AppearanceSection />
        </SettingsPanel>
      </div>

      <div className="settings-group" role="group" aria-labelledby="settings-level-data">
        <p className="settings-level" id="settings-level-data">
          Data and app
        </p>
        <SettingsPanel id="settings-data" title="Your data" className="panel-quiet">
          <DataSection
            onReport={reportFrom("data")}
            onExported={backupExported}
            exportedFile={exportedFile}
            reportBox={reportOf("data")}
          />
        </SettingsPanel>
        <SettingsPanel id="settings-catalogs" title="Catalogs" className="panel-quiet">
          <CatalogsSection onReport={reportFrom("catalogs")} />
          {reportOf("catalogs")}
        </SettingsPanel>
        <SettingsPanel id="settings-about" title="About" className="panel-quiet">
          <AboutSection />
        </SettingsPanel>
        <SettingsPanel id="settings-danger" title="Danger zone" className="panel-danger">
          <DangerSection onExported={backupExported} />
        </SettingsPanel>
      </div>
    </section>
  );
}
