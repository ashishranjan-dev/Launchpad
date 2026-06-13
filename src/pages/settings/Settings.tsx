import { useState } from 'react'
import { doc, updateDoc } from 'firebase/firestore'
import { updateProfile } from 'firebase/auth'
import { db } from '@/firebase/config'
import { useAuth } from '@/contexts/AuthContext'
import { useOrganization } from '@/contexts/OrganizationContext'
import { Avatar } from '@/components/ui/Avatar'
import { User, Bell, Shield, Building2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Settings() {
  const { currentUser, userProfile } = useAuth()
  const { currentOrg, isOwner } = useOrganization()
  const [name, setName] = useState(userProfile?.name ?? '')
  const [savingProfile, setSavingProfile] = useState(false)
  const [activeTab, setActiveTab] = useState<'profile' | 'org' | 'notifications' | 'security'>('profile')

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentUser) return
    setSavingProfile(true)
    try {
      await updateProfile(currentUser, { displayName: name })
      await updateDoc(doc(db, 'users', currentUser.uid), { name })
      toast.success('Profile updated')
    } catch { toast.error('Failed to update profile') }
    finally { setSavingProfile(false) }
  }

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'org', label: 'Organization', icon: Building2 },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
  ] as const

  return (
    <div className="max-w-3xl animate-fade-in">
      {/* Tab Nav */}
      <div className="flex gap-1 mb-6 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl w-fit">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeTab === id ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <div className="card p-6 space-y-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">Profile Information</h2>
            <div className="flex items-center gap-4 mb-6">
              <Avatar name={userProfile?.name ?? 'U'} photoURL={userProfile?.photoURL} size="lg" />
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">{userProfile?.name}</p>
                <p className="text-sm text-slate-500">{userProfile?.email}</p>
              </div>
            </div>
            <form onSubmit={handleSaveProfile} className="space-y-4 max-w-md">
              <div>
                <label className="label">Display Name</label>
                <input className="input" value={name} onChange={e => setName(e.target.value)} required />
              </div>
              <div>
                <label className="label">Email Address</label>
                <input className="input opacity-50 cursor-not-allowed" value={userProfile?.email ?? ''} disabled />
                <p className="text-xs text-slate-400 mt-1">Email cannot be changed here.</p>
              </div>
              <button type="submit" disabled={savingProfile} className="btn btn-primary">
                {savingProfile ? 'Saving…' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Org Tab */}
      {activeTab === 'org' && (
        <div className="card p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Organization Settings</h2>
          {currentOrg ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-lg text-sm">
                <div><p className="text-slate-400 text-xs mb-0.5">Name</p><p className="font-medium">{currentOrg.name}</p></div>
                <div><p className="text-slate-400 text-xs mb-0.5">Role</p><p className="font-medium capitalize">{isOwner ? 'Owner' : 'Member'}</p></div>
                <div className="col-span-2"><p className="text-slate-400 text-xs mb-0.5">Description</p><p className="font-medium">{currentOrg.description || 'No description'}</p></div>
              </div>
              {!isOwner && (
                <div className="border border-red-200 dark:border-red-800 rounded-lg p-4">
                  <p className="text-sm font-semibold text-red-700 dark:text-red-400 mb-1">Leave Organization</p>
                  <p className="text-xs text-slate-500 mb-3">You will lose access to all projects in this organization.</p>
                  <button className="btn btn-danger py-1.5 px-3 text-sm">Leave Organization</button>
                </div>
              )}
            </div>
          ) : (
            <p className="text-slate-400 text-sm">No organization selected.</p>
          )}
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <div className="card p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">Notification Preferences</h2>
          <div className="space-y-4">
            {[
              { label: 'Test failures', desc: 'Get notified when tests fail' },
              { label: 'Issue assignments', desc: 'Get notified when an issue is assigned to you' },
              { label: 'Member invites', desc: 'Get notified when someone joins your org' },
              { label: 'Project updates', desc: 'Get notified on project status changes' },
            ].map(({ label, desc }) => (
              <label key={label} className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{label}</p>
                  <p className="text-xs text-slate-400">{desc}</p>
                </div>
                <div className="relative">
                  <input type="checkbox" className="sr-only peer" defaultChecked />
                  <div className="w-10 h-5 bg-slate-200 dark:bg-slate-700 peer-checked:bg-primary-600 rounded-full transition-colors" />
                  <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-5 shadow-sm" />
                </div>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Security Tab */}
      {activeTab === 'security' && (
        <div className="card p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Security</h2>
          <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg text-sm space-y-2">
            <p className="font-medium text-slate-900 dark:text-slate-100">Authentication</p>
            <p className="text-slate-500">Signed in via {currentUser?.providerData[0]?.providerId === 'google.com' ? 'Google' : 'Email/Password'}</p>
          </div>
          <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-4">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">Change Password</p>
            <p className="text-xs text-slate-500 mb-3">Use Firebase Console or a password reset email to change your password.</p>
            <button className="btn btn-secondary py-1.5 px-3 text-sm">Request Password Reset</button>
          </div>
        </div>
      )}
    </div>
  )
}
