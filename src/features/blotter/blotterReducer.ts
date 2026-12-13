import { PAGES_PER_BATCH } from "./paginationUtils";
import type { Sort } from "./types";

/**
 * Per-blotter UI state. It NEVER contains records: those live only in BatchService.
 * Keeping it small and serializable makes comparisons cheap and unrelated blotters
 * untouched (their object references are preserved on every update).
 */
export type Nav = {
  status: "idle" | "loading" | "error";
  target: number | null;
  /** Monotonic click token; a late completion of an older click is rejected. */
  token: number;
  error: string | null;
};

export type BlotterUi = {
  datasetKey: string;
  page: number;
  sort: Sort | null;
  notice: string | null;
  nav: Nav;
};

export type BlotterState = { byId: Record<string, BlotterUi> };

export const initialBlotterState: BlotterState = { byId: {} };

export type BlotterAction =
  | { type: "attach"; id: string; datasetKey: string }
  | { type: "navStart"; id: string; target: number; token: number }
  | { type: "navCommit"; id: string; token: number; page: number; datasetKey: string }
  | { type: "navFail"; id: string; token: number; error: string }
  | { type: "navCancel"; id: string; token: number }
  | { type: "setSort"; id: string; sort: Sort | null }
  | { type: "clearNotice"; id: string }
  | { type: "datasetReset"; datasetKey: string; notice: string }
  | { type: "remove"; id: string }
  | { type: "resetAll" };

const idleNav = (token = 0): Nav => ({ status: "idle", target: null, token, error: null });

const newBlotter = (datasetKey: string): BlotterUi => ({
  datasetKey, page: 1, sort: null, notice: null, nav: idleNav(),
});

function put(state: BlotterState, id: string, next: BlotterUi): BlotterState {
  return { byId: { ...state.byId, [id]: next } };
}

export function blotterReducer(state: BlotterState, action: BlotterAction): BlotterState {
  switch (action.type) {
    case "attach": {
      const current = state.byId[action.id];
      if (!current) return put(state, action.id, newBlotter(action.datasetKey));
      if (current.datasetKey === action.datasetKey) return state;
      // Criteria changed: only this blotter returns to page 1, keeping its sort.
      return put(state, action.id, {
        ...current, datasetKey: action.datasetKey, page: 1, notice: null, nav: idleNav(current.nav.token),
      });
    }

    case "navStart": {
      const current = state.byId[action.id];
      if (!current) return state;
      // A repeated click for the same pending target is ignored.
      if (current.nav.status === "loading" && current.nav.target === action.target) return state;
      return put(state, action.id, {
        ...current, nav: { status: "loading", target: action.target, token: action.token, error: null },
      });
    }

    case "navCommit": {
      const current = state.byId[action.id]; // a closed blotter is never recreated
      if (!current || current.datasetKey !== action.datasetKey) return state;
      if (action.token < current.nav.token) return state; // a newer click superseded this one
      return put(state, action.id, {
        ...current, page: action.page, notice: null, nav: idleNav(action.token),
      });
    }

    case "navFail": {
      const current = state.byId[action.id];
      if (!current || action.token !== current.nav.token) return state;
      return put(state, action.id, {
        ...current, nav: { status: "error", target: current.nav.target, token: action.token, error: action.error },
      });
    }

    case "navCancel": {
      const current = state.byId[action.id];
      if (!current || action.token !== current.nav.token || current.nav.status === "idle") return state;
      return put(state, action.id, { ...current, nav: idleNav(current.nav.token) });
    }

    case "setSort": {
      const current = state.byId[action.id];
      if (!current) return state;
      return put(state, action.id, { ...current, sort: action.sort });
    }

    case "clearNotice": {
      const current = state.byId[action.id];
      if (!current || current.notice === null) return state;
      return put(state, action.id, { ...current, notice: null });
    }

    case "datasetReset": {
      // Only blotters on this dataset change. Pages beyond the first batch return to page 1
      // with a notice; others keep their page (decision D7).
      let changed = false;
      const byId: Record<string, BlotterUi> = {};
      for (const [id, ui] of Object.entries(state.byId)) {
        if (ui.datasetKey !== action.datasetKey) {
          byId[id] = ui;
          continue;
        }
        changed = true;
        byId[id] =
          ui.page > PAGES_PER_BATCH
            ? { ...ui, page: 1, notice: action.notice, nav: idleNav(ui.nav.token) }
            : { ...ui, nav: idleNav(ui.nav.token) };
      }
      return changed ? { byId } : state;
    }

    case "remove": {
      if (!(action.id in state.byId)) return state;
      const rest = { ...state.byId };
      delete rest[action.id];
      return { byId: rest };
    }

    case "resetAll":
      return Object.keys(state.byId).length === 0 ? state : initialBlotterState;

    default:
      return state;
  }
}
