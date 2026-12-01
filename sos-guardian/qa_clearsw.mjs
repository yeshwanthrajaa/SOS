export default async function run(page, ui) {
  return await page.evaluate(async () => {
    // Unregister any stale service workers
    const registrations = await navigator.serviceWorker.getRegistrations();
    for (let reg of registrations) {
      await reg.unregister();
    }
    const cachesKeys = await caches.keys();
    for (let key of cachesKeys) {
      await caches.delete(key);
    }
    return {
      clearedSW: registrations.length,
      clearedCaches: cachesKeys,
    };
  });
}
