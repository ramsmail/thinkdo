import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../supabase/client';

interface AuthContextValue {
  session:  Session | null;
  loading:  boolean;
  signIn:   (email: string, password: string) => Promise<void>;
  signUp:   (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut:  () => Promise<void>;
}

// Password reset happens on the web for v1. The reset link opens the web
// /reset-password page, and the same account then signs in on mobile.
const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL;

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession()
      .then(({ data: { session } }) => setSession(session))
      .catch(console.error)
      .finally(() => setLoading(false));

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => setSession(session)
    );

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signUp = async (email: string, password: string) => {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
  };

  const resetPassword = async (email: string) => {
    if (!WEB_URL) throw new Error('Password reset is not configured (missing EXPO_PUBLIC_WEB_URL).');
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${WEB_URL}/api/auth/callback?next=/reset-password`,
    });
    if (error) throw error;
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ session, loading, signIn, signUp, resetPassword, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
