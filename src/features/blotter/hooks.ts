import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useBlotterContext, useBlotterSelector } from "./blotterContext";
import {
  canGoNext, canGoPrevious, getPageLocation, lastAvailablePage, pageRange,
} from "./paginationUtils";
import { toClientError } from "./recordsClient";
import type { Batch, ClientError, Criteria, DashboardRecord, Sort } from "./types";

const NO_ROWS: DashboardRecord[] = [];

function asClientError(error: unknown): ClientError {
  return toClientError(error);
}

/**
 * Independent, paged view of a shared dataset.
 *
 * `criteria` must be memoized by the caller (it is the dataset identity).
 * Blotters with equivalent criteria share one cache and one request; each blotter
 * keeps its own page, sort and navigation state.
 */
export function useBlotterPagination(blotterId: string, criteria: Criteria) {
  const { service, dispatch, nextToken } = useBlotterContext();

  const epoch = useSyncExternalStore(service.subscribe, service.getEpoch);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- epoch changes when the session is reset
  const key = useMemo(() => service.dataset(criteria), [service, criteria, epoch]);

  const ui = useBlotterSelector((state) => state.byId[blotterId]);
  const manifest = useSyncExternalStore(service.subscribe, () => service.getManifest(key));

  // Attach (or re-attach after a criteria change); unmounting keeps the state (FR-09).
  useEffect(() => {
    dispatch({ type: "attach", id: blotterId, datasetKey: key });
  }, [dispatch, blotterId, key]);

  const page = ui && ui.datasetKey === key ? ui.page : 1;
  const { batchIndex, start, end } = getPageLocation(page);
  const batch: Batch | undefined = useSyncExternalStore(service.subscribe, () => service.peek(key, batchIndex));

  // A refresh keeps the key but starts a new generation; a session reset starts a new epoch.
  // Both must re-run pinning and loading.
  const generation = useSyncExternalStore(service.subscribe, () => service.getGeneration(key));

  // Pin the displayed batch so eviction can never remove it.
  useEffect(() => {
    service.retain(key, batchIndex);
    return () => service.release(key, batchIndex);
  }, [service, key, batchIndex, epoch]);

  // Load the displayed batch on demand (batch 0 on mount; later batches if evicted or restored).
  const [loadError, setLoadError] = useState<{ key: string; error: ClientError } | null>(null);
  useEffect(() => {
    if (batch) return;
    let active = true;
    const request =
      batchIndex === 0 ? service.loadBatch(key, 0) : service.loadThrough(key, batchIndex, () => active);
    request.catch((error) => {
      const info = asClientError(error);
      if (active && info.kind !== "aborted") setLoadError({ key, error: info });
    });
    return () => {
      active = false;
    };
  }, [service, key, batchIndex, batch, epoch, generation]);

  const lastPage = lastAvailablePage(manifest);
  const hasMore = manifest.length > 0 && manifest[manifest.length - 1].hasMore;
  const rows = useMemo(() => (batch ? batch.records.slice(start, end) : NO_ROWS), [batch, start, end]);
  const range = pageRange(page, rows.length);

  const goToPage = useCallback(
    (target: number) => {
      if (!Number.isInteger(target) || target < 1) return;
      const current = service.getManifest(key);
      const last = lastAvailablePage(current);
      const more = current.length > 0 && current[current.length - 1].hasMore;
      const reachable = target <= last || (target === last + 1 && more);
      if (!reachable) return;

      const targetBatch = getPageLocation(target).batchIndex;
      const generation = service.getGeneration(key);
      const token = nextToken();

      if (service.peek(key, targetBatch)) {
        dispatch({ type: "navCommit", id: blotterId, token, page: target, datasetKey: key });
        return;
      }

      dispatch({ type: "navStart", id: blotterId, target, token });
      service
        .loadBatch(key, targetBatch)
        .then((loaded) => {
          if (service.getGeneration(key) !== generation) return; // superseded; the reset event updates the UI
          if (loaded.records.length === 0) {
            dispatch({ type: "navCancel", id: blotterId, token }); // terminal empty: keep the last valid page
            return;
          }
          dispatch({ type: "navCommit", id: blotterId, token, page: target, datasetKey: key });
        })
        .catch((error) => {
          const info = asClientError(error);
          if (info.kind === "aborted") dispatch({ type: "navCancel", id: blotterId, token });
          else dispatch({ type: "navFail", id: blotterId, token, error: info.message });
        });
    },
    [service, dispatch, nextToken, blotterId, key]
  );

  const navError = ui?.nav.status === "error" ? ui.nav.error : null;
  const retryTarget = ui?.nav.target ?? null;

  const retry = useCallback(() => {
    if (retryTarget !== null) goToPage(retryTarget);
  }, [goToPage, retryTarget]);

  const setSort = useCallback(
    (sort: Sort | null) => dispatch({ type: "setSort", id: blotterId, sort }),
    [dispatch, blotterId]
  );

  const initialError = !batch && loadError?.key === key ? loadError.error.message : null;

  let status: "loading" | "empty" | "navigating" | "error" | "idle";
  if (initialError) status = "error";
  else if (!batch) status = "loading";
  else if (manifest.length > 0 && lastPage === 0) status = "empty";
  else if (ui?.nav.status === "loading") status = "navigating";
  else if (navError) status = "error";
  else status = "idle";

  return useMemo(
    () => ({
      page, rows, range, lastAvailablePage: lastPage, hasMore,
      canGoNext: canGoNext(page, manifest), canGoPrevious: canGoPrevious(page),
      status, error: initialError ?? navError, notice: ui?.notice ?? null,
      loadedAt: service.getLoadedAt(key), sort: ui?.sort ?? null, setSort,
      goToPage, next: () => goToPage(page + 1), previous: () => goToPage(page - 1), retry,
      dismissNotice: () => dispatch({ type: "clearNotice", id: blotterId }),
    }),
    [page, rows, range, lastPage, hasMore, manifest, status, initialError, navError, ui, service, key, setSort, goToPage, retry, dispatch, blotterId]
  );
}

/**
 * Walks every batch through the shared cache (Quote Errors, CSV export). It restarts
 * automatically when the dataset is refreshed or reset.
 */
export function useAllBatches(criteria: Criteria, enabled = true) {
  const { service } = useBlotterContext();
  const epoch = useSyncExternalStore(service.subscribe, service.getEpoch);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- epoch changes when the session is reset
  const key = useMemo(() => service.dataset(criteria), [service, criteria, epoch]);

  const [restart, setRestart] = useState(0);
  const runId = `${key}#${restart}`;
  const [result, setResult] = useState<{ runId: string; records: DashboardRecord[]; error: string | null } | null>(null);
  const [progress, setProgress] = useState<{ runId: string; loaded: number } | null>(null);

  useEffect(
    () => service.onReset((event) => { if (event.key === null || event.key === key) setRestart((n) => n + 1); }),
    [service, key]
  );

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    service
      .loadAll(key, (loaded) => { if (active) setProgress({ runId, loaded }); })
      .then((batches) => {
        if (active) setResult({ runId, records: batches.flatMap((b) => b.records), error: null });
      })
      .catch((error) => {
        const info = asClientError(error);
        if (active && info.kind !== "aborted") setResult({ runId, records: NO_ROWS, error: info.message });
      });
    return () => {
      active = false;
    };
  }, [service, key, runId, enabled]);

  const current = result?.runId === runId ? result : null;
  return {
    records: current?.records ?? NO_ROWS,
    loading: enabled && current === null,
    loadedCount: progress?.runId === runId ? progress.loaded : 0,
    error: current?.error ?? null,
  };
}

/** Refresh / reset controls (manual refresh, auto refresh, logout, tenant change). */
export function useBlotterSession() {
  const { service } = useBlotterContext();
  return useMemo(
    () => ({
      refreshAll: () => service.refreshAll(),
      reset: () => service.reset(),
      setAuthScope: (scope: string) => service.setAuthScope(scope),
      service,
    }),
    [service]
  );
}
