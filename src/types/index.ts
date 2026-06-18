export interface User {
    id: number;
    name: string;
    email: string;
}

export interface ApiErrorResponse {
    error: string;
}

export interface CacheEntry<CacheValue> {
    value: CacheValue;
    expiresAt: number;
}

export interface CacheStats {
    hits: number;
    misses: number;
    size: number;
}

export interface LRUCache<CacheValue> {
    getFromCache(key: string): CacheValue | undefined;
    setInCache(key: string, value: CacheValue): void;
    isCached(key: string): boolean;
    removeFromCache(key: string): void;
    clearCache(): void;
    getCacheStats(): CacheStats;
}

export interface QueueTask {
    taskId: string;
    execute: () => Promise<User | null>;
    resolve: (value: User | null) => void;
    reject: (reason: unknown) => void;
}

export interface AsyncQueue {
    enqueue: (taskId: string, task: () => Promise<User | null>) => Promise<User | null>;
    getQueueStats: () => QueueStats;
}

export interface QueueStats {
    pendingTasks: number;
    runningTasks: number;
    completedTasks: number;
}
