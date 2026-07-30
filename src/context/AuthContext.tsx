'use client';

import React, {
  createContext,
  use,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  User,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { auth, googleProvider, ALLOWED_EMAILS } from '@/lib/firebase';
import { createUser } from '@/lib/firestore';

function isAllowedUser(email: string | null): boolean {
  return email ? ALLOWED_EMAILS.includes(email) : false;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  isAllowedUser: (email: string | null) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function signInWithGoogleImpl(): Promise<void> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const userEmail = result.user.email;

    if (!isAllowedUser(userEmail)) {
      await firebaseSignOut(auth);
      throw new Error(
        'Pääsy estetty. Tämä sovellus on saatavilla vain valtuutetuille käyttäjille.'
      );
    }
  } catch (error) {
    console.error('Error signing in with Google:', error);
    throw error;
  }
}

async function signOutImpl(): Promise<void> {
  try {
    await firebaseSignOut(auth);
  } catch (error) {
    console.error('Error signing out:', error);
    throw error;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async user => {
      if (user && isAllowedUser(user.email)) {
        try {
          await createUser({
            email: user.email!,
            displayName: user.displayName || '',
            photoURL: user.photoURL,
            weeklyGymFrequency: 3,
            defaultSets: 3,
            defaultReps: 10,
          });
        } catch (error) {
          console.error('Error creating/updating user:', error);
        }
      }
      setUser(user);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      signInWithGoogle: signInWithGoogleImpl,
      signOut: signOutImpl,
      isAllowedUser,
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = use(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
