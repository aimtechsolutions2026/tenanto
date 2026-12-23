import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { Document } from '@/types';
import { formatDate, formatCurrency } from '@/lib/utils';
import {
  FileText,
  Search,
  Filter,
  Loader2,
  ChevronRight,
  Download,
  Eye,
  Trash2,
  Upload,
  MoreHorizontal,
  Building2,
  UserRound,
  Home,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { ListSkeleton } from '@/components/ui/LoadingScreen';

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  ownership: <Home className="w-4 h-4" />,
  rental_agreement: <FileText className="w-4 h-4" />,
  identity_proof: <UserRound className="w-4 h-4" />,
  address_proof: <Building2 className="w-4 h-4" />,
  property_photo: <Home className="w-4 h-4" />,
  other: <AlertCircle className="w-4 h-4" />,
};

const CATEGORY_LABELS: Record<string, string> = {
  ownership: 'Ownership',
  rental_agreement: 'Rental Agreement',
  identity_proof: 'Identity Proof',
  address_proof: 'Address Proof',
  property_photo: 'Property Photo',
  other: 'Other',
};

export function DocumentsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | string>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'landlord_only' | 'shared_with_tenant'>('all');
  const [showUploadDialog, setShowUploadDialog] = useState(false);

  const { data: response, isLoading, error } = useQuery({
    queryKey: ['documents', search, categoryFilter, visibilityFilter],
    queryFn: () =>
      api.get<{ data: Document[]; total: number }>(
        `/documents?search=${encodeURIComponent(search)}&category=${categoryFilter}&visibility=${visibilityFilter}`
      ),
  });

  const uploadMutation = useMutation({
    mutationFn: (formData: FormData) => api.post<Document>('/documents', formData, { isFormData: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      toast.success('Document uploaded successfully');
      setShowUploadDialog(false);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/documents/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      toast.success('Document deleted');
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const documents = response?.data || [];

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="page-title">Documents</h1>
            <p className="text-secondary-text">Manage property and tenant documents</p>
          </div>
          <button className="btn-primary" disabled>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Upload</span>
          </button>
        </div>
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <ListSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  const filteredDocuments = documents.filter((d) => {
    if (categoryFilter !== 'all' && d.category !== categoryFilter) return false;
    if (visibilityFilter !== 'all' && d.visibility !== visibilityFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      return (
        d.originalName.toLowerCase().includes(s) ||
        d.category.toLowerCase().includes(s) ||
        d.propertyId?.toLowerCase().includes(s)
      );
    }
    return true;
  });

  return (
    <div className="page-container">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title">Documents</h1>
          <p className="text-secondary-text">Manage property and tenant documents</p>
        </div>
        <button onClick={() => setShowUploadDialog(true)} className="btn-primary">
          <Upload className="w-4 h-4" />
          <span>Upload Document</span>
        </button>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-text" />
            <input
              type="text"
              placeholder="Search documents..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="input w-auto sm:w-40"
          >
            <option value="all">All Categories</option>
            <option value="ownership">Ownership</option>
            <option value="rental_agreement">Rental Agreement</option>
            <option value="identity_proof">Identity Proof</option>
            <option value="address_proof">Address Proof</option>
            <option value="property_photo">Property Photo</option>
            <option value="other">Other</option>
          </select>
          <select
            value={visibilityFilter}
            onChange={(e) => setVisibilityFilter(e.target.value as typeof visibilityFilter)}
            className="input w-auto sm:w-40"
          >
            <option value="all">All Visibility</option>
            <option value="landlord_only">Landlord Only</option>
            <option value="shared_with_tenant">Shared with Tenant</option>
          </select>
        </div>
      </div>

      {/* Documents List */}
      {filteredDocuments.length === 0 ? (
        <div className="card empty-state py-12">
          <FileText className="empty-state-icon" />
          <p className="empty-state-title">
            {search || categoryFilter !== 'all' || visibilityFilter !== 'all' ? 'No documents found' : 'No documents yet'}
          </p>
          <p className="empty-state-description">
            {search || categoryFilter !== 'all' || visibilityFilter !== 'all'
              ? 'Try adjusting your search or filters'
              : 'Upload rental agreements, ownership proofs, identity documents, and more'}
          </p>
          {(!search && categoryFilter === 'all' && visibilityFilter === 'all') && (
            <button onClick={() => setShowUploadDialog(true)} className="btn-primary mt-4">
              <Upload className="w-4 h-4" />
              Upload Document
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredDocuments.map((doc) => (
            <DocumentCard
              key={doc.id}
              document={doc}
              onDownload={() => window.open(doc.url, '_blank')}
              onDelete={() => {
                if (confirm('Delete this document? This action cannot be undone.')) {
                  deleteMutation.mutate(doc.id);
                }
              }}
            />
          ))}
        </div>
      )}

      {/* Upload Dialog */}
      {showUploadDialog && (
        <UploadDialog onClose={() => setShowUploadDialog(false)} isSubmitting={uploadMutation.isPending} />
      )}
    </div>
  );
}

function DocumentCard({
  document,
  onDownload,
  onDelete,
}: {
  document: Document;
  onDownload: () => void;
  onDelete: () => void;
}) {
  const categoryIcon = CATEGORY_ICONS[document.category] || CATEGORY_ICONS.other;
  const categoryLabel = CATEGORY_LABELS[document.category] || document.category;
  const isShared = document.visibility === 'shared_with_tenant';

  return (
    <div className="card-hover p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <div className="w-12 h-12 rounded-lg bg-background flex items-center justify-center flex-shrink-0 text-secondary-text">
            {categoryIcon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-medium text-primary-text truncate">{document.originalName}</h3>
              <span className="badge-neutral text-xs">{categoryLabel}</span>
              {isShared && (
                <span className="badge-info text-xs">Shared</span>
              )}
            </div>
            <div className="flex flex-wrap gap-3 text-sm text-secondary-text mt-1">
              <span>{formatCurrency(document.size / 1024)} KB</span>
              <span>{document.mimeType}</span>
              <span>Uploaded {formatDate(document.createdAt)}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onDownload} className="btn-icon btn-secondary p-2" aria-label="Download">
            <Download className="w-4 h-4" />
          </button>
          <button onClick={onDelete} className="btn-icon btn-secondary p-2 text-danger hover:bg-danger/5" aria-label="Delete">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function UploadDialog({
  onClose,
  isSubmitting,
}: {
  onClose: () => void;
  isSubmitting: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-surface rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h2 className="text-lg font-semibold">Upload Document</h2>
          <button onClick={onClose} className="btn-icon p-1">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4">
          <p className="text-secondary-text text-sm mb-4">
            Document upload form would go here with file picker, category selector, visibility toggle, and related entity selection.
          </p>
          <div className="flex gap-3 justify-end">
            <button onClick={onClose} className="btn-secondary">Cancel</button>
            <button className="btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Uploading...' : 'Upload'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import { X } from 'lucide-react';