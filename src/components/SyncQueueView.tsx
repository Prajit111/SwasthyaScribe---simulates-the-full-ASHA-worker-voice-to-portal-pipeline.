import { RefreshCw, CheckCircle2, Clock, WifiOff, ShieldCheck } from "lucide-react";
import { SyncQueueItem } from "../pipeline/types";

interface SyncQueueViewProps {
  queue: SyncQueueItem[];
  airplaneMode: boolean;
  isSyncingQueue: boolean;
  onSyncPending: () => void;
  onRetryIdempotencyTest: (item: SyncQueueItem) => void;
}

export function SyncQueueView({
  queue,
  airplaneMode,
  isSyncingQueue,
  onSyncPending,
  onRetryIdempotencyTest,
}: SyncQueueViewProps) {
  const pendingCount = queue.filter((q) => q.status === "queued" || q.status === "failed").length;

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Offline-First Sync Queue & Exactly-Once Delivery
          </h2>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Confirmed encounters are persisted to device storage first. Each packet carries a unique
            idempotency key so retries never create duplicate records on the SwasthyaSetu backend.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {airplaneMode && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
              <WifiOff className="w-3.5 h-3.5" />
              Airplane Mode Active
            </span>
          )}
          <button
            type="button"
            disabled={airplaneMode || pendingCount === 0 || isSyncingQueue}
            onClick={onSyncPending}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncingQueue ? "animate-spin" : ""}`} />
            {isSyncingQueue ? "Syncing..." : `Flush Queue (${pendingCount})`}
          </button>
        </div>
      </div>

      {queue.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
          No queued or synced packets from this session yet. Confirm a visit in Stage 5 (or turn on
          Airplane Mode before confirming) to inspect offline queuing and idempotent retries.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-medium">Patient & Village</th>
                  <th className="py-3 px-4 font-medium">Idempotency Key</th>
                  <th className="py-3 px-4 font-medium">Attempts</th>
                  <th className="py-3 px-4 font-medium">Delivery Status</th>
                  <th className="py-3 px-4 font-medium">Backend Response</th>
                  <th className="py-3 px-4 font-medium text-right">Idempotency Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {queue.map((item) => (
                  <tr key={item.idempotencyKey} className="align-top">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{item.patientName}</div>
                      <div className="text-xs text-slate-500">{item.village}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700">
                      {item.idempotencyKey}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-800 tabular-nums">
                      {item.attempts}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {item.status === "committed" && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Committed
                        </span>
                      )}
                      {item.status === "duplicate_ignored" && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Duplicate Ignored
                        </span>
                      )}
                      {(item.status === "queued" || item.status === "syncing") && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                          <Clock className="w-3.5 h-3.5" />
                          Queued Locally
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">
                      <div>{item.message}</div>
                      {item.receiptId && (
                        <div className="font-mono text-[11px] text-slate-400 mt-0.5">
                          Receipt: {item.receiptId}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={airplaneMode}
                        onClick={() => onRetryIdempotencyTest(item)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                      >
                        Simulate Retry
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
