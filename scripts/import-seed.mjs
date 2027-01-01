import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { readFileSync } from 'node:fs';
import { parse } from './seed-parse.mjs';
import { LIVE, TEST } from './projects.mjs';
const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
if (!keyPath) { console.error('Set GOOGLE_APPLICATION_CREDENTIALS to the service-account key path first.'); process.exit(1); }
const { project_id: projectId } = JSON.parse(readFileSync(keyPath, 'utf8'));
// The key decides which project is written to, so the live project needs an explicit --live
if (projectId !== (process.argv.includes('--live') ? LIVE : TEST)) {
  console.error(`Import stopped: this key belongs to "${projectId}". Use a key for ${TEST}, or pass --live with a key for ${LIVE}.`);
  process.exit(1);
}
console.log('Importing into', projectId);
initializeApp({ projectId });
const db = getFirestore();
const { salons, services } = parse();
for (const [col, key, stamp, list] of [['salons', 'salonId', 'createdAt', salons], ['services', 'serviceId', 'updatedAt', services]]) {
  for (const doc of list) {
    try { await db.collection(col).doc(doc[key]).create({ ...doc, [stamp]: FieldValue.serverTimestamp() }); console.log('created', doc[key]); }
    catch (e) { if (e.code !== 6) throw e; console.log('skipped', doc[key]); }
  }
}
