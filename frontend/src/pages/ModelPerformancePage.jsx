import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, CheckCircle2, Cpu, Info } from 'lucide-react';
import { api } from '../services/api';
import { useAsyncData } from '../hooks/useAsyncData';
import { ChartCard, DashboardSkeleton, ErrorState } from '../components/ui/SharedUI';
import { FeatureImportanceChart } from '../charts/ChurnCharts';

const TOOLTIP_STYLE = {
  backgroundColor: 'rgba(9, 14, 35, 0.96)',
  border: '1px solid rgba(99, 102, 241, 0.35)',
  borderRadius: '12px',
  color: '#f8fafc',
  fontSize: '12px',
};

const ROC_COLORS = ['#06B6D4', '#8B5CF6', '#F59E0B', '#3B82F6', '#10B981'];

export default function ModelPerformancePage() {
  const [selectedKey, setSelectedKey] = useState(null);

  const {
    data: bundle,
    loading,
    error,
    refetch,
  } = useAsyncData(async () => {
    const [perf, imp] = await Promise.all([
      api.getModelPerformance(),
      api.getFeatureImportance(),
    ]);
    return { perf, imp };
  }, []);

  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (loading || !bundle) return <DashboardSkeleton />;

  const { perf, imp } = bundle;
  const models = perf.models || [];
  const activeKey = selectedKey || perf.selected_model?.key || models[0]?.key;
  const activeModel = models.find((m) => m.key === activeKey) || models[0];

  const comparisonData = models.map((m) => ({
    name: m.name.replace('Support Vector Machine (SVC)', 'SVM (SVC)').replace('K-Nearest Neighbors', 'KNN'),
    Accuracy: Number((m.metrics.accuracy * 100).toFixed(2)),
    Precision: Number((m.metrics.precision_churn * 100).toFixed(2)),
    Recall: Number((m.metrics.recall_churn * 100).toFixed(2)),
    'F1 Score': Number((m.metrics.f1_churn * 100).toFixed(2)),
    'ROC-AUC': m.metrics.roc_auc ? Number((m.metrics.roc_auc * 100).toFixed(2)) : 0,
  }));

  // Build unified ROC grid (0.0 -> 1.0) across all models for clean multi-line overlay
  const rocGrid = Array.from({ length: 21 }, (_, idx) => {
    const x = Number((idx * 0.05).toFixed(2));
    const point = { fpr: x, baseline: x };
    models.forEach((m) => {
      const curve = m.roc_curve || [];
      if (curve.length > 0) {
        let closest = curve[0];
        let minDiff = Math.abs(curve[0].fpr - x);
        for (const p of curve) {
          const diff = Math.abs(p.fpr - x);
          if (diff < minDiff) {
            minDiff = diff;
            closest = p;
          }
        }
        point[m.key] = closest.tpr;
      }
    });
    return point;
  });

  const cm = activeModel?.confusion_matrix;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Selected Production Model Banner */}
      <div className="glass-card rounded-2xl p-6 border-indigo-500/30 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-xs font-semibold text-cyan-300">
            <Award className="w-3.5 h-3.5" />
            Selected Production Model
          </div>
          <h2 className="text-xl font-bold text-white">{perf.selected_model?.name}</h2>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            {perf.selected_model?.selection_criterion}. Evaluated on{' '}
            <strong className="text-slate-200">{perf.dataset?.test_rows?.toLocaleString()}</strong>{' '}
            stratified test accounts ({perf.dataset?.split_strategy}).
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
          {[
            ['Accuracy', `${(perf.selected_model?.metrics?.accuracy * 100).toFixed(2)}%`],
            ['ROC-AUC', perf.selected_model?.metrics?.roc_auc?.toFixed(4) ?? 'N/A'],
            ['Churn F1', perf.selected_model?.metrics?.f1_churn?.toFixed(4)],
            ['Churn Precision', perf.selected_model?.metrics?.precision_churn?.toFixed(4)],
          ].map(([label, val]) => (
            <div
              key={label}
              className="rounded-xl bg-slate-900/85 border border-slate-800 px-4 py-3 text-center"
            >
              <span className="text-[11px] text-slate-400 block">{label}</span>
              <span className="text-lg font-bold text-white">{val}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Evaluated Models Table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-white">
              Leak-Free Pipeline Model Benchmark (5 Algorithms)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">{perf.dataset?.preprocessing}</p>
          </div>
          <span className="text-xs text-cyan-300 font-mono">
            Click a row to inspect confusion matrix
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/90 text-slate-400 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Algorithm</th>
                <th className="px-4 py-3">Accuracy</th>
                <th className="px-4 py-3">Precision (Churn)</th>
                <th className="px-4 py-3">Recall (Churn)</th>
                <th className="px-4 py-3">F1 (Churn)</th>
                <th className="px-4 py-3">ROC-AUC</th>
                <th className="px-4 py-3">PR-AUC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {models.map((m) => {
                const isSelected = m.key === activeKey;
                return (
                  <tr
                    key={m.key}
                    onClick={() => setSelectedKey(m.key)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-indigo-600/15' : 'hover:bg-slate-900/60'
                    }`}
                  >
                    <td className="px-4 py-3.5 font-semibold text-white flex items-center gap-2">
                      {m.key === perf.selected_model?.key && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      )}
                      {m.name}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-200">
                      {(m.metrics.accuracy * 100).toFixed(2)}%
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-200">
                      {(m.metrics.precision_churn * 100).toFixed(2)}%
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-200">
                      {(m.metrics.recall_churn * 100).toFixed(2)}%
                    </td>
                    <td className="px-4 py-3.5 font-mono text-cyan-300">
                      {(m.metrics.f1_churn * 100).toFixed(2)}%
                    </td>
                    <td className="px-4 py-3.5 font-mono text-indigo-300">
                      {m.metrics.roc_auc !== null ? m.metrics.roc_auc.toFixed(4) : 'Unavailable'}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-300">
                      {m.metrics.pr_auc !== null ? m.metrics.pr_auc.toFixed(4) : 'Unavailable'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          title="Model Comparison (Accuracy & ROC-AUC)"
          subtitle="Percentage metrics across all 5 evaluated classifiers"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} domain={[50, 100]} unit="%" />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Accuracy" fill="#3B82F6" radius={[5, 5, 0, 0]} />
                <Bar dataKey="ROC-AUC" fill="#06B6D4" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Precision vs. Recall (Churn Class = Yes)"
          subtitle="Trade-off between false alarms and catching actual churners"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} unit="%" />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Precision" fill="#8B5CF6" radius={[5, 5, 0, 0]} />
                <Bar dataKey="Recall" fill="#F59E0B" radius={[5, 5, 0, 0]} />
                <Bar dataKey="F1 Score" fill="#10B981" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Charts Row 2: ROC Curve & Confusion Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <ChartCard
          title="Multi-Model ROC Curve"
          subtitle="True Positive Rate vs. False Positive Rate across probability thresholds"
          badge="ROC-AUC"
          className="lg:col-span-7"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rocGrid} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="fpr" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line
                  type="linear"
                  dataKey="baseline"
                  name="Random (0.50)"
                  stroke="#475569"
                  strokeDasharray="4 4"
                  dot={false}
                />
                {models.map((m, idx) => (
                  <Line
                    key={m.key}
                    type="monotone"
                    dataKey={m.key}
                    name={`${m.name} (${m.metrics.roc_auc})`}
                    stroke={ROC_COLORS[idx % ROC_COLORS.length]}
                    strokeWidth={m.key === activeKey ? 3 : 1.7}
                    dot={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title={`Confusion Matrix — ${activeModel?.name}`}
          subtitle="Test set counts (n = 2,110: 1,549 Retained, 561 Churned)"
          badge="Interactive"
          className="lg:col-span-5"
        >
          {cm && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-emerald-500/12 border border-emerald-500/30 p-4 text-center">
                  <span className="text-[11px] uppercase text-emerald-300 font-semibold">
                    True Negative (TN)
                  </span>
                  <p className="text-2xl font-extrabold text-white mt-1">{cm.tn.toLocaleString()}</p>
                  <span className="text-[11px] text-slate-400">Actual: No · Pred: No</span>
                </div>
                <div className="rounded-2xl bg-amber-500/12 border border-amber-500/30 p-4 text-center">
                  <span className="text-[11px] uppercase text-amber-300 font-semibold">
                    False Positive (FP)
                  </span>
                  <p className="text-2xl font-extrabold text-white mt-1">{cm.fp.toLocaleString()}</p>
                  <span className="text-[11px] text-slate-400">Actual: No · Pred: Yes</span>
                </div>
                <div className="rounded-2xl bg-rose-500/12 border border-rose-500/30 p-4 text-center">
                  <span className="text-[11px] uppercase text-rose-300 font-semibold">
                    False Negative (FN)
                  </span>
                  <p className="text-2xl font-extrabold text-white mt-1">{cm.fn.toLocaleString()}</p>
                  <span className="text-[11px] text-slate-400">Actual: Yes · Pred: No</span>
                </div>
                <div className="rounded-2xl bg-cyan-500/12 border border-cyan-500/30 p-4 text-center">
                  <span className="text-[11px] uppercase text-cyan-300 font-semibold">
                    True Positive (TP)
                  </span>
                  <p className="text-2xl font-extrabold text-white mt-1">{cm.tp.toLocaleString()}</p>
                  <span className="text-[11px] text-slate-400">Actual: Yes · Pred: Yes</span>
                </div>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">{activeModel?.description}</p>
            </div>
          )}
        </ChartCard>
      </div>

      {/* Feature Importance + Original Notebook Baseline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <ChartCard
          title="Aggregated Feature Importance"
          subtitle={`Top predictors from ${imp?.selected_model_name}`}
          className="lg:col-span-6"
        >
          <FeatureImportanceChart data={imp?.selected_model_importance || []} maxItems={12} />
        </ChartCard>

        <div className="lg:col-span-6 glass-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-400" />
            <h3 className="text-base font-semibold text-white">
              Original Notebook Baseline (ChurnPrediction.ipynb)
            </h3>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            For complete transparency, below are the exact metrics printed in the original Colab
            notebook before refactoring into a leak-free <code className="text-cyan-300">ColumnTransformer</code>{' '}
            pipeline (ROC-AUC numeric scores were not printed in the original notebook and are
            marked Unavailable).
          </p>
          <div className="space-y-2.5">
            {(perf.notebook_baseline_models || []).map((b) => (
              <div
                key={b.name}
                className="rounded-xl bg-slate-900/75 border border-slate-800 p-3.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <span className="font-semibold text-white">{b.name}</span>
                  <span className="font-mono text-cyan-300">
                    Acc: {(b.accuracy * 100).toFixed(2)}% · Prec: {b.precision_churn} · Rec:{' '}
                    {b.recall_churn} · F1: {b.f1_churn} · AUC: Unavailable
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">{b.notes}</p>
              </div>
            ))}
          </div>
          <div className="flex items-start gap-2 rounded-xl bg-indigo-950/30 border border-indigo-500/25 p-3 text-[11px] text-slate-300">
            <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
            <span>
              In the production pipeline, Decision Tree (imported in Cell 2 of the notebook) is also
              formally evaluated, and One-Hot Encoding prevents false ordinal ordering across nominal
              categories like PaymentMethod and InternetService.
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
