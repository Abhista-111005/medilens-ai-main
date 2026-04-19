const { db } = require("../config/firebase");

const COLLECTION = "reports";

// Save report only if the same filename hasn't been uploaded before
const addReport = async (report) => {
  // Check for duplicate by fileName
  const existing = await db
    .collection(COLLECTION)
    .where("fileName", "==", report.fileName)
    .limit(1)
    .get();

  if (!existing.empty) {
    console.log(`Duplicate report skipped: "${report.fileName}" already exists.`);
    return { duplicate: true, id: existing.docs[0].id };
  }

  const docRef = await db.collection(COLLECTION).add(report);
  console.log("Report saved to Firestore with ID:", docRef.id);
  return { duplicate: false, id: docRef.id };
};

const getReports = async () => {
  const snapshot = await db
    .collection(COLLECTION)
    .orderBy("createdAt", "desc")
    .get();

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
};

// Returns total report count & alert count (high/critical risk)
const getStats = async () => {
  const snapshot = await db.collection(COLLECTION).get();
  const docs = snapshot.docs.map((d) => d.data());
  const totalReports = docs.length;
  const alerts = docs.filter((d) =>
    ["High", "Critical"].includes(d.riskLevel)
  ).length;
  return { totalReports, alerts };
};

module.exports = {
  addReport,
  getReports,
  getStats,
};
