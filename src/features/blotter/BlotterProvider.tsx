import {
  useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, type ReactNode,
} from "react";
import type { BatchService, ResetReason } from "./batchService";
import { BlotterContext, type BlotterContextValue } from "./blotterContext";
import { blotterReducer, initialBlotterState } from "./blotterReducer";
import { DEFAULT_AUTH_SCOPE } from "./criteria";
import { createDefaultBatchService } from "./defaultService";

const RESET_NOTICE: Record<Exclude<ResetReason, "session">, string> = {
  refresh: "Data was refreshed. Returned to page 1.",
  "cursor-expired": "Data expired and was reloaded. Returned to page 1.",
  "data-changed": "Data changed and was reloaded. Returned to page 1.",
};

/**
 * Holds the UI state with `useReducer` and the shared `BatchService`. Mount it ABOVE the
 * views (see main.tsx) so blotter state survives view switches.
 */
export function BlotterProvider({
  children, service, warnOnDefaultScope = false,
}: {
  children: ReactNode;
  /** Inject a service (tests); defaults to the application's real wiring. */
  service?: BatchService;
  /** Development aid for decision D2f: warn while the auth scope is still the placeholder. */
  warnOnDefaultScope?: boolean;
}) {
  const [svc] = useState(() => service ?? createDefaultBatchService());
  const [state, dispatch] = useReducer(blotterReducer, initialBlotterState);
  const stateRef = useRef(state);
  const listeners = useRef(new Set<() => void>());
  const tokenRef = useRef(0);

  // Publish each new state to selector subscribers after it is committed.
  useLayoutEffect(() => {
    stateRef.current = state;
    for (const listener of [...listeners.current]) listener();
  }, [state]);

  // Service resets (refresh, expired cursor, changed data, logout) update blotter state.
  useEffect(
    () =>
      svc.onReset((event) => {
        if (event.key === null || event.reason === "session") dispatch({ type: "resetAll" });
        else dispatch({ type: "datasetReset", datasetKey: event.key, notice: RESET_NOTICE[event.reason] });
      }),
    [svc]
  );

  useEffect(() => {
    if (warnOnDefaultScope && svc.getAuthScope() === DEFAULT_AUTH_SCOPE) {
      console.warn("[blotter] Auth scope is the placeholder 'unscoped'. Set a real user/tenant scope before production.");
    }
  }, [svc, warnOnDefaultScope]);

  const value = useMemo<BlotterContextValue>(
    () => ({
      service: svc,
      dispatch,
      getState: () => stateRef.current,
      subscribe: (listener) => {
        listeners.current.add(listener);
        return () => listeners.current.delete(listener);
      },
      nextToken: () => ++tokenRef.current,
    }),
    [svc]
  );

  return <BlotterContext.Provider value={value}>{children}</BlotterContext.Provider>;
}
