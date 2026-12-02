import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export function Skeleton({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-slate-800/60 border border-slate-700/30 ${className}`}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, idx) => (
          <Skeleton key={idx} className="h-28" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}

export function ErrorState({ title = 'Backend Connection Issue', message, onRetry }) {
  return (
    <div className="glass-card rounded-2xl p-8 text-center max-w-xl mx-auto my-8 border-rose-500/30">
      <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mx-auto mb-4">
        <AlertTriangle className="w-6 h-6 text-rose-400" />
      </div>
      <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
      <p className="text-sm text-slate-400 leading-relaxed mb-6">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Retry Request
        </button>
      )}
    </div>
  );
}

export function RiskBadge({ level }) {
  const styles = {
    High: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    Medium: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    Low: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  };
  const dot = {
    High: 'bg-rose-400',
    Medium: 'bg-amber-400',
    Low: 'bg-emerald-400',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
        styles[level] || 'bg-slate-800 text-slate-300 border-slate-700'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dot[level] || 'bg-slate-400'}`} />
      {level} Risk
    </span>
  );
}

export function StatCard({ title, value, subtitle, icon: Icon, accent = 'indigo' }) {
  const accentMap = {
    indigo: 'from-indigo-500/20 to-violet-500/10 text-indigo-400 border-indigo-500/25',
    cyan: 'from-cyan-500/20 to-blue-500/10 text-cyan-400 border-cyan-500/25',
    emerald: 'from-emerald-500/20 to-teal-500/10 text-emerald-400 border-emerald-500/25',
    rose: 'from-rose-500/20 to-pink-500/10 text-rose-400 border-rose-500/25',
    amber: 'from-amber-500/20 to-orange-500/10 text-amber-400 border-amber-500/25',
    blue: 'from-blue-500/20 to-indigo-500/10 text-blue-400 border-blue-500/25',
  };

  return (
    <div className="glass-card glass-card-hover rounded-2xl p-5 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{title}</p>
          <p className="text-2xl font-bold text-white mt-2 tracking-tight">{value}</p>
        </div>
        {Icon && (
          <div
            className={`w-10 h-10 rounded-xl bg-gradient-to-br border flex items-center justify-center shrink-0 ${
              accentMap[accent] || accentMap.indigo
            }`}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      {subtitle && <p className="text-xs text-slate-400 mt-3 leading-relaxed">{subtitle}</p>}
    </div>
  );
}

export function ChartCard({ title, subtitle, badge, children, className = '' }) {
  return (
    <div className={`glass-card rounded-2xl p-5 sm:p-6 flex flex-col ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-2 mb-5">
        <div>
          <h3 className="text-base font-semibold text-white">{title}</h3>
          {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
        </div>
        {badge && (
          <span className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700/60 text-slate-300">
            {badge}
          </span>
        )}
      </div>
      <div className="flex-1 min-h-0">{children}</div>
    </div>
  );
}
