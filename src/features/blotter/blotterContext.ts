import { createContext, useContext, useSyncExternalStore, type Dispatch } from "react";
import type { BatchService } from "./batchService";
import type { BlotterAction, BlotterState } from "./blotterReducer";

/**
 * The Context value is STABLE (it never changes after mount). State is read through
 * `useBlotterSelector`, which subscribes to a single selected slice, so a navigation
 * in one blotter re-renders only the components whose own slice changed.
 */
export type BlotterContextValue = {
  service: BatchService;
  dispatch: Dispatch<BlotterAction>;
  getState: () => BlotterState;
  subscribe: (listener: () => void) => () => void;
  nextToken: () => number;
};

export const BlotterContext = createContext<BlotterContextValue | null>(null);

export function useBlotterContext(): BlotterContextValue {
  const context = useContext(BlotterContext);
  if (!context) throw new Error("BlotterProvider is missing");
  return context;
}

/** Subscribe to one slice. The selector must return a stable reference when the slice is unchanged. */
export function useBlotterSelector<T>(select: (state: BlotterState) => T): T {
  const { subscribe, getState } = useBlotterContext();
  const snapshot = () => select(getState());
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
