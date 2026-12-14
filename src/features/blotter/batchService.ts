import { datasetKey, DEFAULT_AUTH_SCOPE } from "./criteria";
import { BATCH_SIZE } from "./paginationUtils";
import {
  ClientFailure, DEFAULT_RETRY, failure, fetchLogicalBatch, toClientError,
  type LogicalBatch, type RetryOptions,
} from "./recordsClient";
import type { Batch, BatchMeta, Criteria, DashboardRecord, FetchPage } from "./types";

export type ResetReason = "refresh" | "cursor-expired" | "data-changed" | "session";
export type ResetEvent = { key: string | null; reason: ResetReason };

export type BatchServiceOptions = {
  fetchPage: FetchPage;
  /** Legacy mode only: the backend ignored pagination and filters, so filter locally (existing behavior). */
  localFilter?: (records: DashboardRecord[], criteria: Criteria) => DashboardRecord[];
  authScope?: string;
  /** Max cached batches per dataset; displayed (pinned) batches are never evicted. Default 8. */
  maxRetainedBatches?: number;
  /** Max datasets kept; datasets with pinned batches or in-flight requests are never dropped. Default 6. */
  maxDatasets?: number;
  /** Unpinned batches idle longer than this are evicted. Default 30 minutes. */
  inactiveTtlMs?: number;
  retry?: RetryOptions;
  maxRawCalls?: number;
  now?: () => number;
};

type CacheEntry = { batch: Batch; lastUsed: number };

type Dataset = {
  key: string;
  criteria: Criteria;
  generation: number;
  loadedAt: number | null;
  mode: "cursor" | "legacy" | null;
  /** Cursor checkpoints and counts. NO records. Replaced (never mutated) on change. */
  manifest: readonly BatchMeta[];
  /** Records live ONLY here (and in `legacy`). */
  cache: Map<number, CacheEntry>;
  inflight: Map<number, Promise<Batch>>;
  pins: Map<number, number>;
  legacy: DashboardRecord[] | null;
  lastAccess: number;
};

const NO_META: readonly BatchMeta[] = Object.freeze([]);

/**
 * Framework-agnostic shared cache for paged records. One authoritative copy of
 * the records, request de-duplication, sequential cursor discovery, generations
 * for safe refresh, bounded memory (LRU + TTL with pinning) and a legacy mode for
 * backends that return everything in one response.
 */
export class BatchService {
  readonly metrics = { requests: 0, cacheHits: 0, cacheMisses: 0, deduped: 0, evictions: 0 };

  private readonly fetchPage: FetchPage;
  private readonly localFilter?: BatchServiceOptions["localFilter"];
  private readonly maxRetained: number;
  private readonly maxDatasets: number;
  private readonly ttl: number;
  private readonly retry: RetryOptions;
  private readonly maxRawCalls?: number;
  private readonly now: () => number;

  private authScope: string;
  private generationCounter = 0;
  private epoch = 0;
  private controller = new AbortController();
  private readonly datasets = new Map<string, Dataset>();
  private readonly listeners = new Set<() => void>();
  private readonly resetListeners = new Set<(event: ResetEvent) => void>();

  constructor(options: BatchServiceOptions) {
    this.fetchPage = options.fetchPage;
    this.localFilter = options.localFilter;
    this.authScope = options.authScope ?? DEFAULT_AUTH_SCOPE;
    this.maxRetained = options.maxRetainedBatches ?? 8;
    this.maxDatasets = options.maxDatasets ?? 6;
    this.ttl = options.inactiveTtlMs ?? 30 * 60 * 1000;
    this.retry = options.retry ?? DEFAULT_RETRY;
    this.maxRawCalls = options.maxRawCalls;
    this.now = options.now ?? Date.now;
  }

  /* ------------------------------------------------------------ subscribe */

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  onReset(listener: (event: ResetEvent) => void): () => void {
    this.resetListeners.add(listener);
    return () => this.resetListeners.delete(listener);
  }

  /** Changes on session reset; hooks use it to recompute dataset keys. */
  getEpoch = (): number => this.epoch;

  private notify(): void {
    for (const l of [...this.listeners]) l();
  }

  /* ------------------------------------------------------------- datasets */

  /** Registers (if needed) and returns the key of the dataset for these criteria. */
  dataset(criteria: Criteria): string {
    const key = datasetKey(this.authScope, criteria);
    let d = this.datasets.get(key);
    if (!d) {
      d = this.createDataset(key, criteria);
      this.datasets.set(key, d);
      this.pruneDatasets(key);
    }
    d.lastAccess = this.now();
    return key;
  }

  private createDataset(key: string, criteria: Criteria): Dataset {
    return {
      key, criteria, generation: ++this.generationCounter, loadedAt: null, mode: null,
      manifest: NO_META, cache: new Map(), inflight: new Map(), pins: new Map(),
      legacy: null, lastAccess: this.now(),
    };
  }

  getManifest = (key: string): readonly BatchMeta[] => this.datasets.get(key)?.manifest ?? NO_META;
  getGeneration = (key: string): number => this.datasets.get(key)?.generation ?? 0;
  getLoadedAt = (key: string): number | null => this.datasets.get(key)?.loadedAt ?? null;
  getMode = (key: string) => this.datasets.get(key)?.mode ?? null;

  /** Read a cached batch (stable reference) and mark it recently used. */
  peek = (key: string, index: number): Batch | undefined => {
    const entry = this.datasets.get(key)?.cache.get(index);
    if (entry) entry.lastUsed = this.now();
    return entry?.batch;
  };

  /** Introspection for tests and diagnostics. */
  cachedBatchCount(key: string): number {
    return this.datasets.get(key)?.cache.size ?? 0;
  }

  datasetCount(): number {
    return this.datasets.size;
  }

  /* ----------------------------------------------------------------- pins */

  retain(key: string, index: number): void {
    const d = this.datasets.get(key);
    if (d) d.pins.set(index, (d.pins.get(index) ?? 0) + 1);
  }

  release(key: string, index: number): void {
    const d = this.datasets.get(key);
    if (!d) return;
    const n = (d.pins.get(index) ?? 0) - 1;
    if (n > 0) d.pins.set(index, n);
    else d.pins.delete(index);
    this.prune(d);
  }

  /* -------------------------------------------------------------- loading */

  /** Cached batch, or the in-flight request, or one new request. Concurrent callers share one request. */
  loadBatch(key: string, index: number): Promise<Batch> {
    const d = this.datasets.get(key);
    if (!d) return Promise.reject(failure("aborted", "Dataset is no longer available"));
    d.lastAccess = this.now();

    const hit = d.cache.get(index);
    if (hit) {
      hit.lastUsed = this.now();
      this.metrics.cacheHits++;
      return Promise.resolve(hit.batch);
    }
    const pending = d.inflight.get(index);
    if (pending) {
      this.metrics.deduped++;
      return pending;
    }
    if (d.mode === "legacy") return Promise.resolve(this.legacyBatch(d, index));

    const cursor = this.resolveCursor(d, index);
    if (cursor === undefined) {
      return Promise.reject(failure("malformed", "Batch is not reachable from known cursors"));
    }

    this.metrics.cacheMisses++;
    const generation = d.generation;
    const promise: Promise<Batch> = this.run(d, index, cursor, generation).finally(() => {
      if (d.inflight.get(index) === promise) d.inflight.delete(index);
    });
    d.inflight.set(index, promise);
    return promise;
  }

  /** Loads batches 0..index sequentially (needed to restore a page after the manifest was dropped). */
  async loadThrough(key: string, index: number, isActive: () => boolean = () => true): Promise<Batch> {
    let batch!: Batch;
    for (let i = 0; i <= index; i++) {
      // Stop early when the caller no longer needs the result (e.g. its blotter was reset to page 1).
      if (i > 0 && !isActive()) throw failure("aborted", "No longer needed");
      batch = await this.loadBatch(key, i);
    }
    return batch;
  }

  /** Walks every batch (Quote Errors, CSV export). Shares the cache and in-flight requests. */
  async loadAll(key: string, onProgress?: (loadedRecords: number) => void): Promise<Batch[]> {
    const out: Batch[] = [];
    let loaded = 0;
    for (let i = 0; ; i++) {
      const batch = await this.loadBatch(key, i);
      if (batch.records.length === 0 && i > 0) break; // terminal empty
      out.push(batch);
      loaded += batch.records.length;
      onProgress?.(loaded);
      if (!this.getManifest(key)[i]?.hasMore) break;
    }
    return out;
  }

  /** Cursor for batch `index`; null for batch 0; undefined when not reachable yet. */
  private resolveCursor(d: Dataset, index: number): string | null | undefined {
    if (index === 0) return null;
    if (index < d.manifest.length) return d.manifest[index].cursor;
    if (index === d.manifest.length) return d.manifest[index - 1]?.nextCursor ?? undefined;
    return undefined;
  }

  private async run(d: Dataset, index: number, cursor: string | null, generation: number): Promise<Batch> {
    const counting: FetchPage = (request) => {
      this.metrics.requests++;
      return this.fetchPage(request);
    };

    let result: LogicalBatch;
    try {
      result = await fetchLogicalBatch(counting, {
        criteria: d.criteria, cursor, limit: BATCH_SIZE, signal: this.controller.signal,
        retry: this.retry, maxRawCalls: this.maxRawCalls,
      });
    } catch (error) {
      if (this.isStale(d, generation)) throw failure("aborted", "Dataset was refreshed");
      const info = toClientError(error);
      if (info.kind === "cursor-expired") this.invalidate(d, "cursor-expired");
      throw new ClientFailure(info);
    }

    // Late response from an old generation or session: never commit it.
    if (this.isStale(d, generation)) throw failure("aborted", "Dataset was refreshed");

    if (result.legacy) return this.adoptLegacy(d, index, result.records);
    return this.commit(d, index, cursor, result);
  }

  private isStale(d: Dataset, generation: number): boolean {
    return d.generation !== generation || this.datasets.get(d.key) !== d;
  }

  /* --------------------------------------------------------------- commit */

  private commit(d: Dataset, index: number, cursor: string | null, result: { records: DashboardRecord[]; nextCursor: string | null; hasMore: boolean }): Batch {
    const meta: BatchMeta = { cursor, count: result.records.length, nextCursor: result.nextCursor, hasMore: result.hasMore };
    d.mode = "cursor";

    // Terminal empty response: end of data. Not appended; the previous batch becomes final.
    if (index > 0 && result.records.length === 0 && index >= d.manifest.length) {
      d.manifest = d.manifest.map((m, i) => (i === index - 1 ? { ...m, hasMore: false, nextCursor: null } : m));
      this.notify();
      return { records: [], meta };
    }

    if (index < d.manifest.length) {
      const known = d.manifest[index];
      if (known.count !== meta.count || known.nextCursor !== meta.nextCursor) {
        this.invalidate(d, "data-changed");
        throw failure("data-changed", "Data changed while paging; reloading");
      }
    } else {
      if (index !== d.manifest.length) throw failure("malformed", "Batch arrived out of sequence");
      if (index > 0 && d.manifest[index - 1].nextCursor !== cursor) throw failure("malformed", "Cursor chain is inconsistent");
      if (meta.nextCursor !== null && d.manifest.some((m) => m.nextCursor === meta.nextCursor)) {
        throw failure("cursor-loop", "Backend repeated a cursor");
      }
      if (meta.hasMore && meta.count !== BATCH_SIZE) throw failure("short-batch", `A non-final batch must contain exactly ${BATCH_SIZE} records`);
      d.manifest = [...d.manifest, meta];
    }

    d.loadedAt ??= this.now();
    const batch: Batch = { records: result.records, meta };
    d.cache.set(index, { batch, lastUsed: this.now() });
    this.prune(d);
    this.notify();
    return batch;
  }

  /* --------------------------------------------------------------- legacy */

  /** Today's contract: the response is the whole dataset. Filter locally (existing behavior) and slice into batches. */
  private adoptLegacy(d: Dataset, index: number, raw: DashboardRecord[]): Batch {
    const all = this.localFilter ? this.localFilter(raw, d.criteria) : raw;
    d.mode = "legacy";
    d.legacy = all;
    const metas: BatchMeta[] = [];
    for (let start = 0; start === 0 || start < all.length; start += BATCH_SIZE) {
      const next = start + BATCH_SIZE;
      metas.push({
        cursor: start === 0 ? null : `legacy:${start}`,
        count: Math.min(BATCH_SIZE, all.length - start),
        nextCursor: next < all.length ? `legacy:${next}` : null,
        hasMore: next < all.length,
      });
    }
    d.manifest = metas;
    d.loadedAt ??= this.now();
    const batch = this.legacyBatch(d, index);
    this.notify();
    return batch;
  }

  private legacyBatch(d: Dataset, index: number): Batch {
    const cached = d.cache.get(index);
    if (cached) return cached.batch;
    const all = d.legacy ?? [];
    const meta = d.manifest[index] ?? { cursor: `legacy:${index * BATCH_SIZE}`, count: 0, nextCursor: null, hasMore: false };
    const batch: Batch = { records: all.slice(index * BATCH_SIZE, (index + 1) * BATCH_SIZE), meta };
    if (index < d.manifest.length) {
      d.cache.set(index, { batch, lastUsed: this.now() });
      this.prune(d);
    }
    return batch;
  }

  /* --------------------------------------------------------------- memory */

  private prune(d: Dataset): void {
    const pinned = (i: number) => (d.pins.get(i) ?? 0) > 0;
    const t = this.now();

    for (const [i, c] of d.cache) {
      if (!pinned(i) && t - c.lastUsed > this.ttl) {
        d.cache.delete(i);
        this.metrics.evictions++;
      }
    }

    let excess = d.cache.size - this.maxRetained;
    if (excess <= 0) return;

    // The most recently used batch is protected: it is typically the one just loaded for a
    // navigation that has not committed (and pinned) yet. Evicting it would force a re-fetch.
    let newest = -1;
    let newestAt = -Infinity;
    for (const [i, c] of d.cache) {
      if (c.lastUsed >= newestAt) {
        newestAt = c.lastUsed;
        newest = i;
      }
    }
    const candidates = [...d.cache.entries()]
      .filter(([i]) => !pinned(i) && i !== newest)
      .sort((a, b) => a[1].lastUsed - b[1].lastUsed);
    for (const [i] of candidates) {
      if (excess-- <= 0) break;
      d.cache.delete(i);
      this.metrics.evictions++;
    }
  }

  private pruneDatasets(keep: string): void {
    if (this.datasets.size <= this.maxDatasets) return;
    const removable = [...this.datasets.values()]
      .filter((d) => d.key !== keep && d.pins.size === 0 && d.inflight.size === 0)
      .sort((a, b) => a.lastAccess - b.lastAccess);
    let excess = this.datasets.size - this.maxDatasets;
    for (const d of removable) {
      if (excess-- <= 0) break;
      this.datasets.delete(d.key);
    }
  }

  /* --------------------------------------------- refresh / reset / session */

  /** New traversal generation for one dataset; responses of the old generation are discarded. */
  private invalidate(d: Dataset, reason: ResetReason): void {
    d.generation = ++this.generationCounter;
    d.loadedAt = null;
    d.mode = null;
    d.manifest = NO_META;
    d.cache.clear();
    d.inflight.clear();
    d.legacy = null;
    this.notify();
    for (const l of [...this.resetListeners]) l({ key: d.key, reason });
  }

  refresh(key: string): void {
    const d = this.datasets.get(key);
    if (d) this.invalidate(d, "refresh");
  }

  refreshAll(): void {
    for (const d of [...this.datasets.values()]) this.invalidate(d, "refresh");
  }

  /** Logout / tenant change: abort in-flight work, drop every cache, ignore late responses. */
  reset(): void {
    this.controller.abort();
    this.controller = new AbortController();
    this.datasets.clear();
    this.epoch++;
    this.generationCounter++;
    this.notify();
    for (const l of [...this.resetListeners]) l({ key: null, reason: "session" });
  }

  setAuthScope(scope: string): void {
    if (scope === this.authScope) return;
    this.authScope = scope;
    this.reset();
  }

  getAuthScope(): string {
    return this.authScope;
  }
}
