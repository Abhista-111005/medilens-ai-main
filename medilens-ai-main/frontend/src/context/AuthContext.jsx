import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/firebaseConfig';

const AuthContext = createContext(null);

/**
 * Provides global auth state + Firestore user profile to the entire app.
 * Blocks rendering until Firebase resolves the initial auth check (prevents flash of login page).
 */
export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null); // Firestore users/{uid} document
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // onAuthStateChanged persists the session across page refreshes automatically
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);

      if (user) {
        // Fetch the Firestore profile doc to get name, gender, dob, etc.
        try {
          const profileSnap = await getDoc(doc(db, 'users', user.uid));
          setUserProfile(profileSnap.exists() ? profileSnap.data() : null);
        } catch (err) {
          console.error('Failed to fetch user profile:', err);
          setUserProfile(null);
        }
      } else {
        setUserProfile(null);
      }

      setLoading(false);
    });
    return unsubscribe; // cleanup listener on unmount
  }, []);

  const value = { currentUser, userProfile, loading };

  // Don't render children until we know the auth state — prevents flicker
  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

/**
 * Hook to access current user, userProfile, and loading state anywhere in the app.
 * Usage: const { currentUser, userProfile } = useAuth();
 */
export function useAuth() {
  return useContext(AuthContext);
}
