import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { RentRecord } from '@/types';
import { formatCurrency, formatDate, formatMonth } from '@/lib/utils';
import {
  Wallet,
  Search,
  Filter,
  CalendarDays,
  Loader2,
  ChevronRight,
  CheckCircle2,
  Clock3,
  AlertCircle,
  DollarSign,
  Plus,
  Edit,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { ListSkeleton } from '@/components/ui/LoadingScreen';

const STATUS_ICONS: Record<string, React.ReactNode> = {
  paid: <CheckCircle2 className="w-4 h-4 text-success" />,
  pending: <Clock3 className="w-4 h-4 text-warning" />,
  partial: <DollarSign className="w-4 h-4 text-info" />,
  overdue: <AlertCircle className="w-4 h-4 text-danger" />,
};

const STATUS_LABELS: Record<string, string> = {
  paid: 'Paid',
  pending: 'Pending',
  partial: 'Partial',
  overdue: 'Overdue',
};

const STATUS_BADGES: Record<string, string> = {
  paid: 'badge-success',
  pending: 'badge-warning',
  partial: 'badge-info',
  overdue: 'badge-danger',
};

export function RentPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'pending' | 'partial' | 'overdue'>('all');
  const [monthFilter, setMonthFilter] = useState<string>('');
  const [propertyFilter, setPropertyFilter] = useState<string>('');
  const [showRecordDialog, setShowRecordDialog] = useState(false);
  const [editingRecord, setEditingRecord] = useState<RentRecord | null>(null);

  const { data: response, isLoading, error } = useQuery({
    queryKey: ['rent-records', search, statusFilter, monthFilter, propertyFilter],
    queryFn: () =>
      api.get<{ data: RentRecord[]; total: number }>(
        `/rent-records?search=${encodeURIComponent(search)}&status=${statusFilter}&month=${monthFilter}&propertyId=${propertyFilter}`
      ),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<RentRecord> }) =>
      api.patch<RentRecord>(`/rent-records/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rent-records'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'landlord'] });
      toast.success('Rent record updated');
      setEditingRecord(null);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const records = response?.data || [];

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="page-title">Rent Records</h1>
            <p className="text-secondary-text">Manage monthly rent collection</p>
          </div>
        </div>
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <ListSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  const filteredRecords = records.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (monthFilter && r.billingMonth !== monthFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      return (
        r.tenancy?.tenant?.name?.toLowerCase().includes(s) ||
        r.tenancy?.property?.name?.toLowerCase().includes(s) ||
        r.tenancy?.unit?.unitNumber?.toLowerCase().includes(s)
      );
    }
    return true;
  });

  // Calculate summary
  const summary = filteredRecords.reduce(
    (acc, r) => {
      acc.total += r.amountDue;
      acc.paid += r.amountPaid;
      acc.pending += r.amountDue - r.amountPaid;
      if (r.status === 'overdue') acc.overdue += r.amountDue - r.amountPaid;
      return acc;
    },
    { total: 0, paid: 0, pending: 0, overdue: 0 }
  );

  return (
    <div className="page-container">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title">Rent Records</h1>
          <p className="text-secondary-text">Manage monthly rent collection</p>
        </div>
        <button className="btn-primary" disabled>
          <Plus className="w-4 h-4" />
          Add Record
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <SummaryCard
          title="Total Due"
          value={formatCurrency(summary.total)}
          icon={<Wallet className="w-5 h-5" />}
          color="aqua"
        />
        <SummaryCard
          title="Collected"
          value={formatCurrency(summary.paid)}
          icon={<CheckCircle2 className="w-5 h-5" />}
          color="success"
        />
        <SummaryCard
          title="Pending"
          value={formatCurrency(summary.pending)}
          icon={<Clock3 className="w-5 h-5" />}
          color="warning"
        />
        <SummaryCard
          title="Overdue"
          value={formatCurrency(summary.overdue)}
          icon={<AlertCircle className="w-5 h-5" />}
          color="danger"
        />
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-text" />
            <input
              type="text"
              placeholder="Search tenant, property, unit..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="input w-auto sm:w-36"
          >
            <option value="all">All Status</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="partial">Partial</option>
            <option value="overdue">Overdue</option>
          </select>
          <input
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="input w-auto sm:w-40"
          />
        </div>
      </div>

      {/* Records Table/List */}
      {filteredRecords.length === 0 ? (
        <div className="card empty-state py-12">
          <Wallet className="empty-state-icon" />
          <p className="empty-state-title">
            {search || statusFilter !== 'all' ? 'No records found' : 'No rent records yet'}
          </p>
          <p className="empty-state-description">
            {search || statusFilter !== 'all'
              ? 'Try adjusting your search or filters'
              : 'Rent records are created automatically when you add tenancies'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRecords.map((record) => (
            <RentRecordCard
              key={record.id}
              record={record}
              onEdit={() => setEditingRecord(record)}
            />
          ))}
        </div>
      )}

      {/* Edit Record Dialog */}
      {editingRecord && (
        <EditRentDialog
          record={editingRecord}
          onClose={() => setEditingRecord(null)}
          onSubmit={(data) => updateMutation.mutate({ id: editingRecord.id, data })}
          isSubmitting={updateMutation.isPending}
        />
      )}
    </div>
  );
}

function SummaryCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  color: 'aqua' | 'success' | 'warning' | 'danger';
}) {
  const colors: Record<string, string> = {
    aqua: 'text-aqua bg-aqua/10',
    success: 'text-success bg-success/10',
    warning: 'text-warning bg-warning/10',
    danger: 'text-danger bg-danger/10',
  };

  return (
    <div className="card-hover">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-secondary-text">{title}</p>
          <p className="text-2xl font-semibold text-primary-text mt-1">{value}</p>
        </div>
        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', colors[color])}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function RentRecordCard({
  record,
  onEdit,
}: {
  record: RentRecord;
  onEdit: () => void;
}) {
  const statusIcon = STATUS_ICONS[record.status] || STATUS_ICONS.pending;
  const statusLabel = STATUS_LABELS[record.status] || record.status;
  const statusBadge = STATUS_BADGES[record.status] || 'badge-neutral';

  return (
    <div className="card-hover p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <div className="w-12 h-12 rounded-lg bg-background flex items-center justify-center flex-shrink-0">
            {statusIcon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-medium text-primary-text truncate">
                {record.tenancy?.tenant?.name || 'Unknown Tenant'}
              </h3>
              <span className={cn('badge text-xs', statusBadge)}>{statusLabel}</span>
            </div>
            <div className="flex flex-wrap gap-3 text-sm text-secondary-text mt-1">
              <span className="flex items-center gap-1">
                <CalendarDays className="w-3.5 h-3.5" />
                {formatMonth(record.billingMonth)}
              </span>
              <span className="flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5" />
                {record.tenancy?.property?.name}
              </span>
              <span className="flex items-center gap-1">
                <DoorOpen className="w-3.5 h-3.5" />
                Unit {record.tenancy?.unit?.unitNumber}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4 text-right">
          <div>
            <p className="text-sm text-secondary-text">Due</p>
            <p className="font-semibold text-primary-text">{formatCurrency(record.amountDue)}</p>
          </div>
          <div>
            <p className="text-sm text-secondary-text">Paid</p>
            <p className="font-semibold text-success">{formatCurrency(record.amountPaid)}</p>
          </div>
          <button onClick={onEdit} className="btn-icon btn-secondary p-2">
            <Edit className="w-4 h-4" />
          </button>
        </div>
      </div>

      {record.remarks && (
        <div className="mt-3 pt-3 border-t border-border">
          <p className="text-sm text-secondary-text">{record.remarks}</p>
        </div>
      )}

      {record.paymentDate && (
        <div className="mt-3 pt-3 border-t border-border flex items-center gap-2 text-sm text-secondary-text">
          <CalendarDays className="w-3.5 h-3.5" />
          <span>Paid on {formatDate(record.paymentDate)}</span>
        </div>
      )}
    </div>
  );
}

// Need to import icons
import { Building2, DoorOpen } from 'lucide-react';

function EditRentDialog({
  record,
  onClose,
  onSubmit,
  isSubmitting,
}: {
  record: RentRecord;
  onClose: () => void;
  onSubmit: (data: Partial<RentRecord>) => void;
  isSubmitting: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-surface rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h2 className="text-lg font-semibold">Record Payment</h2>
          <button onClick={onClose} className="btn-icon p-1">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4">
          <div className="space-y-4 mb-6">
            <div>
              <p className="text-sm text-secondary-text">Tenant</p>
              <p className="font-medium text-primary-text">{record.tenancy?.tenant?.name}</p>
            </div>
            <div>
              <p className="text-sm text-secondary-text">Month</p>
              <p className="font-medium text-primary-text">{formatMonth(record.billingMonth)}</p>
            </div>
            <div>
              <p className="text-sm text-secondary-text">Amount Due</p>
              <p className="font-semibold text-primary-text text-lg">{formatCurrency(record.amountDue)}</p>
            </div>
            <div>
              <label className="label">Amount Received</label>
              <input
                type="number"
                min={0}
                max={record.amountDue}
                step={1}
                defaultValue={record.amountDue}
                className="input"
              />
            </div>
            <div>
              <label className="label">Payment Date</label>
              <input type="date" defaultValue={new Date().toISOString().split('T')[0]} className="input" />
            </div>
            <div>
              <label className="label">Remarks (optional)</label>
              <textarea className="input min-h-[80px] resize-y" placeholder="Payment reference, notes..." />
            </div>
          </div>
          <div className="flex gap-3 justify-end">
            <button onClick={onClose} className="btn-secondary">Cancel</button>
            <button className="btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Record Payment'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import { X } from 'lucide-react';