import { Loader2 } from 'lucide-react';

export function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="w-8 h-8 text-aqua animate-spin" />
        <p className="text-secondary-text text-sm">Loading...</p>
      </div>
    </div>
  );
}

export function PageSkeleton({ children }: { children?: React.ReactNode }) {
  return (
    <div className="page-container">
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-48 bg-border rounded-lg" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card h-24" />
          ))}
        </div>
        <div className="card h-64" />
      </div>
      {children}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="card animate-pulse space-y-3">
      <div className="h-4 w-3/4 bg-border rounded" />
      <div className="h-8 w-1/2 bg-border rounded" />
      <div className="h-4 w-full bg-border rounded" />
    </div>
  );
}

export function ListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-3 animate-pulse">
      {[...Array(count)].map((_, i) => (
        <div key={i} className="card h-20" />
      ))}
    </div>
  );
}