import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase/firebaseConfig';

/**
 * Save a new analysis report to Firestore under the user's subcollection.
 * Path: users/{uid}/reports/{autoId}
 *
 * @param {string} uid - The authenticated user's UID
 * @param {object} reportData - The report payload to save
 * @returns {string} The auto-generated Firestore document ID
 */
export const saveReport = async (uid, reportData) => {
  if (!uid) throw new Error('saveReport: uid is required');

  const reportsRef = collection(db, 'users', uid, 'reports');

  const docRef = await addDoc(reportsRef, {
    extractedText: reportData.extractedText || '',
    aiAnalysis: reportData.aiAnalysis || '',
    riskLevel: reportData.triage?.riskLevel || 'LOW',
    severityScore: reportData.triage?.severityScore || 0,
    issues: reportData.triage?.issues || [],
    actions: reportData.triage?.actions || [],
    fileName: reportData.fileName || 'Medical Report',
    createdAt: serverTimestamp(),
  });

  return docRef.id;
};

/**
 * Fetch all reports for a specific user, ordered newest first.
 * Path: users/{uid}/reports
 *
 * @param {string} uid - The authenticated user's UID
 * @returns {Array} Array of report objects with their Firestore IDs
 */
export const fetchReports = async (uid) => {
  if (!uid) return [];

  const reportsRef = collection(db, 'users', uid, 'reports');
  const q = query(reportsRef, orderBy('createdAt', 'desc'));

  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    // Convert Firestore Timestamp to ISO string for consistent rendering
    createdAt: doc.data().createdAt?.toDate?.()?.toISOString() ?? null,
  }));
};

/**
 * Compute dashboard stats for a specific user from their Firestore reports.
 * Path: users/{uid}/reports
 *
 * @param {string} uid - The authenticated user's UID
 * @returns {{ totalReports: number, alerts: number }}
 */
export const fetchUserStats = async (uid) => {
  if (!uid) return { totalReports: 0, alerts: 0 };

  const reportsRef = collection(db, 'users', uid, 'reports');
  const snapshot = await getDocs(reportsRef);

  let alerts = 0;
  snapshot.docs.forEach((doc) => {
    const level = (doc.data().riskLevel || '').toUpperCase();
    if (level === 'HIGH' || level === 'CRITICAL') alerts++;
  });

  return {
    totalReports: snapshot.size,
    alerts,
  };
};
