const SDK = 'https://www.gstatic.com/firebasejs/12.0.0/';
export let testNumber = '';
export let statsOn = false;
let db, fs, stats = Promise.resolve();
async function init() {
  if (db) return;
  let config;
  try {
    const r = await fetch('/dev-config.js');
    if (r.ok && r.headers.get('content-type')?.includes('javascript')) {
      const dev = (await import('/dev-config.js')).default;
      config = dev.firebaseConfig;
      testNumber = String(dev.testNumber || '').replace(/\D/g, '');
    }
  } catch {}
  if (!config) {
    const r = await fetch('/__/firebase/init.json');
    if (!r.ok) throw new Error('no config');
    config = await r.json();
  }
  const { initializeApp } = await import(SDK + 'firebase-app.js');
  fs = await import(SDK + 'firebase-firestore.js');
  const app = initializeApp(config);
  db = fs.getFirestore(app);
  // Usage counts start only after Google Analytics is enabled in the Firebase project, and never in development
  if (config.measurementId && !testNumber) {
    statsOn = true;
    stats = startStats(app).catch(() => null);
  }
}
async function startStats(app) {
  const ga = await import(SDK + 'firebase-analytics.js');
  if (!await ga.isSupported()) return null;
  const analytics = ga.initializeAnalytics(app, { config: { allow_google_signals: false, allow_ad_personalization_signals: false } });
  return (name, params) => ga.logEvent(analytics, name, params);
}
// Send ids only. Never pass a customer name, number, note, date or booking reference here
export const track = (name, params) => { stats.then(log => log?.(name, params)); };
async function read(name, ...filters) {
  await init();
  const snap = await fs.getDocsFromServer(fs.query(fs.collection(db, name), ...filters.map(f => fs.where(...f))));
  return snap.docs.map(d => d.data());
}
export const getSalons = async () => (await read('salons', ['active', '==', true])).sort((a, b) => a.salonId.localeCompare(b.salonId));
export const getServices = async id => (await read('services', ['salonId', '==', id])).sort((a, b) => a.serviceId.localeCompare(b.serviceId));
export const getAllServices = () => read('services');
