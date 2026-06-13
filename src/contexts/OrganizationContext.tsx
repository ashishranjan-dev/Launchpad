import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  getDoc,
} from 'firebase/firestore'
import { db } from '@/firebase/config'
import { useAuth } from './AuthContext'
import type { Organization, OrganizationMember, MemberRole } from '@/types'

interface OrganizationContextType {
  organizations: Organization[]
  currentOrg: Organization | null
  currentMember: OrganizationMember | null
  currentRole: MemberRole | null
  loadingOrgs: boolean
  switchOrganization: (orgId: string) => void
  canAdmin: boolean
  canEdit: boolean
  isOwner: boolean
}

const OrganizationContext = createContext<OrganizationContextType | null>(null)

export function useOrganization() {
  const ctx = useContext(OrganizationContext)
  if (!ctx) throw new Error('useOrganization must be used within OrganizationProvider')
  return ctx
}

const CURRENT_ORG_KEY = 'launchpad_current_org'

export function OrganizationProvider({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAuth()
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [currentOrgId, setCurrentOrgId] = useState<string | null>(
    () => localStorage.getItem(CURRENT_ORG_KEY)
  )
  const [currentOrg, setCurrentOrg] = useState<Organization | null>(null)
  const [currentMember, setCurrentMember] = useState<OrganizationMember | null>(null)
  const [loadingOrgs, setLoadingOrgs] = useState(true)

  // Load organizations user belongs to
  useEffect(() => {
    if (!currentUser) {
      setOrganizations([])
      setLoadingOrgs(false)
      return
    }
    const q = query(
      collection(db, 'organizationMembers'),
      where('userId', '==', currentUser.uid)
    )
    const unsub = onSnapshot(q, async (snap) => {
      const memberDocs = snap.docs.map(d => ({ id: d.id, ...d.data() } as OrganizationMember))
      const orgs: Organization[] = []
      for (const m of memberDocs) {
        const orgSnap = await getDoc(doc(db, 'organizations', m.organizationId))
        if (orgSnap.exists()) {
          orgs.push({ id: orgSnap.id, ...orgSnap.data() } as Organization)
        }
      }
      // Sort: Personal Workspace first
      orgs.sort((a, b) => {
        if (a.id.startsWith('personal_')) return -1
        if (b.id.startsWith('personal_')) return 1
        return a.name.localeCompare(b.name)
      })
      setOrganizations(orgs)

      // Auto-select org
      const savedId = localStorage.getItem(CURRENT_ORG_KEY)
      const validSaved = savedId && orgs.find(o => o.id === savedId)
      if (!validSaved && orgs.length > 0) {
        setCurrentOrgId(orgs[0].id)
        localStorage.setItem(CURRENT_ORG_KEY, orgs[0].id)
      }
      setLoadingOrgs(false)
    })
    return unsub
  }, [currentUser])

  // Load current org details + member record
  useEffect(() => {
    if (!currentOrgId || !currentUser) {
      setCurrentOrg(null)
      setCurrentMember(null)
      return
    }
    const org = organizations.find(o => o.id === currentOrgId) || null
    setCurrentOrg(org)

    const memberId = `${currentOrgId}_${currentUser.uid}`
    getDoc(doc(db, 'organizationMembers', memberId)).then(snap => {
      if (snap.exists()) {
        setCurrentMember({ id: snap.id, ...snap.data() } as OrganizationMember)
      }
    })
  }, [currentOrgId, organizations, currentUser])

  const switchOrganization = useCallback((orgId: string) => {
    setCurrentOrgId(orgId)
    localStorage.setItem(CURRENT_ORG_KEY, orgId)
  }, [])

  const currentRole = currentMember?.role ?? null
  const isOwner = currentRole === 'owner'
  const canAdmin = isOwner || currentRole === 'admin'
  const canEdit = canAdmin || currentRole === 'editor'

  return (
    <OrganizationContext.Provider value={{
      organizations,
      currentOrg,
      currentMember,
      currentRole,
      loadingOrgs,
      switchOrganization,
      canAdmin,
      canEdit,
      isOwner,
    }}>
      {children}
    </OrganizationContext.Provider>
  )
}
