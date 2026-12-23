import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { Tenant, Tenancy } from '@/types';
import { formatCurrency } from '@/lib/utils';
import {
  Users,
  Plus,
  Search,
  Filter,
  MoreHorizontal,
  Edit,
  Trash2,
  Eye,
  Home,
  DoorOpen,
  Wallet,
  CalendarDays,
  Loader2,
  ChevronRight,
  Building2,
} from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { CardSkeleton, ListSkeleton } from '@/components/ui/LoadingScreen';

export function TenantsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);

  const { data: response, isLoading, error } = useQuery({
    queryKey: ['tenants', search, statusFilter],
    queryFn: () =>
      api.get<{ data: (Tenant & { currentTenancy?: Tenancy })[]; total: number }>(
        `/tenants?search=${encodeURIComponent(search)}&status=${statusFilter}`
      ),
  });

  const createMutation = useMutation({
    mutationFn: (data: Partial<Tenant>) => api.post<Tenant>('/tenants', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
      toast.success('Tenant added successfully');
      setShowAddDialog(false);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Tenant> }) =>
      api.patch<Tenant>(`/tenants/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
      toast.success('Tenant updated successfully');
      setEditingTenant(null);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/tenants/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
      toast.success('Tenant removed');
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const handleSubmit = (data: Partial<Tenant>) => {
    if (editingTenant) {
      updateMutation.mutate({ id: editingTenant.id, data });
    } else {
      createMutation.mutate({ ...data, landlordId: user!.id });
    }
  };

  const tenants = response?.data || [];

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="page-title">Tenants</h1>
            <p className="text-secondary-text">Manage your tenant directory</p>
          </div>
          <button className="btn-primary" disabled>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Add Tenant</span>
          </button>
        </div>
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <ListSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  const filteredTenants = tenants.filter((t) => {
    if (statusFilter !== 'all') {
      const isActive = t.currentTenancy?.status === 'active';
      if (statusFilter === 'active' && !isActive) return false;
      if (statusFilter === 'inactive' && isActive) return false;
    }
    if (search) {
      const s = search.toLowerCase();
      return (
        t.name.toLowerCase().includes(s) ||
        t.mobile.toLowerCase().includes(s) ||
        t.email?.toLowerCase().includes(s)
      );
    }
    return true;
  });

  return (
    <div className="page-container">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title">Tenants</h1>
          <p className="text-secondary-text">Manage your tenant directory</p>
        </div>
        <button onClick={() => setShowAddDialog(true)} className="btn-primary">
          <Plus className="w-4 h-4" />
          <span>Add Tenant</span>
        </button>
      </div>

      {/* Search and Filters */}
      <div className="card mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-text" />
            <input
              type="text"
              placeholder="Search tenants..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
            className="input w-auto sm:w-40"
          >
            <option value="all">All</option>
            <option value="active">Active Tenancy</option>
            <option value="inactive">No Active Tenancy</option>
          </select>
        </div>
      </div>

      {/* Tenants List */}
      {filteredTenants.length === 0 ? (
        <div className="card empty-state py-12">
          <Users className="empty-state-icon" />
          <p className="empty-state-title">
            {search || statusFilter !== 'all' ? 'No tenants found' : 'No tenants yet'}
          </p>
          <p className="empty-state-description">
            {search || statusFilter !== 'all'
              ? 'Try adjusting your search or filters'
              : 'Get started by adding your first tenant'}
          </p>
          {(!search && statusFilter === 'all') && (
            <button onClick={() => setShowAddDialog(true)} className="btn-primary mt-4">
              <Plus className="w-4 h-4" />
              Add Tenant
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTenants.map((tenant) => (
            <TenantCard
              key={tenant.id}
              tenant={tenant}
              onEdit={() => setEditingTenant(tenant)}
              onDelete={() => {
                if (confirm('Remove this tenant? This will not delete their tenancy history.')) {
                  deleteMutation.mutate(tenant.id);
                }
              }}
            />
          ))}
        </div>
      )}

      {/* Add/Edit Tenant Dialog */}
      {(showAddDialog || editingTenant) && (
        <TenantDialog
          tenant={editingTenant}
          onClose={() => {
            setShowAddDialog(false);
            setEditingTenant(null);
          }}
          onSubmit={handleSubmit}
          isSubmitting={createMutation.isPending || updateMutation.isPending}
        />
      )}
    </div>
  );
}

function TenantCard({
  tenant,
  onEdit,
  onDelete,
}: {
  tenant: Tenant & { currentTenancy?: Tenancy };
  onEdit: () => void;
  onDelete: () => void;
}) {
  const hasActiveTenancy = tenant.currentTenancy?.status === 'active';
  const tenancy = tenant.currentTenancy;

  return (
    <div className="card-hover group">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-aqua/10 flex items-center justify-center text-aqua font-medium">
          {tenant.name.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-medium text-primary-text truncate">{tenant.name}</h3>
            <span className={cn('badge text-xs', hasActiveTenancy ? 'badge-success' : 'badge-neutral')}>
              {hasActiveTenancy ? 'Active' : 'Inactive'}
            </span>
          </div>
          <div className="flex flex-wrap gap-4 text-sm text-secondary-text mt-1">
            <span className="flex items-center gap-1">
              <Phone className="w-3.5 h-3.5" />
              {tenant.mobile}
            </span>
            {tenant.email && (
              <span className="flex items-center gap-1 truncate">
                <Mail className="w-3.5 h-3.5" />
                {tenant.email}
              </span>
            )}
            {hasActiveTenancy && tenancy && (
              <span className="flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5" />
                {formatCurrency(tenancy.monthlyRent)}/mo
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onEdit}
            className="btn-icon p-1.5 text-secondary-text hover:text-primary-text hover:bg-background"
            aria-label="Edit tenant"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={onDelete}
            className="btn-icon p-1.5 text-secondary-text hover:text-danger hover:bg-danger/5"
            aria-label="Delete tenant"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {hasActiveTenancy && tenancy && (
        <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
          <div className="flex items-center gap-3 text-sm text-secondary-text">
            <span className="flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5" />
              {tenancy.property?.name}
            </span>
            <span className="flex items-center gap-1">
              <DoorOpen className="w-3.5 h-3.5" />
              Unit {tenancy.unit?.unitNumber}
            </span>
            <span className="flex items-center gap-1">
              <CalendarDays className="w-3.5 h-3.5" />
              Since {new Date(tenancy.startDate).toLocaleDateString()}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// Need to import icons
import { Phone, Mail } from 'lucide-react';

function TenantDialog({
  tenant,
  onClose,
  onSubmit,
  isSubmitting,
}: {
  tenant: Tenant | null;
  onClose: () => void;
  onSubmit: (data: Partial<Tenant>) => void;
  isSubmitting: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-surface rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h2 className="text-lg font-semibold">{tenant ? 'Edit Tenant' : 'Add Tenant'}</h2>
          <button onClick={onClose} className="btn-icon p-1">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4">
          <p className="text-secondary-text text-sm mb-4">
            Tenant form would go here with fields for name, mobile, email, address, avatar.
          </p>
          <div className="flex gap-3 justify-end">
            <button onClick={onClose} className="btn-secondary">Cancel</button>
            <button className="btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import { X } from 'lucide-react';