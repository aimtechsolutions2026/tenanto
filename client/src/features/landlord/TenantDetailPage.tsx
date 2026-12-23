import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { Tenant, Tenancy, RentRecord } from '@/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  ArrowLeft,
  Edit,
  Plus,
  Home,
  DoorOpen,
  Wallet,
  CalendarDays,
  FileText,
  UserRound,
  Loader2,
  ChevronRight,
  MoreHorizontal,
  Building2,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { CardSkeleton, ListSkeleton } from '@/components/ui/LoadingScreen';

export function TenantDetailPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: tenant, isLoading, error } = useQuery({
    queryKey: ['tenant', tenantId],
    queryFn: async () => {
      const res = await api.get<
        | (Tenant & { currentTenancy?: Tenancy; tenancies?: Tenancy[] })
        | { data: Tenant & { currentTenancy?: Tenancy; tenancies?: Tenancy[] } }
      >(`/tenants/${tenantId}`);
      return 'data' in res ? res.data : res;
    },
    enabled: !!tenantId,
  });

  const { data: rentRecords, isLoading: rentLoading } = useQuery({
    queryKey: ['rent-records', 'tenant', tenantId],
    queryFn: () => api.get<{ data: RentRecord[] }>(`/rent-records?tenantId=${tenantId}`),
    enabled: !!tenantId,
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/tenants/${tenantId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
      toast.success('Tenant removed');
      navigate('/landlord/tenants');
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
        <div className="space-y-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    );
  }

  if (error || !tenant) {
    return (
      <div className="page-container">
        <div className="card text-center py-12">
          <UserRound className="w-12 h-12 text-danger mx-auto mb-4" />
          <h2 className="text-lg font-medium text-primary-text mb-2">Tenant not found</h2>
          <button onClick={() => navigate('/landlord/tenants')} className="btn-primary">
            Back to Tenants
          </button>
        </div>
      </div>
    );
  }

  const hasActiveTenancy = tenant.currentTenancy?.status === 'active';
  const tenancy = tenant.currentTenancy;
  const records = rentRecords?.data || [];

  return (
    <div className="page-container">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="btn-icon btn-secondary p-2">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-12 h-12 rounded-full bg-aqua/10 flex items-center justify-center text-aqua font-medium text-xl">
              {tenant.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="page-title">{tenant.name}</h1>
              <span className={cn('badge', hasActiveTenancy ? 'badge-success' : 'badge-neutral')}>
                {hasActiveTenancy ? 'Active Tenancy' : 'No Active Tenancy'}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <NavLink to={`/landlord/tenants/${tenantId}/edit`} className="btn-secondary">
            <Edit className="w-4 h-4" />
            Edit
          </NavLink>
          <button
            onClick={() => {
              if (confirm('Remove this tenant? This will not delete their tenancy history.')) {
                deleteMutation.mutate();
              }
            }}
            className="btn-secondary text-danger border-danger hover:bg-danger/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Profile Info */}
      <div className="grid gap-4 md:grid-cols-2 mb-6">
        <div className="card">
          <h3 className="section-title mb-4">Contact Information</h3>
          <div className="space-y-3">
            <div>
              <p className="text-sm text-secondary-text">Mobile</p>
              <p className="text-primary-text">{tenant.mobile}</p>
            </div>
            {tenant.email && (
              <div>
                <p className="text-sm text-secondary-text">Email</p>
                <p className="text-primary-text">{tenant.email}</p>
              </div>
            )}
            {tenant.address && (
              <div>
                <p className="text-sm text-secondary-text">Address</p>
                <p className="text-primary-text">{tenant.address}</p>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <h3 className="section-title mb-4">Current Tenancy</h3>
          {hasActiveTenancy && tenancy ? (
            <div className="space-y-3">
              <div>
                <p className="text-sm text-secondary-text">Property</p>
                <p className="font-medium text-primary-text">{tenancy.property?.name}</p>
              </div>
              <div>
                <p className="text-sm text-secondary-text">Unit</p>
                <p className="font-medium text-primary-text">{tenancy.unit?.unitNumber}</p>
              </div>
              <div>
                <p className="text-sm text-secondary-text">Monthly Rent</p>
                <p className="font-medium text-primary-text">{formatCurrency(tenancy.monthlyRent)}</p>
              </div>
              <div>
                <p className="text-sm text-secondary-text">Agreement Start</p>
                <p className="font-medium text-primary-text">{formatDate(tenancy.startDate)}</p>
              </div>
              {tenancy.endDate && (
                <div>
                  <p className="text-sm text-secondary-text">Agreement End</p>
                  <p className="font-medium text-primary-text">{formatDate(tenancy.endDate)}</p>
                </div>
              )}
              {tenancy.securityDeposit && (
                <div>
                  <p className="text-sm text-secondary-text">Security Deposit</p>
                  <p className="font-medium text-primary-text">{formatCurrency(tenancy.securityDeposit)}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="empty-state py-8">
              <Home className="empty-state-icon" />
              <p className="empty-state-title">No active tenancy</p>
              <p className="empty-state-description">This tenant doesn't have an active unit assignment.</p>
            </div>
          )}
        </div>
      </div>

      {/* Rent Records */}
      <div className="card mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="section-title">Rent Records</h2>
          <NavLink to={`/landlord/rent?tenantId=${tenantId}`} className="btn-secondary text-sm">
            <Wallet className="w-4 h-4" />
            View All
          </NavLink>
        </div>

        {rentLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => <ListSkeleton key={i} />)}
          </div>
        ) : records.length === 0 ? (
          <div className="empty-state py-8">
            <Wallet className="empty-state-icon" />
            <p className="empty-state-title">No rent records</p>
            <p className="empty-state-description">Rent records will appear here once tenancies are created.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {records.slice(0, 5).map((record) => (
              <RentRecordRow key={record.id} record={record} />
            ))}
            {records.length > 5 && (
              <NavLink to={`/landlord/rent?tenantId=${tenantId}`} className="btn-ghost text-sm w-full justify-center mt-2">
                View all {records.length} records
                <ChevronRight className="w-3 h-3" />
              </NavLink>
            )}
          </div>
        )}
      </div>

      {/* Tenancy History */}
      {tenant.tenancies && tenant.tenancies.length > 0 && (
        <div className="card">
          <h2 className="section-title mb-4">Tenancy History</h2>
          <div className="space-y-2">
            {tenant.tenancies.map((t) => (
              <TenancyHistoryRow key={t.id} tenancy={t} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function RentRecordRow({ record }: { record: RentRecord }) {
  const statusColors: Record<string, string> = {
    paid: 'badge-success',
    pending: 'badge-warning',
    partial: 'badge-info',
    overdue: 'badge-danger',
  };

  return (
    <div className="flex items-center justify-between p-3 bg-background rounded-lg">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-surface border border-border flex items-center justify-center">
          <Wallet className="w-5 h-5 text-secondary-text" />
        </div>
        <div>
          <p className="font-medium text-primary-text">{record.billingMonth}</p>
          <p className="text-sm text-secondary-text">Due: {formatDate(record.dueDate)}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className={cn('badge', statusColors[record.status] || 'badge-neutral')}>
          {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
        </span>
        <span className="font-semibold text-primary-text">{formatCurrency(record.amountDue)}</span>
      </div>
    </div>
  );
}

function TenancyHistoryRow({ tenancy }: { tenancy: Tenancy }) {
  const statusColors: Record<string, string> = {
    active: 'badge-success',
    upcoming: 'badge-info',
    ended: 'badge-neutral',
    terminated: 'badge-danger',
  };

  return (
    <div className="p-3 bg-background rounded-lg">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-medium text-primary-text">{tenancy.property?.name}</p>
          <p className="text-sm text-secondary-text">
            Unit {tenancy.unit?.unitNumber} • {formatDate(tenancy.startDate)}
            {tenancy.endDate ? ` – ${formatDate(tenancy.endDate)}` : ' – Present'}
          </p>
        </div>
        <div className="text-right">
          <span className={cn('badge', statusColors[tenancy.status] || 'badge-neutral')}>
            {tenancy.status.charAt(0).toUpperCase() + tenancy.status.slice(1)}
          </span>
          <p className="font-semibold text-primary-text mt-1">{formatCurrency(tenancy.monthlyRent)}/mo</p>
        </div>
      </div>
    </div>
  );
}