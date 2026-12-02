import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Lightbulb, ShieldCheck, TrendingUp } from 'lucide-react';
import { api } from '../services/api';
import { useAsyncData } from '../hooks/useAsyncData';
import { DEFAULT_FILTERS, FilterBar } from '../components/dashboard/FilterBar';
import { DashboardSkeleton, ErrorState } from '../components/ui/SharedUI';

export default function RetentionInsightsPage() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const { data, loading, error, refetch } = useAsyncData(
    () => api.getInsights(filters),
    [filters]
  );

  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <FilterBar
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
        totalFiltered={data?.sample_size}
      />

      {loading || !data ? (
        <DashboardSkeleton />
      ) : (
        <>
          {/* Observed Statistical Patterns */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Observed Statistical Churn Patterns
                </h2>
                <p className="text-xs text-slate-400">
                  Calculated directly from {data.sample_size.toLocaleString()} matching accounts (
                  {data.overall_churn_rate}% baseline churn)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {data.patterns.map((p) => (
                <div key={p.id} className="glass-card glass-card-hover rounded-2xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
                          p.severity === 'high'
                            ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                            : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                        }`}
                      >
                        <TrendingUp className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-white">{p.title}</h3>
                        <p className="text-xs text-cyan-300 font-mono">{p.metric}</p>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs font-medium text-slate-200">{p.comparison}</p>
                  <p className="text-xs text-slate-400 leading-relaxed">{p.evidence}</p>

                  <div className="rounded-xl bg-slate-900/80 border border-slate-800 px-3 py-2 text-[11px] text-slate-400 flex items-start gap-2">
                    <AlertCircle className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-slate-300">Correlation Note:</strong>{' '}
                      {p.causal_caution}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Actionable Retention Playbooks */}
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-cyan-400" />
              <div>
                <h2 className="text-base font-bold text-white">
                  Recommended Retention Interventions
                </h2>
                <p className="text-xs text-slate-400">
                  Prioritized actions tailored to the filtered customer cohorts
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.recommendations.map((rec, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-indigo-950/25 border border-indigo-500/25 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                      {rec.title}
                    </h3>
                    <span
                      className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${
                        rec.priority === 'High'
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {rec.priority}
                    </span>
                  </div>
                  <p className="text-xs text-cyan-200 font-medium">{rec.target_segment}</p>
                  <p className="text-xs text-slate-300 leading-relaxed">{rec.expected_lever}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-4 text-xs text-slate-400 leading-relaxed">
              <strong className="text-slate-200">Statistical vs. Causal Methodology:</strong>{' '}
              {data.methodology_note}
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
}
