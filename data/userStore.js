const bcrypt = require("bcryptjs");
const { db } = require("../config/firebase");

const COLLECTION = "users";

const normalizeEmail = (email = "") => email.trim().toLowerCase();

const toIsoIfTimestamp = (value) => {
  if (value && typeof value.toDate === "function") {
    return value.toDate().toISOString();
  }
  return value;
};

const toUser = (doc) => {
  const data = doc.data();
  return {
    id: doc.id,
    ...data,
    createdAt: toIsoIfTimestamp(data.createdAt),
    updatedAt: toIsoIfTimestamp(data.updatedAt),
    subscriptionExpiry: toIsoIfTimestamp(data.subscriptionExpiry),
    dob: toIsoIfTimestamp(data.dob),
  };
};

const getUserByEmail = async (email) => {
  const normalizedEmail = normalizeEmail(email);
  const snapshot = await db
    .collection(COLLECTION)
    .where("email", "==", normalizedEmail)
    .limit(1)
    .get();

  if (snapshot.empty) return null;
  return toUser(snapshot.docs[0]);
};

const getUserById = async (id) => {
  const doc = await db.collection(COLLECTION).doc(id).get();
  if (!doc.exists) return null;
  return toUser(doc);
};

const createUser = async ({ name, email, password, gender, dob, address, phone }) => {
  const passwordHash = await bcrypt.hash(password, 12);
  const now = new Date().toISOString();

  const payload = {
    name: name.trim(),
    email: normalizeEmail(email),
    passwordHash,
    gender: gender || "other",
    dob: dob || null,
    address: address || "",
    phone: phone || "",
    uploadsUsed: 0,
    isSubscribed: false,
    subscriptionExpiry: null,
    createdAt: now,
    updatedAt: now,
  };

  const docRef = await db.collection(COLLECTION).add(payload);
  return { id: docRef.id, ...payload };
};

const comparePassword = async (password, passwordHash) => bcrypt.compare(password, passwordHash);

const updateUserById = async (id, updates) => {
  await db.collection(COLLECTION).doc(id).set(
    {
      ...updates,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
  return getUserById(id);
};

module.exports = {
  createUser,
  getUserByEmail,
  getUserById,
  comparePassword,
  updateUserById,
};
