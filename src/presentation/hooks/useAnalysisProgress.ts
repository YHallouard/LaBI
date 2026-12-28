import { useCallback, useEffect, useState } from "react";
import {
  AgentEventBus,
  AgentEvent,
} from "../../application/agents/AgentEventBus";

export type AnalysisStepStatus = "in_progress" | "completed" | "failed";

export interface AnalysisStep {
  label: string;
  status: AnalysisStepStatus;
}

const STATUS_BY_EVENT = {
  "step.started": "in_progress",
  "step.completed": "completed",
  "step.failed": "failed",
} as const;

/**
 * Les étapes de l'analyse, dans l'ordre où elles démarrent. Aucune liste n'est
 * fixée d'avance : une étape trop rapide pour être annoncée n'apparaît pas.
 */
export function useAnalysisProgress(eventBus: AgentEventBus | undefined): {
  steps: AnalysisStep[];
  reset: () => void;
} {
  const [steps, setSteps] = useState<AnalysisStep[]>([]);
  const reset = useCallback(() => setSteps([]), []);

  useEffect(() => {
    if (!eventBus) return;
    return eventBus.on((event: AgentEvent) => {
      if (
        event.type !== "step.started" &&
        event.type !== "step.completed" &&
        event.type !== "step.failed"
      ) {
        return;
      }
      const step = {
        label: event.label,
        status: STATUS_BY_EVENT[event.type],
      };
      setSteps((previous) =>
        previous.some((s) => s.label === step.label)
          ? previous.map((s) => (s.label === step.label ? step : s))
          : [...previous, step]
      );
    });
  }, [eventBus]);

  return { steps, reset };
}
