import { useState } from "react";
import {
  Search,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Video,
  Check,
} from "lucide-react";
import { PortalPatientRecord, RiskLevel } from "../pipeline/types";

interface SwasthyaSetuPortalProps {
  records: PortalPatientRecord[];
  onToggleTelehealth: (recordId: string) => void;
  onStartNewVisit: () => void;
}

export function SwasthyaSetuPortal({
  records,
  onToggleTelehealth,
  onStartNewVisit,
}: SwasthyaSetuPortalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState<"all" | RiskLevel>("all");

  const filtered = records.filter((rec) => {
    const matchesRisk = riskFilter === "all" || rec.riskLevel === riskFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      rec.patientName.toLowerCase().includes(q) ||
      rec.village.toLowerCase().includes(q) ||
      rec.followUpPlan.toLowerCase().includes(q);
    return matchesRisk && matchesSearch;
  });

  const highRiskCount = records.filter((r) => r.riskLevel === "high").length;
  const queuedCount = records.filter((r) => r.syncStatus !== "synced").length;

  return (
    <div className="space-y-6">
      {/* Worker & PHC Header Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
            <img
              src="/src/assets/images/asha_worker_avatar_1797424657854.jpg"
              alt="ASHA Worker Sunita Devi portrait"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              SwasthyaSetu PHC Portal — Antenatal Registry
            </h2>
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
              <span>ASHA Sunita Devi</span>
              <span aria-hidden="true">·</span>
              <span>Wardha Primary Health Center</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{records.length} Active Patients</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6 text-sm tabular-nums">
          <div>
            <div className="text-xs text-slate-500">High-Risk Flagged</div>
            <div className="text-lg font-semibold text-red-700">{highRiskCount}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Pending Offline Sync</div>
            <div className="text-lg font-semibold text-amber-700">{queuedCount}</div>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search patient, village, or follow-up plan..."
            className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(["all", "high", "moderate", "routine"] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setRiskFilter(level)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                riskFilter === level
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {level === "all"
                ? "All Visits"
                : level === "high"
                ? "High Risk"
                : level === "moderate"
                ? "Moderate"
                : "Routine"}
            </button>
          ))}
        </div>
      </div>

      {/* Patient Records Table */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">
            No synced patient records match the current filter.
          </p>
          <button
            type="button"
            onClick={onStartNewVisit}
            className="px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 cursor-pointer"
          >
            Record New Voice Visit
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-medium">Patient & Village</th>
                  <th className="py-3 px-4 font-medium">Gestation</th>
                  <th className="py-3 px-4 font-medium">BP (mmHg)</th>
                  <th className="py-3 px-4 font-medium">Hb (g/dL)</th>
                  <th className="py-3 px-4 font-medium">Clinical Triage</th>
                  <th className="py-3 px-4 font-medium">Sync State</th>
                  <th className="py-3 px-4 font-medium text-right">Telehealth</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70 align-top">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{rec.patientName}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {rec.age ? `${rec.age} yrs` : "Age N/A"} · {rec.village} · {rec.languageName}
                      </div>
                      <div className="text-xs text-slate-600 mt-1">{rec.followUpPlan}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-800 tabular-nums whitespace-nowrap">
                      {rec.gestationalWeeks ? `${rec.gestationalWeeks} wks` : "—"}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {rec.bloodPressure ?? "—"}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-800 tabular-nums whitespace-nowrap">
                      {rec.hemoglobin ?? "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      {rec.riskLevel === "high" && (
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          High Risk
                        </div>
                      )}
                      {rec.riskLevel === "moderate" && (
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          Moderate
                        </div>
                      )}
                      {rec.riskLevel === "routine" && (
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          Routine
                        </div>
                      )}
                      <div className="text-[11px] text-slate-500 mt-1 max-w-xs">
                        {rec.riskReasons[0]}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {rec.syncStatus === "synced" ? (
                        <div>
                          <div className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Synced
                          </div>
                          <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                            {rec.receiptId}
                          </div>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                          <Clock className="w-3.5 h-3.5" />
                          Queued Offline
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onToggleTelehealth(rec.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          rec.telehealthRequested
                            ? "bg-teal-50 border-teal-200 text-teal-800"
                            : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {rec.telehealthRequested ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Telehealth Queued
                          </>
                        ) : (
                          <>
                            <Video className="w-3.5 h-3.5" />
                            Consult Doctor
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
