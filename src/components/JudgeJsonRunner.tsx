"use client";

import React, { useState } from "react";
import {
  Check,
  Copy,
  Play,
  RefreshCw,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { getBaselineSolverInput } from "@/lib/festivalData";
import { SolverInput, SolverOutput } from "@/lib/types";

interface JudgeJsonRunnerProps {
  currentInput: SolverInput;
  initialOutput: SolverOutput;
}

export function JudgeJsonRunner({
  currentInput,
  initialOutput,
}: JudgeJsonRunnerProps) {
  const defaultSample: SolverInput = {
    ...getBaselineSolverInput(),
    disruptions: {
      closed_venue_ids: ["v-audi-a", "v-sac-hall"],
      cancelled_event_ids: ["EVT-08"],
      revised_budget: 350000,
      current_slot_order: 1,
      scenario_label:
        "Judge Test: Speaker Cancel + 2 Venues Closed + -30% Budget",
    },
  };

  const [inputText, setInputText] = useState<string>(() =>
    JSON.stringify(defaultSample, null, 2)
  );
  const [outputObj, setOutputObj] = useState<SolverOutput | null>(
    initialOutput
  );
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const handleRunSolver = async () => {
    setError(null);
    setRunning(true);
    const t0 = performance.now();
    try {
      const parsed = JSON.parse(inputText);
      const res = await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.details ?? data.error ?? "Solver request failed");
      } else {
        setOutputObj(data as SolverOutput);
        setElapsedMs(Math.round((performance.now() - t0) * 10) / 10);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid JSON syntax");
    } finally {
      setRunning(false);
    }
  };

  const handleLoadCurrent = () => {
    setInputText(JSON.stringify(currentInput, null, 2));
    setError(null);
  };

  const handleCopy = async () => {
    if (!outputObj) return;
    await navigator.clipboard.writeText(JSON.stringify(outputObj, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const outputText = outputObj ? JSON.stringify(outputObj, null, 2) : "";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FFB703]/25 bg-[#140B29]/80 px-4 py-3 backdrop-blur-xl">
        <div className="flex items-center gap-2.5">
          <Terminal className="h-4 w-4 text-[#FFB703]" />
          <div>
            <h2 className="text-sm font-bold text-white">
              Judge JSON Runner —{" "}
              <code className="font-mono-num text-xs text-[#00F5D4]">
                POST /api/schedule
              </code>
            </h2>
            <p className="text-xs text-slate-400">
              Paste any custom festival JSON payload or disruption config and
              verify deterministic solver output.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLoadCurrent}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#090514] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#FFB703]/50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Sync War Room Input
          </button>
          <button
            type="button"
            onClick={handleRunSolver}
            disabled={running}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FFB703] to-[#FF2A85] px-4 py-1.5 text-xs font-extrabold text-[#090514] hover:opacity-95 disabled:opacity-50 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            {running ? "Solving..." : "Run Solver"}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!outputObj}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#00F5D4]/40 bg-[#00F5D4]/10 px-3 py-1.5 text-xs font-bold text-[#00F5D4] hover:bg-[#00F5D4]/20 disabled:opacity-50 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" /> Copied JSON
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" /> Copy Verified JSON
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#FF2A85]/50 bg-[#FF2A85]/15 px-4 py-2.5 text-xs text-[#FF2A85]">
          <strong>Validation Error:</strong> {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col rounded-2xl border border-[#FFB703]/20 bg-[#140B29]/80 overflow-hidden backdrop-blur-xl">
          <div className="flex items-center justify-between border-b border-white/10 bg-[#1B0F38]/80 px-4 py-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Request Payload (JSON)
            </span>
            <span className="font-mono-num text-[11px] text-slate-400">
              Editable
            </span>
          </div>
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            spellCheck={false}
            className="h-[560px] w-full resize-none bg-[#090514]/90 p-4 font-mono-num text-xs leading-relaxed text-slate-200 focus:outline-none"
          />
        </div>

        <div className="flex flex-col rounded-2xl border border-[#00F5D4]/20 bg-[#140B29]/80 overflow-hidden backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#1B0F38]/80 px-4 py-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Verified Solver Output
            </span>
            {outputObj && (
              <div className="flex items-center gap-3 font-mono-num text-[11px]">
                <span className="inline-flex items-center gap-1 text-[#00F5D4] font-bold">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {outputObj.constraint_audit.feasible
                    ? "100% FEASIBLE"
                    : `${outputObj.constraint_audit.conflicts} CONFLICTS`}
                </span>
                <span className="text-slate-300">
                  Spend: ₹{outputObj.total_spend.toLocaleString("en-IN")}
                </span>
                {elapsedMs !== null && (
                  <span className="text-[#FFB703]">{elapsedMs} ms</span>
                )}
              </div>
            )}
          </div>
          <pre className="h-[560px] overflow-auto bg-[#090514]/90 p-4 font-mono-num text-xs leading-relaxed text-[#00F5D4]">
            {outputText}
          </pre>
        </div>
      </div>
    </div>
  );
}
