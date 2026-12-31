"use client";
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged, signOut as fbSignOut, User } from 'firebase/auth';
import { doc, getDoc, collection, onSnapshot } from 'firebase/firestore';

export interface ActiveChurch {
  id: string;
  name?: string;
  churchCode?: string;
  subdomain?: string;
  isParentOrganization?: boolean;
  parentChurchId?: string;
  whatsappIntegrationEnabled?: boolean;
  theme?: {
    primaryColor?: string;
    secondaryColor?: string;
    backgroundColor?: string;
    textColor?: string;
    logoUrl?: string;
    bannerUrl?: string;
  };
  subscription?: {
    status?: string;
    plan?: string;
    tier?: string;
    trialEndsAt?: any;
    validUntil?: any;
  };
  [key: string]: any;
}

interface AppContextValue {
  user: User | null;
  userData: any | null;
  member: any | null;
  activeChurch: ActiveChurch | null;
  primaryChurchId: string | null;
  churchId: string | null;
  isAdmin: boolean;
  isSuperAdminUser: boolean;
  isPlatformSuperAdmin: boolean;
  hasCareCellAccess: boolean;
  isImpersonating: boolean;
  impersonatedBranchName: string;
  viewMode: 'admin' | 'member';
  setViewMode: (mode: 'admin' | 'member') => void;
  impersonateBranch: (branchId: string, branchName: string) => Promise<void>;
  stopImpersonation: () => Promise<void>;
  signOut: () => Promise<void>;
  loading: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<any | null>(null);
  const [member, setMember] = useState<any | null>(null);
  const [primaryChurch, setPrimaryChurch] = useState<ActiveChurch | null>(null);
  const [impersonatedChurch, setImpersonatedChurch] = useState<ActiveChurch | null>(null);
  const [primaryChurchId, setPrimaryChurchId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isPlatformSuperAdmin, setIsPlatformSuperAdmin] = useState(false);
  const [hasCareCellAccess, setHasCareCellAccess] = useState(false);
  const [viewMode, setViewModeState] = useState<'admin' | 'member'>('member');
  const [loading, setLoading] = useState(true);

  const activeChurch = impersonatedChurch || primaryChurch;
  const churchId = activeChurch?.id || primaryChurchId;
  const isImpersonating = Boolean(impersonatedChurch);
  const impersonatedBranchName = impersonatedChurch?.name || '';

  const userTypeStr = String(member?.userType || userData?.userType || '').toUpperCase();
  const roleStr = String(member?.role || userData?.role || '').toUpperCase();
  const isSuperAdminUser =
    userTypeStr.includes('ADMIN') ||
    userTypeStr.includes('SUPER') ||
    roleStr.includes('ADMIN') ||
    roleStr.includes('SUPER') ||
    isPlatformSuperAdmin;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        setUser(null);
        setUserData(null);
        setMember(null);
        setPrimaryChurch(null);
        setImpersonatedChurch(null);
        setPrimaryChurchId(null);
        setIsAdmin(false);
        setIsPlatformSuperAdmin(false);
        setLoading(false);
        router.push('/');
        return;
      }

      setUser(currentUser);
      try {
        const userSnap = await getDoc(doc(db, 'users', currentUser.uid));
        if (userSnap.exists()) {
          const uData = userSnap.data();
          setUserData(uData);

          const uType = String(uData.userType || '').toUpperCase();
          const platformSuper =
            Boolean(uData.isPlatformSuperAdmin) ||
            Boolean(uData.isSuperAdmin) ||
            uType === 'SUPER_ADMIN' ||
            uType === 'SUPER ADMIN' ||
            uType === 'PLATFORM_ADMIN';
          setIsPlatformSuperAdmin(platformSuper);

          let adminFlag =
            platformSuper ||
            ['ADMIN', 'SUPER_ADMIN', 'SUPER ADMIN'].includes(uType) ||
            ['ADMIN', 'SUPER_ADMIN', 'SUPER ADMIN'].includes(String(uData.role || '').toUpperCase());

          const cid = uData.primaryChurchId;
          if (cid) {
            setPrimaryChurchId(cid);
            const churchSnap = await getDoc(doc(db, 'churches', cid));
            if (churchSnap.exists()) {
              setPrimaryChurch({ id: churchSnap.id, ...churchSnap.data() } as ActiveChurch);
            }

            const memberSnap = await getDoc(doc(db, 'churches', cid, 'members', currentUser.uid));
            if (memberSnap.exists()) {
              const mData = memberSnap.data();
              setMember({ id: memberSnap.id, ...mData });
              const mType = String(mData.userType || '').toUpperCase();
              const mRole = String(mData.role || '').toUpperCase();
              if (
                ['ADMIN', 'SUPER_ADMIN', 'SUPER ADMIN'].includes(mType) ||
                ['ADMIN', 'SUPER_ADMIN', 'SUPER ADMIN'].includes(mRole) ||
                mType.includes('ADMIN') ||
                mRole.includes('ADMIN')
              ) {
                adminFlag = true;
              }
              if (!uData.name && mData.name) {
                setUserData((prev: any) => ({ ...prev, name: mData.name }));
              }
            }
          }

          setIsAdmin(adminFlag);
          if (adminFlag) {
            setViewModeState('admin');
          }
        }
      } catch (err) {
        console.error('Error loading user/church context:', err);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  // Real-time Care Cell access listener (mirrors AdminNavigator.tsx)
  useEffect(() => {
    if (isSuperAdminUser) {
      setHasCareCellAccess(true);
      return;
    }
    if (!user?.uid || !churchId) {
      setHasCareCellAccess(false);
      return;
    }
    const unsub = onSnapshot(
      collection(db, 'churches', churchId, 'careCells'),
      (snap) => {
        const matching = snap.docs.some((d) => {
          const data = d.data() || {};
          const assigned = Array.isArray(data.assignedAdminIds) ? data.assignedAdminIds : [];
          return assigned.includes(user.uid) || data.leaderId === user.uid || data.assistantLeaderId === user.uid;
        });
        setHasCareCellAccess(matching);
      },
      (err) => {
        console.warn('Care Cells access listener error:', err);
      }
    );
    return () => unsub();
  }, [churchId, user?.uid, isSuperAdminUser]);

  const impersonateBranch = useCallback(async (branchId: string, branchName: string) => {
    try {
      const snap = await getDoc(doc(db, 'churches', branchId));
      if (snap.exists()) {
        setImpersonatedChurch({ id: snap.id, ...snap.data() } as ActiveChurch);
      } else {
        setImpersonatedChurch({ id: branchId, name: branchName });
      }
    } catch (err) {
      console.error('Failed to impersonate branch:', err);
      setImpersonatedChurch({ id: branchId, name: branchName });
    }
  }, []);

  const stopImpersonation = useCallback(async () => {
    setImpersonatedChurch(null);
  }, []);

  const setViewMode = useCallback(
    (mode: 'admin' | 'member') => {
      setViewModeState(mode);
      if (mode === 'member') {
        router.push('/dashboard');
      } else {
        router.push('/dashboard/admin');
      }
    },
    [router]
  );

  const signOut = useCallback(async () => {
    await fbSignOut(auth);
    router.push('/');
  }, [router]);

  return (
    <AppContext.Provider
      value={{
        user,
        userData,
        member,
        activeChurch,
        primaryChurchId,
        churchId,
        isAdmin,
        isSuperAdminUser,
        isPlatformSuperAdmin,
        hasCareCellAccess,
        isImpersonating,
        impersonatedBranchName,
        viewMode,
        setViewMode,
        impersonateBranch,
        stopImpersonation,
        signOut,
        loading,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}
