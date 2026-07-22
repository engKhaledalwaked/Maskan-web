export interface User {
  id: string
  email?: string | null
  firstName: string
  lastName: string
  phone: string
  avatar?: string | null
  role: UserRole
  verified: boolean
  hasIdDocuments?: boolean
  identityStatus?: 'missing' | 'pending' | 'verified' | 'rejected'
  identityRejectionReason?: string | null
  createdAt: string
}

export type UserRole = 'tenant' | 'host' | 'admin'

export interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
}

export interface LoginCredentials {
  email?: string
  phone?: string
  password: string
}

export interface RegisterData {
  email?: string
  password: string
  firstName: string
  lastName: string
  phone: string
  role: UserRole
  interests?: string[]
}

export interface HostRegisterData extends RegisterData {
  idNumber: string
  propertyCount?: number
}
