
// Simple implementation of a resource cache for React Suspense

type CacheRecord = {
  status: 'pending' | 'resolved' | 'rejected';
  value?: any;
  error?: any;
  promise?: Promise<any>;
};

const cache = new Map<string, CacheRecord>();

/**
 * Reads a resource from the cache. 
 * If pending, throws the promise (Suspense).
 * If rejected, throws the error (Error Boundary).
 * If resolved, returns the value.
 */
export const readResource = <T>(key: string, fetcher: () => Promise<T>): T => {
  if (!cache.has(key)) {
    const promise = fetcher().then(
      (value) => {
        cache.set(key, { status: 'resolved', value });
        return value;
      },
      (error) => {
        cache.set(key, { status: 'rejected', error });
        throw error;
      }
    );
    cache.set(key, { status: 'pending', promise });
    throw promise;
  }

  const record = cache.get(key)!;
  if (record.status === 'pending') throw record.promise;
  if (record.status === 'rejected') throw record.error;
  return record.value;
};

/**
 * Manually updates the cache (e.g., if we generated an image elsewhere)
 */
export const writeResource = (key: string, value: any) => {
  cache.set(key, { status: 'resolved', value });
};

/**
 * Manually injects a promise into the cache. 
 * Used when a background process (like a queue) initiates a fetch.
 */
export const writePromise = (key: string, promise: Promise<any>) => {
  cache.set(key, { status: 'pending', promise });
  promise.then(
    (value) => cache.set(key, { status: 'resolved', value }),
    (error) => cache.set(key, { status: 'rejected', error })
  );
};

/**
 * Checks if a resource is already resolved
 */
export const getCachedResource = (key: string): any | undefined => {
  const record = cache.get(key);
  return record?.status === 'resolved' ? record.value : undefined;
};

/**
 * Checks the status of a resource key.
 */
export const getResourceStatus = (key: string): 'pending' | 'resolved' | 'rejected' | 'missing' => {
  const record = cache.get(key);
  return record ? record.status : 'missing';
};
