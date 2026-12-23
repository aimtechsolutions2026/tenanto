import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { Document } from '@/types';
import { formatDate, formatFileSize } from '@/lib/utils';
import {
  FileText,
  Search,
  Filter,
  Download,
  Eye,
  ChevronDown,
  Paperclip,
  Image,
  FileSpreadsheet,
  FileCode,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const DOCUMENT_CATEGORIES = [
  'all',
  'lease',
  'agreement',
  'receipt',
  'notice',
  'correspondence',
  'maintenance',
  'other',
] as const;

export function TenantDocumentsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<typeof DOCUMENT_CATEGORIES[number]>('all');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  const { data: documents, isLoading } = useQuery({
    queryKey: ['tenant-documents', searchQuery, categoryFilter, sortOrder],
    queryFn: async () => {
      const res = await api.get<any>('/tenant/documents', {
        params: {
          search: searchQuery || undefined,
          category: categoryFilter !== 'all' ? categoryFilter : undefined,
          sort: sortOrder === 'desc' ? '-createdAt' : 'createdAt',
        },
      });
      return (Array.isArray(res) ? res : res?.data || []) as Document[];
    },
  });

  const filteredDocuments = documents || [];

  return (
    <div className="page-container">
      <div className="mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="page-title">Documents</h1>
            <p className="text-secondary-text">Access your lease, receipts, and other important documents</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode(viewMode === 'list' ? 'grid' : 'list')}
              className="btn-ghost p-2"
              aria-label={viewMode === 'list' ? 'Grid view' : 'List view'}
            >
              {viewMode === 'list' ? (
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="7" height="7" rx="1" />
                  <rect x="14" y="3" width="7" height="7" rx="1" />
                  <rect x="3" y="14" width="7" height="7" rx="1" />
                  <rect x="14" y="14" width="7" height="7" rx="1" />
                </svg>
              ) : (
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="card mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-text" />
            <input
              type="text"
              placeholder="Search documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input pl-10"
            />
          </div>
          <div className="flex items-center gap-2 sm:ml-auto">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
              className="input w-auto"
            >
              {DOCUMENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'all' ? 'All Categories' : cat.charAt(0).toUpperCase() + cat.slice(1)}
                </option>
              ))}
            </select>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
              className="input w-auto"
            >
              <option value="desc">Newest First</option>
              <option value="asc">Oldest First</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-secondary-text">
          {filteredDocuments.length} document{filteredDocuments.length !== 1 ? 's' : ''} found
        </p>
      </div>

      {/* Documents List/Grid */}
      <div className="card">
        {isLoading ? (
          <DocumentListSkeleton viewMode={viewMode} />
        ) : filteredDocuments.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="w-16 h-16 mx-auto mb-4 text-secondary-text/50" />
            <h3 className="text-lg font-medium text-primary-text mb-1">No documents found</h3>
            <p className="text-secondary-text">
              {searchQuery || categoryFilter !== 'all'
                ? 'Try adjusting your search or filters'
                : 'No documents uploaded yet'}
            </p>
          </div>
        ) : viewMode === 'list' ? (
          <DocumentList documents={filteredDocuments} />
        ) : (
          <DocumentGrid documents={filteredDocuments} />
        )}
      </div>
    </div>
  );
}

function DocumentList({ documents }: { documents: Document[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-border">
            <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Document</th>
            <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Category</th>
            <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Size</th>
            <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Uploaded</th>
            <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Actions</th>
          </tr>
        </thead>
        <tbody>
          {documents.map((doc) => (
            <DocumentListRow key={doc.id} document={doc} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DocumentListRow({ document }: { document: Document }) {
  const categoryConfig: Record<string, { label: string; className: string }> = {
    lease: { label: 'Lease', className: 'badge-aqua' },
    agreement: { label: 'Agreement', className: 'badge-secondary' },
    receipt: { label: 'Receipt', className: 'badge-success' },
    notice: { label: 'Notice', className: 'badge-warning' },
    correspondence: { label: 'Correspondence', className: 'badge-info' },
    maintenance: { label: 'Maintenance', className: 'badge-secondary' },
    other: { label: 'Other', className: 'badge-secondary' },
  };

  const config = categoryConfig[document.category] || { label: document.category, className: 'badge-secondary' };

  return (
    <tr className="border-b border-border last:border-0 hover:bg-background/50 transition-colors">
      <td className="py-4 px-4">
        <div className="flex items-center gap-3">
          <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center', getFileTypeColor(document.mimeType))}>
            {getFileIcon(document.mimeType)}
          </div>
          <div>
            <p className="font-medium text-primary-text truncate max-w-xs">{document.name}</p>
            {document.description && (
              <p className="text-sm text-secondary-text truncate max-w-xs">{document.description}</p>
            )}
          </div>
        </div>
      </td>
      <td className="py-4 px-4">
        <span className={config.className}>{config.label}</span>
      </td>
      <td className="py-4 px-4 text-secondary-text">
        {document.fileSize ? formatFileSize(document.fileSize) : '—'}
      </td>
      <td className="py-4 px-4 text-secondary-text">
        {formatDate(document.createdAt)}
      </td>
      <td className="py-4 px-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => window.open(document.url, '_blank')}
            className="btn-ghost p-2"
            title="View"
          >
            <Eye className="w-4 h-4" />
          </button>
          <a
            href={document.url}
            download
            className="btn-ghost p-2"
            title="Download"
          >
            <Download className="w-4 h-4" />
          </a>
        </div>
      </td>
    </tr>
  );
}

function DocumentGrid({ documents }: { documents: Document[] }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4">
      {documents.map((doc) => (
        <DocumentGridCard key={doc.id} document={doc} />
      ))}
    </div>
  );
}

function DocumentGridCard({ document }: { document: Document }) {
  const categoryConfig: Record<string, { label: string; className: string }> = {
    lease: { label: 'Lease', className: 'badge-aqua' },
    agreement: { label: 'Agreement', className: 'badge-secondary' },
    receipt: { label: 'Receipt', className: 'badge-success' },
    notice: { label: 'Notice', className: 'badge-warning' },
    correspondence: { label: 'Correspondence', className: 'badge-info' },
    maintenance: { label: 'Maintenance', className: 'badge-secondary' },
    other: { label: 'Other', className: 'badge-secondary' },
  };

  const config = categoryConfig[document.category] || { label: document.category, className: 'badge-secondary' };

  return (
    <div className="group bg-background rounded-xl border border-border overflow-hidden hover:border-aqua/50 transition-colors">
      <div className="aspect-video relative bg-background/50 flex items-center justify-center">
        {getFileIcon(document.mimeType, 32)}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <span className={cn(config.className, 'flex-shrink-0')}>{config.label}</span>
        </div>
        <p className="font-medium text-primary-text truncate mb-1" title={document.name}>
          {document.name}
        </p>
        {document.description && (
          <p className="text-sm text-secondary-text truncate mb-2">{document.description}</p>
        )}
        <div className="flex items-center justify-between text-xs text-secondary-text">
          <span>{document.fileSize ? formatFileSize(document.fileSize) : '—'}</span>
          <span>{formatDate(document.createdAt)}</span>
        </div>
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
          <button
            onClick={() => window.open(document.url, '_blank')}
            className="btn-ghost p-2 flex-1"
            title="View"
          >
            <Eye className="w-4 h-4 mx-auto" />
          </button>
          <a
            href={document.url}
            download
            className="btn-ghost p-2 flex-1"
            title="Download"
          >
            <Download className="w-4 h-4 mx-auto" />
          </a>
        </div>
      </div>
    </div>
  );
}

function getFileIcon(mimeType: string, size = 20) {
  if (mimeType?.startsWith('image/')) return <Image className={cn('text-aqua', `w-${size} h-${size}`)} />;
  if (mimeType?.includes('pdf')) return <FileText className={cn('text-danger', `w-${size} h-${size}`)} />;
  if (mimeType?.includes('spreadsheet') || mimeType?.includes('excel') || mimeType?.includes('csv'))
    return <FileSpreadsheet className={cn('text-success', `w-${size} h-${size}`)} />;
  if (mimeType?.includes('word') || mimeType?.includes('document'))
    return <FileText className={cn('text-blue-500', `w-${size} h-${size}`)} />;
  if (mimeType?.includes('text') || mimeType?.includes('code'))
    return <FileCode className={cn('text-secondary-text', `w-${size} h-${size}`)} />;
  return <FileText className={cn('text-secondary-text', `w-${size} h-${size}`)} />;
}

function getFileTypeColor(mimeType: string) {
  if (mimeType?.startsWith('image/')) return 'bg-aqua/10 text-aqua';
  if (mimeType?.includes('pdf')) return 'bg-danger/10 text-danger';
  if (mimeType?.includes('spreadsheet') || mimeType?.includes('excel') || mimeType?.includes('csv'))
    return 'bg-success/10 text-success';
  if (mimeType?.includes('word') || mimeType?.includes('document'))
    return 'bg-blue-100 text-blue-500';
  return 'bg-background text-secondary-text';
}

function DocumentListSkeleton({ viewMode }: { viewMode: 'list' | 'grid' }) {
  if (viewMode === 'list') {
    return (
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Document</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Category</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Size</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Uploaded</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-secondary-text">Actions</th>
            </tr>
          </thead>
          <tbody>
            {[1, 2, 3, 4, 5].map((i) => (
              <tr key={i} className="border-b border-border animate-pulse">
                <td className="py-4 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-background"></div>
                    <div className="h-4 w-32 bg-background rounded"></div>
                  </div>
                </td>
                <td className="py-4 px-4"><div className="h-6 w-20 bg-background rounded-full"></div></td>
                <td className="py-4 px-4"><div className="h-4 w-16 bg-background rounded"></div></td>
                <td className="py-4 px-4"><div className="h-4 w-24 bg-background rounded"></div></td>
                <td className="py-4 px-4"><div className="h-8 w-20 bg-background rounded"></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4">
      {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <div key={i} className="animate-pulse bg-background rounded-xl border border-border overflow-hidden">
          <div className="aspect-video bg-background/50"></div>
          <div className="p-4 space-y-3">
            <div className="h-6 w-20 bg-background rounded-full"></div>
            <div className="h-4 w-32 bg-background rounded"></div>
            <div className="h-4 w-24 bg-background rounded"></div>
            <div className="h-8 w-full bg-background rounded"></div>
          </div>
        </div>
      ))}
    </div>
  );
}