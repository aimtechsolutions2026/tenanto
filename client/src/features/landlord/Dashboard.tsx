import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { DashboardStats } from '@/types';
import { formatCurrency } from '@/lib/utils';
import {
  Building2,
  DoorOpen,
  Users,
  Wallet,
  Clock3,
  AlertCircle,
  TrendingUp,
  Plus,
  Home,
  ArrowRight,
  FileText,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { CardSkeleton, ListSkeleton } from '@/components/ui/LoadingScreen';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: string;
  trendUp?: boolean;
  href?: string;
  color?: 'aqua' | 'success' | 'warning' | 'danger' | 'info';
}

function StatCard({ title, value, icon, trend, trendUp, href, color = 'aqua' }: StatCardProps) {
  const iconColors: Record<string, string> = {
    aqua: 'text-aqua bg-aqua/10',
    success: 'text-success bg-success/10',
    warning: 'text-warning bg-warning/10',
    danger: 'text-danger bg-danger/10',
    info: 'text-info bg-info/10',
  };

  return (
    <NavLink
      to={href || '#'}
      className={cn(
        'card-hover flex items-start gap-4',
        href && 'cursor-pointer'
      )}
    >
      <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', iconColors[color])}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-secondary-text truncate">{title}</p>
        <p className="text-2xl font-semibold text-primary-text truncate">{value}</p>
        {trend && (
          <p className={cn('text-xs mt-1 flex items-center gap-1', trendUp ? 'text-success' : 'text-danger')}>
            {trendUp ? <TrendingUp className="w-3 h-3" /> : <TrendingUp className="w-3 h-3 rotate-180" />}
            <span>{trend}</span>
          </p>
        )}
      </div>
      {href && <ArrowRight className="w-5 h-5 text-secondary-text" />}
    </NavLink>
  );
}

interface ActionCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  href: string;
  color: 'aqua' | 'success' | 'warning' | 'danger' | 'info';
}

function ActionCard({ title, description, icon, href, color }: ActionCardProps) {
  const iconColors: Record<string, string> = {
    aqua: 'text-aqua bg-aqua/10',
    success: 'text-success bg-success/10',
    warning: 'text-warning bg-warning/10',
    danger: 'text-danger bg-danger/10',
    info: 'text-info bg-info/10',
  };

  return (
    <NavLink to={href} className="card-hover flex items-start gap-4">
      <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', iconColors[color])}>
        {icon}
      </div>
      <div className="flex-1">
        <h3 className="font-medium text-primary-text">{title}</h3>
        <p className="text-sm text-secondary-text mt-1">{description}</p>
      </div>
      <ArrowRight className="w-5 h-5 text-secondary-text" />
    </NavLink>
  );
}

export function LandlordDashboard() {
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['dashboard', 'landlord'],
    queryFn: () => api.get<DashboardStats>('/dashboard/landlord'),
  });

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="text-secondary-text">Welcome back! Here's your portfolio overview.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="card text-center py-8">
          <AlertCircle className="w-12 h-12 text-danger mx-auto mb-4" />
          <h2 className="text-lg font-medium text-primary-text mb-2">Failed to load dashboard</h2>
          <p className="text-secondary-text mb-4">Please try refreshing the page.</p>
        </div>
      </div>
    );
  }

  const s = stats!;

  return (
    <div className="page-container">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="text-secondary-text">Welcome back! Here's your portfolio overview.</p>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <StatCard
          title="Total Properties"
          value={s.totalProperties}
          icon={<Building2 className="w-6 h-6" />}
          href="/landlord/properties"
          color="aqua"
        />
        <StatCard
          title="Units"
          value={`${s.occupiedUnits} / ${s.totalUnits}`}
          icon={<DoorOpen className="w-6 h-6" />}
          href="/landlord/properties"
          trend={`${s.vacantUnits} vacant`}
          trendUp={s.vacantUnits === 0}
          color="info"
        />
        <StatCard
          title="Active Tenants"
          value={s.activeTenants}
          icon={<Users className="w-6 h-6" />}
          href="/landlord/tenants"
          color="success"
        />
        <StatCard
          title="Monthly Rent"
          value={formatCurrency(s.monthlyExpectedRent)}
          icon={<Wallet className="w-6 h-6" />}
          href="/landlord/rent"
          color="warning"
        />
      </div>

      {/* Rent Status & Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2 mb-6">
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title">Rent This Month</h2>
            <NavLink to="/landlord/rent" className="text-sm text-aqua font-medium hover:underline">
              View all
            </NavLink>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-success/5 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                  <Wallet className="w-5 h-5 text-success" />
                </div>
                <div>
                  <p className="font-medium text-primary-text">Paid</p>
                  <p className="text-sm text-secondary-text">{(s as any).paidThisMonthCount ?? 0} records</p>
                </div>
              </div>
              <p className="text-lg font-semibold text-success">{formatCurrency(s.paidThisMonth)}</p>
            </div>
            <div className="flex items-center justify-between p-3 bg-warning/5 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                  <Clock3 className="w-5 h-5 text-warning" />
                </div>
                <div>
                  <p className="font-medium text-primary-text">Pending</p>
                  <p className="text-sm text-secondary-text">{(s as any).pendingThisMonthCount ?? 0} records</p>
                </div>
              </div>
              <p className="text-lg font-semibold text-warning">{formatCurrency(s.pendingThisMonth)}</p>
            </div>
            <div className="flex items-center justify-between p-3 bg-danger/5 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-danger/10 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5 text-danger" />
                </div>
                <div>
                  <p className="font-medium text-primary-text">Overdue</p>
                  <p className="text-sm text-secondary-text">{(s as any).overdueThisMonthCount ?? 0} records</p>
                </div>
              </div>
              <p className="text-lg font-semibold text-danger">{formatCurrency(s.overdueThisMonth)}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <h2 className="section-title mb-4">Quick Actions</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <ActionCard
              title="Add Property"
              description="Create a new property with units"
              icon={<Building2 className="w-5 h-5" />}
              href="/landlord/properties"
              color="aqua"
            />
            <ActionCard
              title="Add Tenant"
              description="Register a new tenant and assign unit"
              icon={<Users className="w-5 h-5" />}
              href="/landlord/tenants"
              color="success"
            />
            <ActionCard
              title="Record Rent"
              description="Update payment status for this month"
              icon={<Wallet className="w-5 h-5" />}
              href="/landlord/rent"
              color="warning"
            />
            <ActionCard
              title="Upload Document"
              description="Add rental agreements, proofs, etc."
              icon={<FileText className="w-5 h-5" />}
              href="/landlord/documents"
              color="info"
            />
          </div>
        </div>
      </div>

      {/* Recent Activity Placeholder */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="section-title">Recent Activity</h2>
          <NavLink to="/landlord/rent" className="text-sm text-aqua font-medium hover:underline">
            View all
          </NavLink>
        </div>
        <div className="empty-state">
          <Home className="empty-state-icon" />
          <p className="empty-state-title">No recent activity</p>
          <p className="empty-state-description">Activity will appear here as you add properties, tenants, and record rent payments.</p>
        </div>
      </div>
    </div>
  );
}