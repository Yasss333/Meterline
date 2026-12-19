import type { ReactNode } from "react";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import {
  MODELS,
  QUALITY_REQUIREMENT_LABELS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  TASK_TYPE_LABELS,
  type InferredField,
  type Workload,
  type WorkloadLine,
} from "@meterline/shared";
import { Button, Input, Select } from "./ui";
import { newLine } from "../lib/store";

const PROVIDERS = [...new Set(MODELS.map((m) => m.provider))].sort();

function Field({ label, children, inferred }: { label: string; children: ReactNode; inferred?: InferredField }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted">{label} {inferred && <strong className="ml-1 text-brand-700">Inferred</strong>}</span>
      {inferred?.reason && <span className="mb-1 block text-xs text-muted">{inferred.reason}</span>}
      {children}
    </label>
  );
}

function LineEditor({
  line,
  index,
  inferred,
  onChange,
  onRemove,
  canRemove,
}: {
  line: WorkloadLine;
  index: number;
  inferred: InferredField[];
  onChange: (l: WorkloadLine) => void;
  onRemove: () => void;
  canRemove: boolean;
}) {
  const set = <K extends keyof WorkloadLine>(k: K, v: WorkloadLine[K]) =>
    onChange({ ...line, [k]: v });

  const note = (key: keyof WorkloadLine) => inferred.find(({ field }) => field === `lines.${index}.${key}`);
  const providerModels = MODELS.filter((m) => m.provider === line.provider);

  return (
    <div className="rounded-xl border border-line bg-canvas p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Sparkles className="h-4 w-4 text-brand-400" /> Workload line {index + 1}
        </h3>
        {canRemove && (
          <Button variant="ghost" size="sm" onClick={onRemove} aria-label="Remove line">
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Provider" inferred={note("provider")}>
          <Select
            value={line.provider}
            onChange={(e) => {
              const provider = e.target.value;
              const first = MODELS.find((m) => m.provider === provider);
              onChange({ ...line, provider, model: first?.id ?? line.model });
            }}
          >
            {PROVIDERS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </Select>
        </Field>
        <Field label="Model" inferred={note("model")}>
          <Select value={line.model} onChange={(e) => set("model", e.target.value)}>
            {providerModels.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </Select>
        </Field>
        <Field label="Task type" inferred={note("taskType")}>
          <Select value={line.taskType} onChange={(e) => set("taskType", e.target.value as WorkloadLine["taskType"])}>
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>{TASK_TYPE_LABELS[t]}</option>
            ))}
          </Select>
        </Field>
        <Field label="Requests / month" inferred={note("requestsPerMonth")}>
          <Input
            type="number"
            min={0}
            value={line.requestsPerMonth}
            onChange={(e) => set("requestsPerMonth", Math.max(0, Math.floor(Number(e.target.value) || 0)))}
          />
        </Field>
        <Field label="Avg input tokens / request" inferred={note("avgInputTokens")}>
          <Input
            type="number"
            min={1}
            value={line.avgInputTokens}
            onChange={(e) => set("avgInputTokens", Math.max(1, Math.floor(Number(e.target.value) || 1)))}
          />
        </Field>
        <Field label="Avg output tokens / request" inferred={note("avgOutputTokens")}>
          <Input
            type="number"
            min={1}
            value={line.avgOutputTokens}
            onChange={(e) => set("avgOutputTokens", Math.max(1, Math.floor(Number(e.target.value) || 1)))}
          />
        </Field>
        <Field label="Quality requirement" inferred={note("qualityRequirement")}>
          <Select
            value={line.qualityRequirement}
            onChange={(e) => set("qualityRequirement", e.target.value as WorkloadLine["qualityRequirement"])}
          >
            {QUALITY_REQUIREMENTS.map((q) => (
              <option key={q} value={q}>{QUALITY_REQUIREMENT_LABELS[q]}</option>
            ))}
          </Select>
        </Field>
        <Field inferred={note("cacheablePrefixShare")} label={`Repeated prefix share: ${Math.round(line.cacheablePrefixShare * 100)}%`}>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={line.cacheablePrefixShare * 100}
            onChange={(e) => set("cacheablePrefixShare", Number(e.target.value) / 100)}
            className="w-full accent-brand-500"
            aria-label="Cacheable prefix share"
          />
        </Field>
        <Field inferred={note("batchableShare")} label={`Batchable share: ${Math.round(line.batchableShare * 100)}%`}>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={line.batchableShare * 100}
            onChange={(e) => set("batchableShare", Number(e.target.value) / 100)}
            className="w-full accent-brand-500"
            aria-label="Batchable share"
          />
        </Field>
      </div>
    </div>
  );
}

export function WorkloadForm({
  workload,
  inferred = [],
  onChange,
}: {
  workload: Workload;
  inferred?: InferredField[];
  onChange: (w: Workload) => void;
}) {
  const updateLine = (i: number, line: WorkloadLine) => {
    const lines = [...workload.lines];
    lines[i] = line;
    onChange({ lines });
  };
  const removeLine = (i: number) => {
    if (workload.lines.length <= 1) return;
    onChange({ lines: workload.lines.filter((_, j) => j !== i) });
  };

  return (
    <div className="space-y-4">
      {workload.lines.map((line, i) => (
        <LineEditor
          key={line.id}
          line={line}
          index={i}
          inferred={inferred}
          onChange={(l) => updateLine(i, l)}
          onRemove={() => removeLine(i)}
          canRemove={workload.lines.length > 1}
        />
      ))}
      {workload.lines.length < 10 && (
        <Button
          variant="outline"
          onClick={() => onChange({ lines: [...workload.lines, newLine()] })}
        >
          <Plus className="h-4 w-4" /> Add another workload line
        </Button>
      )}
    </div>
  );
}
