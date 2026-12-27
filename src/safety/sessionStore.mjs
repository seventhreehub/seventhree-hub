// Serialise key creation and persistence. Fail closed on an unreadable key or payload.
export function sessionStore(storage, cipher) {
  let queue = Promise.resolve();
  function enqueue(action) {
    const result = queue.then(action);
    queue = result.catch(() => {});
    return result;
  }
  const prefix = 'sealed-v1.';
  return {
    getItem: (key) =>
      enqueue(async () => {
        const value = await storage.getItem(key);
        if (value === null) return null;
        // A previous build stored cleartext. Invalidate it instead of accepting
        // a downgrade to unsigned local session or offline scoring data.
        if (!value.startsWith(prefix)) {
          await storage.removeItem(key);
          return null;
        }
        return cipher.open(key, value.slice(prefix.length));
      }),
    setItem: (key, value) =>
      enqueue(async () => {
        const encrypted = await cipher.seal(key, value);
        await storage.setItem(key, prefix + encrypted);
      }),
    removeItem: (key) => enqueue(() => storage.removeItem(key)),
  };
}
