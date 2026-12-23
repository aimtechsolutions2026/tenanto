import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { RentRecord } from '@/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  CreditCard,
  Calendar,
  CheckCircle,
  AlertCircle,
  Clock,
  Download,
  Filter,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function TenantRentPage() {
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'pending' | 'overdue' | 'partial'>('all');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [showFilters, setShowFilters] = useState(false);

  const { data: payments, isLoading } = useQuery({
    queryKey: ['tenant-rent-payments', statusFilter, sortOrder],
    queryFn: async () => {
      const res = await api.get<any>('/tenant/rent', {
        params: {
          status: statusFilter !== 'all' ? statusFilter : undefined,
          sort: sortOrder === 'desc' ? '-dueDate' : 'dueDate',
        },
      });
      return (Array.isArray(res) ? res : res?.data || []) as RentRecord[];
    },
  });

  const { data: summary } = useQuery({
    queryKey: ['tenant-rent-summary'],
    queryFn: async () => {
      const res = await api.get<any>('/tenant/rent/summary');
      return res && 'data' in res ? res.data : res;
    },
  });

  const paidThisMonth = payments?.filter(p => p.status === 'paid' && new Date(p.paidDate!).getMonth() === new Date().getMonth()).length || 0;
  const overduePayments = payments?.filter(p => p.status === 'overdue').length || 0;
  const upcomingPayments = payments?.filter(p => p.status === 'pending').length || 0;
  const totalPaid = payments?.filter(p => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0) || 0;

  return (
    <div className="page-container">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-title">Rent Payments</h1>
            <p className="text-secondary-text">View your payment history and upcoming dues</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="btn-secondary flex items-center gap-2"
            >
              <Filter className="w-4 h-4" />
              Filters
            </button>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <SummaryCard
          title="Paid This Month"
          value={paidThisMonth}
          icon={<CheckCircle className="w-5 h-5" />}
          color="text-success"
        />
        <SummaryCard
          title="Overdue"
          value={overduePayments}
          icon={<AlertCircle className="w-5 h-5" />}
          color={overduePayments > 0 ? 'text-danger' : 'text-success'}
        />
        <SummaryCard
          title="Upcoming"
          value={upcomingPayments}
          icon={<Calendar className="w-5 h-5" />}
          color="text-aqua"
        />
        <SummaryCard
          title="Total Paid"
          value={formatCurrency(totalPaid)}
          icon={<CreditCard className="w-5 h-5" />}
          color="text-primary-text"
        />
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="card mb-6 animate-slide-down">
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-secondary-text">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="input w-auto"
              >
                <option value="all">All</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="overdue">Overdue</option>
                <option value="partial">Partial</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-secondary-text">Sort:</span>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
                className="input w-auto"
              >
                <option value="desc">Newest First</option>
                <option value="asc">Oldest First</option>
              </select>
            </div>
            <button
              onClick={() => {
                setStatusFilter('all');
                setSortOrder('desc');
              }}
              className="btn-ghost text-sm"
            >
              Clear Filters
            </button>
          </div>
        </div>
      )}

      {/* Payments List */}
      <div className="card">
        {isLoading ? (
          <PaymentListSkeleton />
        ) : payments?.length === 0 ? (
          <div className="text-center py-12">
            <CreditCard className="w-16 h-16 mx-auto mb-4 text-secondary-text/50" />
            <h3 className="text-lg font-medium text-primary-text mb-1">No payments found</h3>
            <p className="text-secondary-text">{statusFilter !== 'all' ? 'Try changing your filters' : 'No rent payments recorded yet'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Period</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Due Date</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Amount</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Status</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Paid Date</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Actions</th>
                </tr>
              </thead>
              <tbody>
                {payments?.map((payment) => (
                  <PaymentRow key={payment.id} payment={payment} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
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
  value: string | number;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-secondary-text">{title}</p>
          <p className={cn('text-2xl font-bold mt-1', color)}>{value}</p>
        </div>
        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', color.replace('text-', 'bg-').replace('text-', 'bg-') + '/10')}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function PaymentRow({ payment }: { payment: RentRecord }) {
  const isOverdue = payment.status === 'overdue';
  const isPaid = payment.status === 'paid';
  const isPending = payment.status === 'pending';
  const isPartial = payment.status === 'partial';

  const getStatusBadge = () => {
    switch (payment.status) {
      case 'paid':
        return <span className="badge-success flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Paid</span>;
      case 'overdue':
        return <span className="badge-danger flex items-center gap-1"><AlertCircle className="w-3 h-3" /> Overdue</span>;
      case 'pending':
        return <span className="badge-warning flex items-center gap-1"><Clock className="w-3 h-3" /> Pending</span>;
      case 'partial':
        return <span className="badge-info flex items-center gap-1"><Clock className="w-3 h-3" /> Partial</span>;
      default:
        return <span className="badge-secondary">{payment.status}</span>;
    }
  };

  const daysOverdue = isOverdue
    ? Math.ceil((Date.now() - new Date(payment.dueDate).getTime()) / (1000 * 60 * 60 * 24))
    : null;

  return (
    <tr className="border-b border-border last:border-0 hover:bg-background/50 transition-colors">
      <td className="py-4 px-4">
        <p className="font-medium text-primary-text">{payment.period}</p>
        {payment.notes && <p className="text-sm text-secondary-text truncate max-w-xs">{payment.notes}</p>}
      </td>
      <td className="py-4 px-4">
        <p className={cn('text-primary-text', isOverdue && 'text-danger')}>
          {formatDate(payment.dueDate)}
        </p>
        {isOverdue && (
          <p className="text-xs text-danger mt-1">{daysOverdue} day{daysOverdue !== 1 ? 's' : ''} overdue</p>
        )}
      </td>
      <td className="py-4 px-4">
        <p className="font-semibold text-primary-text">{formatCurrency(payment.amount)}</p>
        {isPartial && payment.paidAmount && (
          <p className="text-sm text-secondary-text">Paid: {formatCurrency(payment.paidAmount)}</p>
        )}
      </td>
      <td className="py-4 px-4">{getStatusBadge()}</td>
      <td className="py-4 px-4">
        {payment.paidDate ? (
          <p className="text-primary-text">{formatDate(payment.paidDate)}</p>
        ) : (
          <p className="text-secondary-text">—</p>
        )}
      </td>
      <td className="py-4 px-4">
        <div className="flex items-center gap-2">
          {payment.receiptUrl && (
            <a
              href={payment.receiptUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost p-2"
              title="Download Receipt"
            >
              <Download className="w-4 h-4" />
            </a>
          )}
          {isPending && (
            <button className="btn-primary text-sm px-3 py-1.5">
              Pay Now
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

function PaymentListSkeleton() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-border">
            <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Period</th>
            <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Due Date</th>
            <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Amount</th>
            <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Status</th>
            <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Paid Date</th>
            <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Actions</th>
          </tr>
        </thead>
        <tbody>
          {[1, 2, 3, 4, 5].map((i) => (
            <tr key={i} className="border-b border-border animate-pulse">
              <td className="py-4 px-4"><div className="h-4 w-32 bg-background rounded"></div></td>
              <td className="py-4 px-4"><div className="h-4 w-24 bg-background rounded"></div></td>
              <td className="py-4 px-4"><div className="h-4 w-20 bg-background rounded"></div></td>
              <td className="py-4 px-4"><div className="h-6 w-20 bg-background rounded-full"></div></td>
              <td className="py-4 px-4"><div className="h-4 w-24 bg-background rounded"></div></td>
              <td className="py-4 px-4"><div className="h-8 w-20 bg-background rounded"></div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}