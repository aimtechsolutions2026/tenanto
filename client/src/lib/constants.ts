export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? '/api/v1' : 'https://tenanto-api.onrender.com/api/v1');

export const ROUTES = {
  // Public
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',

  // Landlord
  LANDLORD_DASHBOARD: '/landlord',
  LANDLORD_PROPERTIES: '/landlord/properties',
  LANDLORD_PROPERTY_DETAIL: (id: string) => `/landlord/properties/${id}`,
  LANDLORD_TENANTS: '/landlord/tenants',
  LANDLORD_TENANT_DETAIL: (id: string) => `/landlord/tenants/${id}`,
  LANDLORD_RENT: '/landlord/rent',
  LANDLORD_DOCUMENTS: '/landlord/documents',
  LANDLORD_PROFILE: '/landlord/profile',
  LANDLORD_SETTINGS: '/landlord/settings',

  // Tenant
  TENANT_DASHBOARD: '/tenant',
  TENANT_PROPERTY: '/tenant/property',
  TENANT_RENT: '/tenant/rent',
  TENANT_DOCUMENTS: '/tenant/documents',
  TENANT_PROFILE: '/tenant/profile',
} as const;

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'accessToken',
  REFRESH_TOKEN: 'refreshToken',
  USER: 'user',
} as const;

export const PROPERTY_TYPES = [
  'building',
  'warehouse',
  'flat',
  'commercial',
  'other',
] as const;

export const UNIT_TYPES = [
  'room',
  'flat',
  'shop',
  'warehouse_section',
  'office',
  'other',
] as const;

export const DOCUMENT_CATEGORIES = [
  'ownership',
  'rental_agreement',
  'identity_proof',
  'address_proof',
  'property_photo',
  'other',
] as const;

export const DOCUMENT_VISIBILITY = [
  'landlord_only',
  'shared_with_tenant',
] as const;

export const TENANCY_STATUS = [
  'upcoming',
  'active',
  'ended',
  'terminated',
] as const;

export const RENT_STATUS = [
  'pending',
  'paid',
  'partial',
  'overdue',
] as const;

export const USER_ROLES = [
  'landlord',
  'tenant',
] as const;