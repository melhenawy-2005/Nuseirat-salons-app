const SDK = 'https://www.gstatic.com/firebasejs/12.0.0/';
export let testNumber = '';
let db, fs;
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
  db = fs.getFirestore(initializeApp(config));
}
async function read(name, ...filters) {
  await init();
  const snap = await fs.getDocsFromServer(fs.query(fs.collection(db, name), ...filters.map(f => fs.where(...f))));
  return snap.docs.map(d => d.data());
}
export const getSalons = async () => (await read('salons', ['active', '==', true])).sort((a, b) => a.salonId.localeCompare(b.salonId));
export const getServices = async id => (await read('services', ['salonId', '==', id])).sort((a, b) => a.serviceId.localeCompare(b.serviceId));
export const getAllServices = () => read('services');
