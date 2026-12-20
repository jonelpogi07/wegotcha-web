// The old kanto-jobs-v2.vercel.app address is retired: send anyone still opening it (including installed
// copies served by the old service worker) to wegotcha.vercel.app, and drop the old service worker.
const OLD_HOST = 'kanto-jobs-v2.vercel.app'

if (window.location.hostname === OLD_HOST) {
  const target = 'https://wegotcha.vercel.app' + window.location.pathname + window.location.search + window.location.hash
  const leave = () => window.location.replace(target)
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations()
      .then((regs) => Promise.all(regs.map((r) => r.unregister())))
      .finally(leave)
  } else {
    leave()
  }
}

export {}
