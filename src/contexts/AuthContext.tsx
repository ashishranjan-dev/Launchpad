import React, { createContext, useContext, useEffect, useState } from 'react'
import {
  User as FirebaseUser,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth'
import { doc, setDoc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { auth, db } from '@/firebase/config'
import type { User } from '@/types'

interface AuthContextType {
  currentUser: FirebaseUser | null
  userProfile: User | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, name: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

async function createOrUpdateUserDoc(firebaseUser: FirebaseUser) {
  const ref = doc(db, 'users', firebaseUser.uid)
  const snap = await getDoc(ref)
  if (!snap.exists()) {
    await setDoc(ref, {
      uid: firebaseUser.uid,
      name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
      email: firebaseUser.email,
      photoURL: firebaseUser.photoURL,
      createdAt: serverTimestamp(),
      lastLogin: serverTimestamp(),
    })
    const orgRef = doc(db, 'organizations', `personal_${firebaseUser.uid}`)
    await setDoc(orgRef, {
      name: 'My Workspace',
      description: 'Personal workspace',
      logo: null,
      ownerId: firebaseUser.uid,
      createdAt: serverTimestamp(),
    })
    const memberRef = doc(db, 'organizationMembers', `personal_${firebaseUser.uid}_${firebaseUser.uid}`)
    await setDoc(memberRef, {
      organizationId: `personal_${firebaseUser.uid}`,
      userId: firebaseUser.uid,
      role: 'owner',
      joinedAt: serverTimestamp(),
    })
  } else {
    await updateDoc(ref, { lastLogin: serverTimestamp() })
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null)
  const [userProfile, setUserProfile] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Handle redirect result first (for signInWithRedirect flow)
    getRedirectResult(auth).then(async result => {
      if (result?.user) {
        await createOrUpdateUserDoc(result.user)
      }
    }).catch(() => {
      // No pending redirect or already handled — ignore
    })

    const unsub = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user)
      if (user) {
        await createOrUpdateUserDoc(user)
        const snap = await getDoc(doc(db, 'users', user.uid))
        if (snap.exists()) setUserProfile({ uid: snap.id, ...snap.data() } as User)
      } else {
        setUserProfile(null)
      }
      setLoading(false)
    })
    return unsub
  }, [])

  const signIn = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password)
  }

  const signUp = async (email: string, password: string, name: string) => {
    const { user } = await createUserWithEmailAndPassword(auth, email, password)
    await updateProfile(user, { displayName: name })
  }

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider()
    try {
      await signInWithPopup(auth, provider)
    } catch (err: any) {
      if (
        err.code === 'auth/popup-blocked' ||
        err.code === 'auth/popup-closed-by-user' ||
        err.code === 'auth/unauthorized-domain'
      ) {
        await signInWithRedirect(auth, provider)
        return
      }
      throw err
    }
  }

  const logout = async () => {
    await signOut(auth)
  }

  return (
    <AuthContext.Provider value={{ currentUser, userProfile, loading, signIn, signUp, signInWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
