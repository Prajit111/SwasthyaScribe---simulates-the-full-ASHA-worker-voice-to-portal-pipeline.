import { Check, AlertTriangle, ShieldAlert } from "lucide-react";

export type PipelineStageNumber = 1 | 2 | 3 | 4 | 5;

interface StageMeta {
  num: PipelineStageNumber;
  title: string;
  subtitle: string;
}

const STAGES: StageMeta[] = [
  { num: 1, title: "1. Voice Capture", subtitle: "Regional speech input" },
  { num: 2, title: "2. STT & Normalize", subtitle: "ASR + deterministic digits" },
  { num: 3, title: "3. Scribe Extract", subtitle: "Schema-constrained LLM" },
  { num: 4, title: "4. Ground & Validate", subtitle: "Hallucination & range check" },
  { num: 5, title: "5. Review & Sync", subtitle: "ASHA confirmation" },
];

interface PipelineStepperProps {
  activeStage: PipelineStageNumber;
  maxReachedStage: PipelineStageNumber;
  crisisTriggered: boolean;
  onSelectStage: (stage: PipelineStageNumber) => void;
}

export function PipelineStepper({
  activeStage,
  maxReachedStage,
  crisisTriggered,
  onSelectStage,
}: PipelineStepperProps) {
  return (
    <nav
      aria-label="Pipeline stages"
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2"
    >
      {STAGES.map((stage) => {
        const isActive = activeStage === stage.num;
        const isCompleted = maxReachedStage > stage.num;
        const isReachable = stage.num <= maxReachedStage && !(crisisTriggered && stage.num > 1);
        const isBypassed = crisisTriggered && stage.num > 1;

        return (
          <button
            key={stage.num}
            type="button"
            disabled={!isReachable}
            onClick={() => isReachable && onSelectStage(stage.num)}
            className={`group text-left px-3.5 py-2.5 rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
              isActive
                ? "bg-teal-700 border-teal-700 text-white"
                : isBypassed
                ? "bg-red-50/60 border-red-200 text-red-800/70 cursor-not-allowed"
                : isReachable
                ? "bg-white border-slate-200 text-slate-900 hover:border-slate-300 hover:bg-slate-50"
                : "bg-slate-50 border-slate-200/80 text-slate-400 cursor-not-allowed"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-tight whitespace-nowrap truncate">
                {stage.title}
              </span>
              {isBypassed ? (
                <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-red-600" aria-hidden="true" />
              ) : isCompleted && !isActive ? (
                <Check className="w-3.5 h-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
              ) : isActive && crisisTriggered && stage.num === 1 ? (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-200" aria-hidden="true" />
              ) : null}
            </div>
            <div
              className={`mt-0.5 text-[11px] whitespace-nowrap truncate ${
                isActive ? "text-teal-100" : isBypassed ? "text-red-600/80" : "text-slate-500"
              }`}
            >
              {isBypassed ? "Bypassed by crisis rule" : stage.subtitle}
            </div>
          </button>
        );
      })}
    </nav>
  );
}
