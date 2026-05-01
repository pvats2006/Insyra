import { useAuthStore } from '../store/authStore'

export const useAuth = () => {
  const { user, profile, isAuthenticated, isLoading } = useAuthStore()
  
  return {
    user,
    profile,
    isAuthenticated,
    isLoading,
    displayName: profile?.full_name || user?.email || 'User',
    initials: (profile?.full_name || user?.email || 'U')
      .split(' ')
      .map(w => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2),
    accountType: profile?.account_type || 'individual',
    isOrganisation: profile?.account_type === 'organisation',
    plan: profile?.plan || 'free',
  }
}
