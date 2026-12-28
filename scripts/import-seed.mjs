import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { parse } from './seed-parse.mjs';
initializeApp();
const db = getFirestore();
const { salons, services } = parse();
for (const [col, key, stamp, list] of [['salons', 'salonId', 'createdAt', salons], ['services', 'serviceId', 'updatedAt', services]]) {
  for (const doc of list) {
    try { await db.collection(col).doc(doc[key]).create({ ...doc, [stamp]: FieldValue.serverTimestamp() }); console.log('created', doc[key]); }
    catch (e) { if (e.code !== 6) throw e; console.log('skipped', doc[key]); }
  }
}
