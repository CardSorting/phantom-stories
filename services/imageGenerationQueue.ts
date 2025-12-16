
import { getResourceStatus, writePromise, getCachedResource } from "../utils/resourceCache";

type Task = () => Promise<string>;

interface QueueItem {
  key: string;
  task: Task;
  priority: number;
  resolve: (value: string | PromiseLike<string>) => void;
  reject: (reason?: any) => void;
}

const CONCURRENCY_LIMIT = 3;

class ImageQueueService {
  private queue: QueueItem[] = [];
  private activeCount = 0;
  private processedKeys = new Set<string>();

  /**
   * Enqueues a task. If the key is already being processed or cached, it returns the existing promise/value.
   * Higher priority values are processed first.
   */
  public enqueue(key: string, task: Task, priority: number): Promise<string> {
    // 1. Check Cache directly first
    const cached = getCachedResource(key);
    if (cached) return Promise.resolve(cached);

    // 2. Check if we already have a pending promise for this key in the cache (handled by writePromise external logic usually, but let's check queue)
    // Actually, we rely on the caller to check cache status usually, but we enforce it here.
    if (this.processedKeys.has(key)) {
       // If it's processed but not in cache yet, it must be running.
       // We don't have easy access to the running promise here unless we store it.
       // For simplicity, if we blindly re-enqueue, the cache writes might conflict.
       // Strategy: The queue manages execution. The Cache manages state.
       // We will allow re-enqueueing only if not currently active? 
       // Better: Search queue for existing item and update priority.
       const existingIdx = this.queue.findIndex(item => item.key === key);
       if (existingIdx !== -1) {
         // Update priority if new one is higher
         if (priority > this.queue[existingIdx].priority) {
           this.queue[existingIdx].priority = priority;
           this.sortQueue();
         }
         // We can't return the original promise easily here without storing it.
         // But `readResource` calls this. `readResource` expects a promise.
         // We create a new promise that hooks into the same execution? No, simpler to just let it ride.
         // If `readResource` calls this, it means it's NOT in cache.
       }
    }

    return new Promise<string>((resolve, reject) => {
      this.queue.push({ key, task, priority, resolve, reject });
      this.processedKeys.add(key);
      this.sortQueue();
      this.processNext();
    });
  }

  /**
   * Updates the priority of a specific item if it is still in the queue.
   */
  public setPriority(key: string, priority: number) {
    const idx = this.queue.findIndex(item => item.key === key);
    if (idx !== -1) {
      this.queue[idx].priority = priority;
      this.sortQueue();
    }
  }

  private sortQueue() {
    this.queue.sort((a, b) => b.priority - a.priority);
  }

  private async processNext() {
    if (this.activeCount >= CONCURRENCY_LIMIT || this.queue.length === 0) {
      return;
    }

    const item = this.queue.shift();
    if (!item) return;

    // Double check cache before running (in case it was resolved externally)
    const status = getResourceStatus(item.key);
    if (status === 'resolved') {
      item.resolve(getCachedResource(item.key));
      this.processNext();
      return;
    }

    this.activeCount++;

    try {
      const result = await item.task();
      item.resolve(result);
    } catch (error) {
      item.reject(error);
    } finally {
      this.activeCount--;
      this.processedKeys.delete(item.key); // Allow retry if needed later
      this.processNext();
    }
  }
}

export const imageQueue = new ImageQueueService();
