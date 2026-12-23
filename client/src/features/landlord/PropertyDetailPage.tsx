import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { Property, Unit } from '@/types';
import {
  Building2,
  ArrowLeft,
  Plus,
  Edit,
  Trash2,
  Home,
  Warehouse,
  Building,
  MapPin,
  DoorOpen,
  Users,
  Wallet,
  FileText,
  Loader2,
  ChevronRight,
  MoreHorizontal,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { CardSkeleton } from '@/components/ui/LoadingScreen';

const PROPERTY_TYPE_ICONS_LOCAL: Record<string, React.ReactNode> = {
  building: <Building className="w-4 h-4" />,
  warehouse: <Warehouse className="w-4 h-4" />,
  flat: <Home className="w-4 h-4" />,
  commercial: <Building2 className="w-4 h-4" />,
  other: <MapPin className="w-4 h-4" />,
};

const PROPERTY_TYPE_LABELS_LOCAL: Record<string, string> = {
  building: 'Building',
  warehouse: 'Warehouse',
  flat: 'Flat',
  commercial: 'Commercial',
  other: 'Other',
};

export function PropertyDetailPage() {
  const { propertyId } = useParams<{ propertyId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: property, isLoading, error } = useQuery({
    queryKey: ['property', propertyId],
    queryFn: async () => {
      const res = await api.get<Property | { data: Property }>(`/properties/${propertyId}`);
      return 'data' in res ? res.data : res;
    },
    enabled: !!propertyId,
  });

  const { data: unitsResponse, isLoading: unitsLoading } = useQuery({
    queryKey: ['units', propertyId],
    queryFn: () => api.get<{ data: Unit[] }>(`/properties/${propertyId}/units`),
    enabled: !!propertyId,
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/properties/${propertyId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['properties'] });
      toast.success('Property archived');
      navigate('/landlord/properties');
    },
    onError: (error: Error) => toast.error(error.message),
  });

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate(-1)} className="btn-icon btn-secondary p-2">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="page-title">Loading...</h1>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="page-container">
        <div className="card text-center py-12">
          <Building2 className="w-12 h-12 text-danger mx-auto mb-4" />
          <h2 className="text-lg font-medium text-primary-text mb-2">Property not found</h2>
          <button onClick={() => navigate('/landlord/properties')} className="btn-primary">
            Back to Properties
          </button>
        </div>
      </div>
    );
  }

  const typeIcon = PROPERTY_TYPE_ICONS_LOCAL[property.type] || PROPERTY_TYPE_ICONS_LOCAL.other;
  const typeLabel = PROPERTY_TYPE_LABELS_LOCAL[property.type] || property.type;
  const units = unitsResponse?.data || [];

  return (
    <div className="page-container">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="btn-icon btn-secondary p-2">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-10 h-10 rounded-lg bg-aqua/10 flex items-center justify-center text-aqua">
              {typeIcon}
            </div>
            <h1 className="page-title">{property.name}</h1>
            <span className="badge-neutral">{typeLabel}</span>
          </div>
          <p className="text-secondary-text">{property.address}</p>
        </div>
        <div className="flex items-center gap-2">
          <NavLink to={`/landlord/properties/${propertyId}/edit`} className="btn-secondary">
            <Edit className="w-4 h-4" />
            Edit
          </NavLink>
          <button
            onClick={() => {
              if (confirm('Archive this property? This action cannot be undone.')) {
                deleteMutation.mutate();
              }
            }}
            className="btn-secondary text-danger border-danger hover:bg-danger/5"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Property Info */}
      <div className="grid gap-4 md:grid-cols-2 mb-6">
        <div className="card">
          <h3 className="section-title mb-4">Details</h3>
          <div className="space-y-3">
            <div>
              <p className="text-sm text-secondary-text">Address</p>
              <p className="text-primary-text">{property.address}</p>
            </div>
            {property.description && (
              <div>
                <p className="text-sm text-secondary-text">Description</p>
                <p className="text-primary-text">{property.description}</p>
              </div>
            )}
            <div>
              <p className="text-sm text-secondary-text">Status</p>
              <span className={cn('badge', property.status === 'active' ? 'badge-success' : 'badge-neutral')}>
                {property.status === 'active' ? 'Active' : 'Archived'}
              </span>
            </div>
            <div>
              <p className="text-sm text-secondary-text">Created</p>
              <p className="text-primary-text">{new Date(property.createdAt).toLocaleDateString()}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="section-title mb-4">Quick Stats</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="p-3 bg-background rounded-lg">
              <p className="text-sm text-secondary-text">Total Units</p>
              <p className="text-2xl font-semibold text-primary-text">{units.length}</p>
            </div>
            <div className="p-3 bg-background rounded-lg">
              <p className="text-sm text-secondary-text">Occupied</p>
              <p className="text-2xl font-semibold text-success">
                {units.filter(u => u.tenancy?.status === 'active').length}
              </p>
            </div>
            <div className="p-3 bg-background rounded-lg">
              <p className="text-sm text-secondary-text">Vacant</p>
              <p className="text-2xl font-semibold text-warning">
                {units.filter(u => !u.tenancy || u.tenancy.status !== 'active').length}
              </p>
            </div>
            <div className="p-3 bg-background rounded-lg">
              <p className="text-sm text-secondary-text">Monthly Rent</p>
              <p className="text-2xl font-semibold text-primary-text">
                {/* Would calculate from active tenancies */}
                0
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Units Section */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="section-title">Units</h2>
          <button className="btn-primary" disabled>
            <Plus className="w-4 h-4" />
            Add Unit
          </button>
        </div>

        {unitsLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
          </div>
        ) : units.length === 0 ? (
          <div className="empty-state py-8">
            <DoorOpen className="empty-state-icon" />
            <p className="empty-state-title">No units yet</p>
            <p className="empty-state-description">Add units to this property to start managing tenants and rent.</p>
            <button className="btn-primary mt-4" disabled>
              <Plus className="w-4 h-4" />
              Add Unit
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {units.map((unit) => (
              <UnitCard key={unit.id} unit={unit} />
            ))}
          </div>
        )}
      </div>

      {/* Documents Section */}
      <div className="card mt-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="section-title">Documents</h2>
          <NavLink to={`/landlord/documents?propertyId=${propertyId}`} className="btn-secondary text-sm">
            <FileText className="w-4 h-4" />
            View All
          </NavLink>
        </div>
        <div className="empty-state py-8">
          <FileText className="empty-state-icon" />
          <p className="empty-state-title">No documents</p>
          <p className="empty-state-description">Upload ownership proofs, rental agreements, and other documents.</p>
        </div>
      </div>
    </div>
  );
}

function UnitCard({ unit }: { unit: Unit }) {
  const hasActiveTenancy = unit.tenancy?.status === 'active';
  const tenantName = unit.tenancy?.tenant?.name;

  return (
    <div className="card-hover p-4 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-lg bg-background flex items-center justify-center">
          <DoorOpen className="w-6 h-6 text-secondary-text" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-medium text-primary-text">{unit.unitNumber}</h3>
            <span className={cn('badge text-xs', hasActiveTenancy ? 'badge-success' : 'badge-neutral')}>
              {hasActiveTenancy ? 'Occupied' : 'Vacant'}
            </span>
          </div>
          <p className="text-sm text-secondary-text">
            {unit.floorName ? `Floor: ${unit.floorName} • ` : ''}
            {unit.type.replace('_', ' ')}
          </p>
          {hasActiveTenancy && tenantName && (
            <p className="text-sm text-primary-text">Tenant: {tenantName}</p>
          )}
        </div>
      </div>
      <NavLink to={`/landlord/tenants/${unit.tenancy?.tenantId}`} className="btn-secondary text-sm" disabled={!hasActiveTenancy}>
        {hasActiveTenancy ? 'View Tenant' : 'Assign Tenant'}
        <ChevronRight className="w-3 h-3" />
      </NavLink>
    </div>
  );
}