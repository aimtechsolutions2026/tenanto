export interface User {
  id: string;
  name: string;
  email?: string;
  mobile: string;
  role: 'landlord' | 'tenant';
  avatar?: string;
  status: 'active' | 'inactive' | 'pending';
  createdAt: string;
  updatedAt: string;
}

export interface Property {
  id: string;
  landlordId: string;
  name: string;
  type: 'building' | 'warehouse' | 'flat' | 'commercial' | 'other';
  address: string;
  description?: string;
  images: string[];
  status: 'active' | 'archived';
  createdAt: string;
  updatedAt: string;
}

export interface Unit {
  id: string;
  landlordId: string;
  propertyId: string;
  floorName?: string;
  unitNumber: string;
  type: 'room' | 'flat' | 'shop' | 'warehouse_section' | 'office' | 'other';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Tenant {
  id: string;
  landlordId: string;
  name: string;
  mobile: string;
  email?: string;
  address?: string;
  avatar?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Tenancy {
  id: string;
  landlordId: string;
  tenantId: string;
  propertyId: string;
  unitId: string;
  monthlyRent: number;
  startDate: string;
  endDate?: string;
  securityDeposit?: number;
  status: 'upcoming' | 'active' | 'ended' | 'terminated';
  notes?: string;
  createdAt: string;
  updatedAt: string;
  // Populated fields
  tenant?: Tenant;
  property?: Property;
  unit?: Unit;
}

export interface RentRecord {
  id: string;
  landlordId: string;
  tenancyId: string;
  billingMonth: string; // YYYY-MM format
  amountDue: number;
  amountPaid: number;
  dueDate: string;
  paymentDate?: string;
  status: 'pending' | 'paid' | 'partial' | 'overdue';
  remarks?: string;
  createdAt: string;
  updatedAt: string;
  // Populated fields
  tenancy?: Tenancy;
}

export interface Document {
  id: string;
  landlordId: string;
  propertyId?: string;
  tenantId?: string;
  tenancyId?: string;
  category: 'ownership' | 'rental_agreement' | 'identity_proof' | 'address_proof' | 'property_photo' | 'other';
  originalName: string;
  storagePublicId: string;
  url: string;
  visibility: 'landlord_only' | 'shared_with_tenant';
  mimeType: string;
  size: number;
  uploadedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStats {
  totalProperties: number;
  totalUnits: number;
  occupiedUnits: number;
  vacantUnits: number;
  activeTenants: number;
  monthlyExpectedRent: number;
  paidThisMonth: number;
  pendingThisMonth: number;
  overdueThisMonth: number;
}

export interface TenantDashboardData {
  property?: Property;
  unit?: Unit;
  tenancy?: Tenancy;
  currentRentRecord?: RentRecord;
  previousRentRecords: RentRecord[];
  sharedDocuments: Document[];
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}