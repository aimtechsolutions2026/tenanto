import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { Tenancy, Property, Unit } from '@/types';
import { formatDate } from '@/lib/utils';
import {
  Home,
  MapPin,
  Calendar,
  Users,
  Wifi,
  Car,
  Key,
  Mail,
  Phone,
  Building2,
  ChevronRight,
  ExternalLink,
  FileText,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function TenantPropertyPage() {
  const { data: tenancy } = useQuery({
    queryKey: ['tenant-current-tenancy'],
    queryFn: async () => {
      const res = await api.get<any>('/tenant/tenancy/current');
      return (res && 'data' in res ? res.data : res) as Tenancy | null;
    },
  });

  const { data: property } = useQuery({
    queryKey: ['tenant-property'],
    queryFn: async () => {
      const res = await api.get<any>('/tenant/property');
      return (res && 'data' in res ? res.data : res) as Property | null;
    },
    enabled: !!tenancy?.propertyId,
  });

  const { data: unit } = useQuery({
    queryKey: ['tenant-unit'],
    queryFn: async () => {
      const res = await api.get<any>('/tenant/unit');
      return (res && 'data' in res ? res.data : res) as Unit | null;
    },
    enabled: !!tenancy?.unitId,
  });

  if (!tenancy) return <PropertySkeleton />;

  return (
    <div className="page-container">
      <div className="mb-6">
        <h1 className="page-title">My Property</h1>
        <p className="text-secondary-text">Details about your current rental property and unit</p>
      </div>

      {/* Property Overview Card */}
      <div className="card mb-6 bg-aqua/5 border-aqua/20">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1">
            <div className="w-16 h-16 rounded-xl bg-aqua/10 flex items-center justify-center">
              <Home className="w-8 h-8 text-aqua" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-primary-text">{property?.name || 'Property Name'}</h2>
              <p className="text-secondary-text flex items-center gap-2 mt-1">
                <MapPin className="w-4 h-4" />
                {property?.address}, {property?.city}, {property?.state} {property?.postalCode}
              </p>
              <div className="flex flex-wrap gap-4 mt-2 text-sm text-secondary-text">
                <span className="flex items-center gap-1">
                  <Building2 className="w-4 h-4" />
                  {property?.propertyType || 'Residential'}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  Lease: {formatDate(tenancy.startDate)} - {tenancy.endDate ? formatDate(tenancy.endDate) : 'Ongoing'}
                </span>
              </div>
            </div>
          </div>
          <div className="text-right md:text-end">
            <p className="text-2xl font-bold text-aqua">{tenancy.monthlyRent ? `₹${tenancy.monthlyRent.toLocaleString()}` : '—'}</p>
            <p className="text-sm text-secondary-text">Monthly Rent</p>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Unit Details */}
        <div className="md:col-span-2 space-y-6">
          <div className="card">
            <h3 className="text-lg font-semibold text-primary-text mb-4 pb-3 border-b border-border">Unit Details</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <DetailItem label="Unit Number" value={unit?.unitNumber || tenancy.unitName} icon={<Key className="w-4 h-4" />} />
              <DetailItem label="Unit Type" value={unit?.type || 'Standard'} icon={<Home className="w-4 h-4" />} />
              <DetailItem label="Floor" value={unit?.floor ? `${unit.floor}` : '—'} icon={<Building2 className="w-4 h-4" />} />
              <DetailItem label="Area" value={unit?.area ? `${unit.area} sq ft` : '—'} icon={<MapPin className="w-4 h-4" />} />
              <DetailItem label="Bedrooms" value={unit?.bedrooms ? `${unit.bedrooms}` : '—'} icon={<Users className="w-4 h-4" />} />
              <DetailItem label="Bathrooms" value={unit?.bathrooms ? `${unit.bathrooms}` : '—'} icon={<Users className="w-4 h-4" />} />
              <DetailItem label="Furnishing" value={unit?.furnishingStatus || 'Unfurnished'} icon={<Key className="w-4 h-4" />} />
              <DetailItem label="Status" value={<UnitStatusBadge status={unit?.status || 'occupied'} />} icon={<CheckCircle className="w-4 h-4" />} />
            </div>
          </div>

          {/* Amenities */}
          {(unit?.amenities || property?.amenities) && (
            <div className="card">
              <h3 className="text-lg font-semibold text-primary-text mb-4 pb-3 border-b border-border">Amenities</h3>
              <div className="flex flex-wrap gap-2">
                {[
                  ...(unit?.amenities || []),
                  ...(property?.amenities || []).filter(a => !unit?.amenities?.includes(a))
                ].map((amenity) => (
                  <AmenityTag key={amenity} name={amenity} />
                ))}
              </div>
            </div>
          )}

          {/* Property Description */}
          {property?.description && (
            <div className="card">
              <h3 className="text-lg font-semibold text-primary-text mb-4 pb-3 border-b border-border">About the Property</h3>
              <p className="text-secondary-text whitespace-pre-line">{property.description}</p>
            </div>
          )}
        </div>

        {/* Sidebar - Landlord Contact & Quick Actions */}
        <div className="space-y-6">
          <div className="card">
            <h3 className="text-lg font-semibold text-primary-text mb-4 pb-3 border-b border-border">Landlord Contact</h3>
            {tenancy.landlord && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-aqua/10 flex items-center justify-center text-aqua font-medium">
                    {tenancy.landlord.name?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-primary-text">{tenancy.landlord.name}</p>
                    <p className="text-sm text-secondary-text">Property Owner</p>
                  </div>
                </div>
                <div className="space-y-2 pt-2 border-t border-border">
                  {tenancy.landlord.email && (
                    <a href={`mailto:${tenancy.landlord.email}`} className="flex items-center gap-2 text-sm text-secondary-text hover:text-aqua">
                      <Mail className="w-4 h-4" />
                      {tenancy.landlord.email}
                    </a>
                  )}
                  {tenancy.landlord.mobile && (
                    <a href={`tel:${tenancy.landlord.mobile}`} className="flex items-center gap-2 text-sm text-secondary-text hover:text-aqua">
                      <Phone className="w-4 h-4" />
                      {tenancy.landlord.mobile}
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-primary-text mb-4 pb-3 border-b border-border">Quick Actions</h3>
            <div className="space-y-2">
              <QuickAction
                icon={<FileText className="w-4 h-4" />}
                label="View Documents"
                href="/tenant/documents"
                description="Lease, agreements & more"
              />
              <QuickAction
                icon={<CreditCard className="w-4 h-4" />}
                label="Payment History"
                href="/tenant/rent"
                description="View all rent payments"
              />
              <QuickAction
                icon={<Calendar className="w-4 h-4" />}
                label="Upcoming Payments"
                href="/tenant/rent"
                description="Check due dates"
              />
              <QuickAction
                icon={<Mail className="w-4 h-4" />}
                label="Contact Landlord"
                href={`mailto:${tenancy.landlord?.email}`}
                description="Send a message"
              />
            </div>
          </div>

          {/* Lease Info */}
          <div className="card">
            <h3 className="text-lg font-semibold text-primary-text mb-4 pb-3 border-b border-border">Lease Information</h3>
            <div className="space-y-3">
              <LeaseInfoRow label="Lease Start" value={formatDate(tenancy.startDate)} icon={<Calendar className="w-4 h-4" />} />
              <LeaseInfoRow label="Lease End" value={tenancy.endDate ? formatDate(tenancy.endDate) : 'Month-to-month'} icon={<Calendar className="w-4 h-4" />} />
              <LeaseInfoRow label="Deposit Paid" value={tenancy.depositPaid ? `₹${tenancy.depositAmount?.toLocaleString()}` : 'Not paid'} icon={<Key className="w-4 h-4" />} />
              <LeaseInfoRow label="Payment Day" value={`Day ${tenancy.paymentDay || 1} of each month`} icon={<Calendar className="w-4 h-4" />} />
              <LeaseInfoRow label="Payment Method" value={tenancy.paymentMethod || 'Bank Transfer'} icon={<Mail className="w-4 h-4" />} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailItem({ label, value, icon }: { label: string; value: string | React.ReactNode; icon: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-8 h-8 rounded-lg bg-aqua/10 flex items-center justify-center text-aqua flex-shrink-0 mt-0.5">
        {icon}
      </div>
      <div>
        <p className="text-xs text-secondary-text uppercase tracking-wide">{label}</p>
        <p className="text-primary-text font-medium">{typeof value === 'string' ? value : value}</p>
      </div>
    </div>
  );
}

function AmenityTag({ name }: { name: string }) {
  const amenityIcons: Record<string, React.ReactNode> = {
    wifi: <Wifi className="w-3 h-3" />,
    parking: <Car className="w-3 h-3" />,
    ac: <Wifi className="w-3 h-3" />,
    heating: <Wifi className="w-3 h-3" />,
    laundry: <Wifi className="w-3 h-3" />,
    gym: <Users className="w-3 h-3" />,
    pool: <Wifi className="w-3 h-3" />,
    security: <Key className="w-3 h-3" />,
    elevator: <Building2 className="w-3 h-3" />,
    balcony: <Home className="w-3 h-3" />,
  };

  const icon = amenityIcons[name.toLowerCase()] || <CheckCircle className="w-3 h-3" />;

  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-background rounded-full text-sm text-secondary-text border border-border">
      {icon}
      {name.charAt(0).toUpperCase() + name.slice(1)}
    </span>
  );
}

function UnitStatusBadge({ status }: { status: string }) {
  const statusConfig: Record<string, { label: string; className: string }> = {
    occupied: { label: 'Occupied', className: 'badge-success' },
    vacant: { label: 'Vacant', className: 'badge-warning' },
    maintenance: { label: 'Maintenance', className: 'badge-info' },
    reserved: { label: 'Reserved', className: 'badge-secondary' },
  };

  const config = statusConfig[status] || { label: status, className: 'badge-secondary' };
  return <span className={config.className}>{config.label}</span>;
}

function QuickAction({ icon, label, href, description }: { icon: React.ReactNode; label: string; href: string; description: string }) {
  return (
    <a href={href} className="flex items-center gap-3 p-3 bg-background rounded-lg hover:bg-background/50 transition-colors group">
      <div className="w-10 h-10 rounded-lg bg-aqua/10 flex items-center justify-center text-aqua group-hover:bg-aqua/20 transition-colors">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-primary-text truncate">{label}</p>
        <p className="text-xs text-secondary-text truncate">{description}</p>
      </div>
      <ExternalLink className="w-4 h-4 text-secondary-text group-hover:text-aqua transition-colors" />
    </a>
  );
}

function LeaseInfoRow({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 rounded-lg bg-background flex items-center justify-center text-secondary-text">
        {icon}
      </div>
      <div className="flex-1">
        <p className="text-xs text-secondary-text uppercase tracking-wide">{label}</p>
        <p className="text-primary-text font-medium">{value}</p>
      </div>
    </div>
  );
}

import { CheckCircle, CreditCard } from 'lucide-react';

function PropertySkeleton() {
  return (
    <div className="page-container">
      <div className="mb-6">
        <div className="h-8 w-48 bg-background rounded animate-pulse mb-2"></div>
        <div className="h-4 w-64 bg-background rounded animate-pulse"></div>
      </div>
      <div className="card animate-pulse mb-6 h-32"></div>
      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card animate-pulse p-6 h-64"></div>
          ))}
        </div>
        <div className="space-y-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card animate-pulse p-6 h-48"></div>
          ))}
        </div>
      </div>
    </div>
  );
}