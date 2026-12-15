"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Sprout, Loader2 } from "lucide-react";
import {
  supabaseAuthService,
  SupabaseUserProfile,
  SignupPayload,
} from "@/lib/services/supabase-auth-service";
import { getSupabaseBrowserClient } from "@/lib/supabase";

interface AuthContextType {
  user: SupabaseUserProfile | null;
  isLoading: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  signup: (data: SignupPayload) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<SupabaseUserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const PROTECTED_ROUTES = ["/dashboard", "/sell-produce", "/ai-recommendations", "/profile-settings"];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SupabaseUserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname() || "/";

  const isProtectedRoute = PROTECTED_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  useEffect(() => {
    let active = true;

    const getInitialSession = async () => {
      try {
        const { user: currentUser } = await supabaseAuthService.getCurrentUser();
        if (active) {
          setUser(currentUser);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    getInitialSession();

    const client = getSupabaseBrowserClient();
    const authSubscription = client
      ? client.auth.onAuthStateChange(async (_event, session) => {
          if (!active) return;
          if (session?.user) {
            const { user: profile } = await supabaseAuthService.getCurrentUser();
            if (active && profile) {
              setUser(profile);
            }
          } else {
            setUser(null);
          }
          if (active) {
            setIsLoading(false);
          }
        })
      : null;

    return () => {
      active = false;
      authSubscription?.data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isLoading && !user && isProtectedRoute) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [isLoading, user, isProtectedRoute, pathname, router]);

  const login = async (email: string, password: string, rememberMe: boolean = true) => {
    const { success, user: userData, error } = await supabaseAuthService.login(
      email,
      password,
      rememberMe
    );
    if (!success) {
      throw new Error(error || "Login failed");
    }
    if (userData) {
      setUser(userData);
    }
    router.push("/dashboard");
    router.refresh();
  };

  const signup = async (data: SignupPayload) => {
    const { success, user: userData, error } = await supabaseAuthService.signup(data);
    if (!success) {
      throw new Error(error || "Failed to create account");
    }
    if (userData) {
      setUser(userData);
    }
    router.push("/dashboard");
    router.refresh();
  };

  const logout = async () => {
    const { success, error } = await supabaseAuthService.logout();
    if (!success) {
      console.error("Logout error:", error);
    }
    setUser(null);
    router.push("/login");
    router.refresh();
  };

  const updateProfile = async (data: Partial<SupabaseUserProfile>) => {
    if (!user) throw new Error("Not authenticated");

    const { success, user: updatedUser, error } = await supabaseAuthService.updateProfile(
      user.user_id,
      data
    );
    if (!success) {
      throw new Error(error || "Failed to update profile");
    }
    if (updatedUser) {
      setUser(updatedUser);
    }
  };

  const showProtectedGate = isProtectedRoute && (isLoading || !user);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, signup, logout, updateProfile }}>
      {showProtectedGate ? (
        <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground gap-3 p-6">
          <div className="w-12 h-12 rounded-xl bg-[#14452F] flex items-center justify-center shadow-sm">
            <Sprout className="w-7 h-7 text-[#FACC15] stroke-[2.2]" />
          </div>
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            <span>{isLoading ? "Loading your farmer account..." : "Redirecting to sign in..."}</span>
          </div>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
