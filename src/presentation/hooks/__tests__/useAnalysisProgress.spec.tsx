import { renderHook, act } from "@testing-library/react-native";
import { AgentEventBus } from "../../../application/agents/AgentEventBus";
import { useAnalysisProgress } from "../useAnalysisProgress";

const start = (bus: AgentEventBus, label: string) =>
  bus.emit({ type: "step.started", stepId: label, label });

describe("useAnalysisProgress", () => {
  it("has no step before anything is announced", () => {
    const { result } = renderHook(() =>
      useAnalysisProgress(new AgentEventBus())
    );

    expect(result.current.steps).toEqual([]);
  });

  it("lists steps in the order they start, with their status", () => {
    const bus = new AgentEventBus();
    const { result } = renderHook(() => useAnalysisProgress(bus));

    act(() => {
      start(bus, "Beta");
      start(bus, "Alpha");
      bus.emit({
        type: "step.completed",
        stepId: "Beta",
        label: "Beta",
        durationMs: 1,
      });
      bus.emit({
        type: "step.failed",
        stepId: "Alpha",
        label: "Alpha",
        error: "x",
        finalAttempt: true,
      });
    });

    expect(result.current.steps).toEqual([
      { label: "Beta", status: "completed" },
      { label: "Alpha", status: "failed" },
    ]);
  });

  it("forgets every step on reset", () => {
    const bus = new AgentEventBus();
    const { result } = renderHook(() => useAnalysisProgress(bus));
    act(() => start(bus, "Alpha"));

    act(() => result.current.reset());

    expect(result.current.steps).toEqual([]);
  });
});
