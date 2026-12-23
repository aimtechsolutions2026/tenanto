import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { NavLink } from 'react-router-dom';
import { api } from '@/services/api';
import { Property } from '@/types';
import { formatCurrency } from '@/lib/utils';
import {
  Building2,
  Plus,
  Search,
  Filter,
  MoreHorizontal,
  Edit,
  Trash2,
  Eye,
  Home,
  Warehouse,
  Building,
  MapPin,
  DoorOpen,
  Users,
  Wallet,
  Loader2,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { CardSkeleton, ListSkeleton } from '@/components/ui/LoadingScreen';

const PROPERTY_TYPE_ICONS: Record<string, React.ReactNode> = {
  building: <Building className="w-4 h-4" />,
  warehouse: <Warehouse className="w-4 h-4" />,
  flat: <Home className="w-4 h-4" />,
  commercial: <Building2 className="w-4 h-4" />,
  other: <MapPin className="w-4 h-4" />,
};

const PROPERTY_TYPE_LABELS: Record<string, string> = {
  building: 'Building',
  warehouse: 'Warehouse',
  flat: 'Flat',
  commercial: 'Commercial',
  other: 'Other',
};

export function PropertiesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'archived'>('all');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);

  const { data: response, isLoading, error } = useQuery({
    queryKey: ['properties', search, statusFilter],
    queryFn: () =>
      api.get<{ data: Property[]; total: number }>(
        `/properties?search=${encodeURIComponent(search)}&status=${statusFilter}`
      ),
  });

  const createMutation = useMutation({
    mutationFn: (data: Partial<Property>) => api.post<Property>('/properties', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      toast.success('Property created successfully');
      setShowAddDialog(false);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Property> }) =>
      api.patch<Property>(`/properties/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      toast.success('Property updated successfully');
      setEditingProperty(null);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/properties/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      toast.success('Property archived');
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const handleSubmit = (data: Partial<Property>) => {
    if (editingProperty) {
      updateMutation.mutate({ id: editingProperty.id, data });
    } else {
      createMutation.mutate({ ...data, landlordId: user!.id });
    }
  };

  const filteredProperties = response?.data.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      return (
        p.name.toLowerCase().includes(s) ||
        p.address.toLowerCase().includes(s) ||
        p.type.toLowerCase().includes(s)
      );
    }
    return true;
  }) || [];

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="page-title">Properties</h1>
            <p className="text-secondary-text">Manage your property portfolio</p>
          </div>
          <button className="btn-primary" disabled>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Add Property</span>
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title">Properties</h1>
          <p className="text-secondary-text">Manage your property portfolio</p>
        </div>
        <button onClick={() => setShowAddDialog(true)} className="btn-primary">
          <Plus className="w-4 h-4" />
          <span>Add Property</span>
        </button>
      </div>

      {/* Search and Filters */}
      <div className="card mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-text" />
            <input
              type="text"
              placeholder="Search properties..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'archived')}
            className="input w-auto sm:w-40"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {/* Properties Grid */}
      {filteredProperties.length === 0 ? (
        <div className="card empty-state py-12">
          <Building2 className="empty-state-icon" />
          <p className="empty-state-title">
            {search || statusFilter !== 'all' ? 'No properties found' : 'No properties yet'}
          </p>
          <p className="empty-state-description">
            {search || statusFilter !== 'all'
              ? 'Try adjusting your search or filters'
              : 'Get started by adding your first property'}
          </p>
          {(!search && statusFilter === 'all') && (
            <button onClick={() => setShowAddDialog(true)} className="btn-primary mt-4">
              <Plus className="w-4 h-4" />
              Add Property
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProperties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              onEdit={() => setEditingProperty(property)}
              onDelete={() => {
                if (confirm('Archive this property? This action cannot be undone.')) {
                  deleteMutation.mutate(property.id);
                }
              }}
            />
          ))}
        </div>
      )}

      {/* Add/Edit Property Dialog */}
      {(showAddDialog || editingProperty) && (
        <PropertyDialog
          property={editingProperty}
          onClose={() => {
            setShowAddDialog(false);
            setEditingProperty(null);
          }}
          onSubmit={handleSubmit}
          isSubmitting={createMutation.isPending || updateMutation.isPending}
        />
      )}
    </div>
  );
}

function PropertyCard({
  property,
  onEdit,
  onDelete,
}: {
  property: Property;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const typeIcon = PROPERTY_TYPE_ICONS[property.type] || PROPERTY_TYPE_ICONS.other;
  const typeLabel = PROPERTY_TYPE_LABELS[property.type] || property.type;

  return (
    <div className="card-hover group">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-aqua/10 flex items-center justify-center text-aqua">
            {typeIcon}
          </div>
          <div>
            <h3 className="font-medium text-primary-text truncate">{property.name}</h3>
            <span className="badge-neutral text-xs">{typeLabel}</span>
          </div>
        </div>
        <div className="relative">
          <button
            onClick={(e) => { e.stopPropagation(); onEdit(); }}
            className="btn-icon p-1.5 text-secondary-text hover:text-primary-text hover:bg-background"
            aria-label="Edit property"
          >
            <Edit className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex items-center gap-2 text-secondary-text">
          <MapPin className="w-4 h-4 flex-shrink-0" />
          <span className="truncate">{property.address}</span>
        </div>
        {property.description && (
          <p className="text-secondary-text line-clamp-2">{property.description}</p>
        )}
        <div className="flex items-center gap-4 text-secondary-text border-t border-border pt-2">
          <span className="flex items-center gap-1">
            <DoorOpen className="w-4 h-4" />
            {/* Units count would come from API */}
          </span>
          <span className="flex items-center gap-1">
            <Users className="w-4 h-4" />
            {/* Tenants count */}
          </span>
          <span className="flex items-center gap-1">
            <Wallet className="w-4 h-4" />
            {/* Monthly rent */}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
        <span className={cn('badge', property.status === 'active' ? 'badge-success' : 'badge-neutral')}>
          {property.status === 'active' ? 'Active' : 'Archived'}
        </span>
        <NavLink
          to={`/landlord/properties/${property.id}`}
          className="btn-secondary text-sm"
        >
          View Details
          <ChevronRight className="w-3 h-3" />
        </NavLink>
      </div>
    </div>
  );
}

function PropertyDialog({
  property,
  onClose,
  onSubmit,
  isSubmitting,
}: {
  property: Property | null;
  onClose: () => void;
  onSubmit: (data: Partial<Property>) => void;
  isSubmitting: boolean;
}) {
  // This would be a full form dialog - simplified for now
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-surface rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h2 className="text-lg font-semibold">{property ? 'Edit Property' : 'Add Property'}</h2>
          <button onClick={onClose} className="btn-icon p-1">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4">
          <p className="text-secondary-text text-sm mb-4">
            Property form would go here with fields for name, type, address, description, images.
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

// Need to import X icon
import { X } from 'lucide-react';