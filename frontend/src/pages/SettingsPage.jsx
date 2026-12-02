import React from 'react';
import { motion } from 'framer-motion';
import { Activity, CheckCircle2, RefreshCw, Server, ShieldAlert } from 'lucide-react';
import { api, getApiBaseUrl } from '../services/api';
import { useAsyncData } from '../hooks/useAsyncData';
import { ErrorState, Skeleton } from '../components/ui/SharedUI';

export default function SettingsPage() {
  const {
    data: bundle,
    loading,
    error,
    refetch,
  } = useAsyncData(async () => {
    const [health, perf] = await Promise.all([api.getHealth(), api.getModelPerformance()]);
    return { health, perf };
  }, []);

  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (loading || !bundle) return <Skeleton className="h-96" />;

  const { health, perf } = bundle;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6 max-w-4xl"
    >
      <div className="glass-card rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
              <Server className="w-5 h-5 text-cyan-300" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Backend & Model Runtime</h2>
              <p className="text-xs text-slate-400">
                Live FastAPI connection and persisted Scikit-learn artifact diagnostics
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={refetch}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-white"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Status
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4">
            <span className="text-slate-400 block">Configured API Endpoint</span>
            <span className="font-mono text-cyan-300 mt-1 block break-all">
              {getApiBaseUrl() || 'Not configured'}
            </span>
          </div>
          <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4">
            <span className="text-slate-400 block">Service Status</span>
            <span className="text-emerald-300 font-semibold mt-1 inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              {health.status.toUpperCase()} · {health.dataset_rows?.toLocaleString()} scored accounts
            </span>
          </div>
          <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4">
            <span className="text-slate-400 block">Active Classifier</span>
            <span className="text-white font-semibold mt-1 block">{health.model_name}</span>
          </div>
          <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4">
            <span className="text-slate-400 block">Artifact Generated At (UTC)</span>
            <span className="font-mono text-slate-200 mt-1 block">{perf.generated_at}</span>
          </div>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-cyan-400" />
          <h3 className="text-base font-semibold text-white">Risk Tier Classification Thresholds</h3>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Predicted probabilities from the active Scikit-learn pipeline are mapped to operational
          risk tiers configured on the FastAPI backend:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4">
            <span className="font-semibold text-emerald-300">Low Risk</span>
            <p className="text-slate-300 mt-1 font-mono">p &lt; 0.35 (0% – 34.9%)</p>
          </div>
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-4">
            <span className="font-semibold text-amber-300">Medium Risk</span>
            <p className="text-slate-300 mt-1 font-mono">0.35 ≤ p &lt; 0.60</p>
          </div>
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-4">
            <span className="font-semibold text-rose-300">High Risk</span>
            <p className="text-slate-300 mt-1 font-mono">p ≥ 0.60 (60% – 100%)</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
          <Activity className="w-4 h-4 text-indigo-400" />
          <span>
            Source dataset: <code className="text-cyan-300">{perf.dataset?.source_file}</code> (
            {perf.dataset?.raw_rows?.toLocaleString()} raw rows,{' '}
            {perf.dataset?.cleaned_rows?.toLocaleString()} training/eval rows after removing{' '}
            {perf.dataset?.dropped_zero_tenure_rows} zero-tenure records).
          </span>
        </div>
      </div>
    </motion.div>
  );
}
