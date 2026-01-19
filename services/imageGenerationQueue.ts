import { getResourceStatus, getCachedResource } from "../utils/resourceCache";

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
  // Map key to the promise to ensure we never enqueue duplicates
  private pendingPromises = new Map<string, Promise<string>>();

  /**
   * Enqueues a task. If the key is already being processed or cached, it returns the existing promise/value.
   * Higher priority values are processed first.
   */
  public enqueue(key: string, task: Task, priority: number): Promise<string> {
    // 1. Check Cache directly first
    const cached = getCachedResource(key);
    if (cached) return Promise.resolve(cached);

    // 2. Check if we already have a pending promise for this key
    if (this.pendingPromises.has(key)) {
       // If it is in the queue waiting, we can update its priority
       const existingIdx = this.queue.findIndex(item => item.key === key);
       if (existingIdx !== -1) {
         if (priority > this.queue[existingIdx].priority) {
           this.queue[existingIdx].priority = priority;
           this.sortQueue();
         }
       }
       // Return the existing promise (singleton per key)
       return this.pendingPromises.get(key)!;
    }

    // 3. Create new Queue Item
    const promise = new Promise<string>((resolve, reject) => {
      this.queue.push({ key, task, priority, resolve, reject });
      this.sortQueue();
      this.processNext();
    });

    this.pendingPromises.set(key, promise);
    return promise;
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
      this.pendingPromises.delete(item.key);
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
      this.pendingPromises.delete(item.key);
      this.processNext();
    }
  }
}

export const imageQueue = new ImageQueueService();