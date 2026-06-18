import { User, QueueTask, AsyncQueue, QueueStats } from "../types";


export function createAsyncQueue(maxConcurrent = 5): AsyncQueue {
    const queue: QueueTask[] = [];
    let runningTasks = 0;
    let completedTasks = 0;

    function processQueue(): void {
        if (queue.length === 0 || runningTasks >= maxConcurrent) return;

        const task = queue.shift(); 
        if (!task) return;

        // Increment running tasks before executing to prevent race conditions
        runningTasks++;

        task
            .execute()
            .then((result) => {
                task.resolve(result);
            })
            .catch((err) => {
                task.reject(err);
            })
            .finally(() => {
                runningTasks--;
                completedTasks++;
                processQueue(); 
            });
    }

    // Enqueue a new task and return a promise that resolves with the task's result
    function enqueue(
        taskId: string,
        task: () => Promise<User | null>
    ): Promise<User | null> {

        return new Promise<User | null>((resolve, reject) => {

            queue.push({
                taskId,
                execute: task,
                resolve,
                reject,
            });
            processQueue();
        });
    }

    function getQueueStats(): QueueStats {
        return {
            pendingTasks: queue.length,
            runningTasks,
            completedTasks,
        };
    }

    return { enqueue, getQueueStats };
}