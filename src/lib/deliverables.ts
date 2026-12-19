import JSZip from 'jszip';
import readmeRaw from '../../README.md?raw';
import firebaseJsonRaw from '../../firebase.json?raw';
import firestoreRulesRaw from '../../firestore.rules?raw';
import firestoreIndexesRaw from '../../firestore.indexes.json?raw';
import storageRulesRaw from '../../storage.rules?raw';
import blueprintRaw from '../../firebase-blueprint.json?raw';
import functionsIndexRaw from '../../functions/index.js?raw';
import functionsPackageRaw from '../../functions/package.json?raw';
import securitySpecRaw from '../../security_spec.md?raw';
import rulesTestRaw from '../../firestore.rules.test.ts?raw';

export interface DeliverableFile {
  path: string;
  label: string;
  description: string;
  content: string;
}

export const DELIVERABLE_FILES: DeliverableFile[] = [
  {
    path: 'README.md',
    label: 'README & Deployment Guide',
    description: 'Step-by-step Firebase setup, collection guide, and Hosting deployment.',
    content: readmeRaw,
  },
  {
    path: 'firestore.rules',
    label: 'Firestore Security Rules',
    description: 'Hardened zero-trust rules protecting PII and private room credentials.',
    content: firestoreRulesRaw,
  },
  {
    path: 'storage.rules',
    label: 'Storage Security Rules',
    description: 'Access limits for tournament banners and player uploads.',
    content: storageRulesRaw,
  },
  {
    path: 'firebase.json',
    label: 'Hosting & Firebase Config',
    description: 'Hosting rewrites, cache headers, Firestore, Storage, and Functions configuration.',
    content: firebaseJsonRaw,
  },
  {
    path: 'firestore.indexes.json',
    label: 'Firestore Composite Indexes',
    description: 'Query indexes for registrations, rooms, roomPlayers, and leaderboards.',
    content: firestoreIndexesRaw,
  },
  {
    path: 'functions/index.js',
    label: 'Cloud Functions Source',
    description: 'Custom claims RBAC, atomic room transfer transaction, and gated credential helper.',
    content: functionsIndexRaw,
  },
  {
    path: 'functions/package.json',
    label: 'Cloud Functions Package',
    description: 'Dependencies and Node.js 20 runtime declaration for Cloud Functions.',
    content: functionsPackageRaw,
  },
  {
    path: 'firebase-blueprint.json',
    label: 'Database Blueprint Schema',
    description: 'JSON Schema definition for every Firestore collection and field.',
    content: blueprintRaw,
  },
  {
    path: 'security_spec.md',
    label: 'Security Specification',
    description: 'Data invariants and Dirty Dozen adversarial payload test matrix.',
    content: securitySpecRaw,
  },
  {
    path: 'firestore.rules.test.ts',
    label: 'Rules Test Runner',
    description: 'Emulator test suite outline covering all 12 security scenarios.',
    content: rulesTestRaw,
  },
];

export async function downloadDeliverablesZip(): Promise<void> {
  const zip = new JSZip();
  for (const file of DELIVERABLE_FILES) {
    zip.file(file.path, file.content);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'bangla-tournament-firebase-config.zip';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
