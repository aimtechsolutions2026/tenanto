import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { TenantDashboardStats, RentRecord, Document } from '@/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  Home,
  CreditCard,
  FileText,
  Calendar,
  AlertCircle,
  CheckCircle,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function TenantDashboard() {
  const { data: stats } = useQuery({
    queryKey: ['tenant-dashboard-stats'],
    queryFn: async () => {
      const res = await api.get<any>('/tenant/dashboard');
      return res?.data ? { ...res, ...res.data } : res;
    },
  });

  const { data: upcomingPayments } = useQuery({
    queryKey: ['tenant-upcoming-payments'],
    queryFn: async () => {
      const res = await api.get<any>('/tenant/rent/upcoming', { params: { limit: 3 } });
      return (Array.isArray(res) ? res : res?.data || []) as RentRecord[];
    },
  });

  const { data: recentDocuments } = useQuery({
    queryKey: ['tenant-recent-documents'],
    queryFn: async () => {
      const res = await api.get<any>('/tenant/documents', { params: { limit: 3, sort: '-createdAt' } });
      return (Array.isArray(res) ? res : res?.data || []) as Document[];
    },
  });

  const { data: tenancy } = useQuery({
    queryKey: ['tenant-current-tenancy'],
    queryFn: async () => {
      const res = await api.get<any>('/tenant/tenancy/current');
      return res && 'data' in res ? res.data : res;
    },
  });

  if (!stats) return <DashboardSkeleton />;

  const overdueCount = stats.rentOverdueCount || 0;
  const nextPayment = upcomingPayments?.[0];
  const daysUntilDue = nextPayment ? Math.ceil((new Date(nextPayment.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : null;

  return (
    <div className="page-container">
      <div className="mb-6">
        <h1 className="page-title">Dashboard</h1>
        <p className="text-secondary-text">Welcome back! Here's an overview of your tenancy.</p>
      </div>

      {/* Current Tenancy Card */}
      {tenancy && (
        <div className="card mb-6 bg-aqua/5 border-aqua/20">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-aqua/10 flex items-center justify-center">
                <Home className="w-7 h-7 text-aqua" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-primary-text">Current Tenancy</h2>
                <p className="text-secondary-text">{tenancy.propertyName} - {tenancy.unitName}</p>
                <p className="text-sm text-secondary-text mt-1">
                  {formatDate(tenancy.startDate)} - {tenancy.endDate ? formatDate(tenancy.endDate) : 'Ongoing'}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-aqua">{formatCurrency(tenancy.monthlyRent)}</p>
              <p className="text-sm text-secondary-text">Monthly Rent</p>
            </div>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Monthly Rent"
          value={formatCurrency(stats.monthlyRent || 0)}
          icon={<CreditCard className="w-5 h-5" />}
          trend={stats.rentPaidThisMonth ? `+${formatCurrency(stats.rentPaidThisMonth)} paid` : undefined}
        />
        <StatCard
          title="Overdue Amount"
          value={formatCurrency(stats.overdueAmount || 0)}
          icon={<AlertCircle className="w-5 h-5" />}
          variant={stats.overdueAmount > 0 ? 'danger' : 'success'}
          trend={overdueCount > 0 ? `${overdueCount} overdue payment${overdueCount > 1 ? 's' : ''}` : 'All caught up'}
        />
        <StatCard
          title="Documents"
          value={stats.totalDocuments || 0}
          icon={<FileText className="w-5 h-5" />}
          trend={stats.unreadDocuments > 0 ? `${stats.unreadDocuments} unread` : 'All read'}
        />
        <StatCard
          title="Days Until Due"
          value={daysUntilDue !== null ? daysUntilDue : '—'}
          icon={<Calendar className="w-5 h-5" />}
          variant={daysUntilDue !== null && daysUntilDue <= 7 ? 'warning' : 'default'}
          trend={nextPayment ? `Due ${formatDate(nextPayment.dueDate)}` : 'No upcoming payments'}
        />
      </div>

      {/* Upcoming Payments & Recent Documents */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Upcoming Payments */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-primary-text">Upcoming Payments</h2>
            <a href="/tenant/rent" className="text-sm text-aqua hover:underline flex items-center gap-1">
              View All <ChevronRight className="w-4 h-4" />
            </a>
          </div>
          {!upcomingPayments?.length ? (
            <div className="text-center py-8 text-secondary-text">
              <CreditCard className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No upcoming payments</p>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingPayments.map((payment) => (
                <PaymentRow key={payment.id} payment={payment} />
              ))}
            </div>
          )}
        </div>

        {/* Recent Documents */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-primary-text">Recent Documents</h2>
            <a href="/tenant/documents" className="text-sm text-aqua hover:underline flex items-center gap-1">
              View All <ChevronRight className="w-4 h-4" />
            </a>
          </div>
          {!recentDocuments?.length ? (
            <div className="text-center py-8 text-secondary-text">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No documents yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentDocuments.map((doc) => (
                <DocumentRow key={doc.id} document={doc} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  trend,
  variant = 'default',
}: {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: string;
  variant?: 'default' | 'success' | 'warning' | 'danger';
}) {
  const variantColors = {
    default: 'text-primary-text',
    success: 'text-success',
    warning: 'text-warning',
    danger: 'text-danger',
  };

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-secondary-text">{title}</p>
          <p className={cn('text-2xl font-bold mt-1', variantColors[variant])}>{value}</p>
          {trend && <p className="text-xs text-secondary-text mt-1">{trend}</p>}
        </div>
        <div className="w-10 h-10 rounded-xl bg-aqua/10 flex items-center justify-center text-aqua">
          {icon}
        </div>
      </div>
    </div>
  );
}

function PaymentRow({ payment }: { payment: RentRecord }) {
  const daysUntilDue = Math.ceil((new Date(payment.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  const isOverdue = daysUntilDue < 0;
  const isDueSoon = daysUntilDue <= 7 && daysUntilDue >= 0;

  let statusColor = 'text-success';
  let StatusIcon = CheckCircle;
  if (isOverdue) {
    statusColor = 'text-danger';
    StatusIcon = AlertCircle;
  } else if (isDueSoon) {
    statusColor = 'text-warning';
    StatusIcon = Calendar;
  }

  return (
    <div className="flex items-center justify-between p-3 bg-background rounded-lg">
      <div className="flex items-center gap-3">
        <div className={cn('w-2 h-2 rounded-full', isOverdue ? 'bg-danger' : isDueSoon ? 'bg-warning' : 'bg-success')} />
        <div>
          <p className="font-medium text-primary-text">Rent Payment</p>
          <p className="text-sm text-secondary-text">Due {formatDate(payment.dueDate)}</p>
        </div>
      </div>
      <div className="text-right">
        <p className="font-semibold text-primary-text">{formatCurrency(payment.amount)}</p>
        <p className={cn('text-xs', statusColor)}><StatusIcon className="w-3 h-3 inline" /> {isOverdue ? 'Overdue' : isDueSoon ? `${daysUntilDue} days left` : 'Upcoming'}</p>
      </div>
    </div>
  );
}

function DocumentRow({ document }: { document: Document }) {
  return (
    <div className="flex items-center justify-between p-3 bg-background rounded-lg">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-aqua/10 flex items-center justify-center">
          <FileText className="w-5 h-5 text-aqua" />
        </div>
        <div>
          <p className="font-medium text-primary-text truncate max-w-[200px]">{document.name}</p>
          <p className="text-sm text-secondary-text">{document.category} • {formatDate(document.createdAt)}</p>
        </div>
      </div>
      <span className="badge-secondary">{document.category}</span>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="page-container">
      <div className="mb-6">
        <div className="h-8 w-48 bg-background rounded animate-pulse mb-2"></div>
        <div className="h-4 w-64 bg-background rounded animate-pulse"></div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="card p-4 animate-pulse">
            <div className="h-4 w-24 bg-background rounded mb-2"></div>
            <div className="h-8 w-32 bg-background rounded"></div>
          </div>
        ))}
      </div>
      <div className="grid md:grid-cols-2 gap-6">
        {[1, 2].map((i) => (
          <div key={i} className="card animate-pulse p-4">
            <div className="h-6 w-32 bg-background rounded mb-4"></div>
            <div className="space-y-3">
              {[1, 2, 3].map((j) => (
                <div key={j} className="h-16 bg-background rounded"></div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}