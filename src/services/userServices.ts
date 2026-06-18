import { User } from "../types";
import { mockUsers } from "../mockData";
import { createLRUCache } from "../cache/LRUCache";
import { createAsyncQueue } from "../utils/asyncQueue";

const DB_LATENCY_MS = 200;

const userCache = createLRUCache<User>(100, 60_000);
const dbQueue = createAsyncQueue(5); 

const pendingFetches = new Map<string, Promise<User | null>>();

const responseTimes: number[] = [];

function simulateDbCall(id: number): Promise<User | null> {
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve(mockUsers[id] ?? null);
        }, DB_LATENCY_MS);
    });
}

export async function getUserById(id: number): Promise<User | null> {
    const key = `user:${id}`;
    const startTime = Date.now();

    const cached = userCache.getFromCache(key);
    if (cached) {
        responseTimes.push(Date.now() - startTime);
        return cached;
    }

    const inFlight = pendingFetches.get(key);
    if (inFlight) return inFlight;

    const fetchPromise = dbQueue
        .enqueue(key, () => simulateDbCall(id))
        .then((user) => {
            if (user && !userCache.isCached(key)) {
                userCache.setInCache(key, user);
            }
            pendingFetches.delete(key);
            responseTimes.push(Date.now() - startTime);
            return user;
        })
        .catch((err) => {
            pendingFetches.delete(key);
            throw err;
        });

    pendingFetches.set(key, fetchPromise);
    return fetchPromise;
}

export function addUser(user: User): void {
    mockUsers[user.id] = user;
    const key = `user:${user.id}`;
    userCache.setInCache(key, user);
}

export function getCacheStats() {
    const stats = userCache.getCacheStats();
    const queueStats = dbQueue.getQueueStats();

    const avgResponseTime =
        responseTimes.length === 0
            ? 0
            : Math.round(
                responseTimes.reduce((sum, t) => sum + t, 0) / responseTimes.length
            );

    return {
        ...stats,
        ...queueStats,
        avgResponseTimeMs: avgResponseTime,
        totalRequests: responseTimes.length,
    };
}

export function clearCache() {
    userCache.clearCache();
}