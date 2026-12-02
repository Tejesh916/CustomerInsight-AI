import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { api } from '../services/api';
import { RiskBadge } from '../components/ui/SharedUI';

const INITIAL_FORM = {
  customerID: 'NEW-1042',
  gender: 'Female',
  SeniorCitizen: 'No',
  Partner: 'No',
  Dependents: 'No',
  tenure: 4,
  PhoneService: 'Yes',
  MultipleLines: 'No',
  InternetService: 'Fiber optic',
  OnlineSecurity: 'No',
  OnlineBackup: 'No',
  DeviceProtection: 'No',
  TechSupport: 'No',
  StreamingTV: 'Yes',
  StreamingMovies: 'Yes',
  Contract: 'Month-to-month',
  PaperlessBilling: 'Yes',
  PaymentMethod: 'Electronic check',
  MonthlyCharges: 89.5,
  TotalCharges: 358.0,
};

const PRESETS = {
  highRisk: {
    ...INITIAL_FORM,
    customerID: 'DEMO-HIGH-01',
    tenure: 2,
    Contract: 'Month-to-month',
    InternetService: 'Fiber optic',
    OnlineSecurity: 'No',
    TechSupport: 'No',
    PaymentMethod: 'Electronic check',
    MonthlyCharges: 95.4,
    TotalCharges: 190.8,
  },
  loyal: {
    customerID: 'DEMO-LOW-02',
    gender: 'Male',
    SeniorCitizen: 'No',
    Partner: 'Yes',
    Dependents: 'Yes',
    tenure: 64,
    PhoneService: 'Yes',
    MultipleLines: 'Yes',
    InternetService: 'DSL',
    OnlineSecurity: 'Yes',
    OnlineBackup: 'Yes',
    DeviceProtection: 'Yes',
    TechSupport: 'Yes',
    StreamingTV: 'No',
    StreamingMovies: 'No',
    Contract: 'Two year',
    PaperlessBilling: 'No',
    PaymentMethod: 'Credit card (automatic)',
    MonthlyCharges: 66.25,
    TotalCharges: 4240.0,
  },
  newCustomer: {
    ...INITIAL_FORM,
    customerID: 'DEMO-NEW-00',
    tenure: 0,
    Contract: 'One year',
    InternetService: 'DSL',
    OnlineSecurity: 'Yes',
    TechSupport: 'Yes',
    PaymentMethod: 'Bank transfer (automatic)',
    MonthlyCharges: 52.0,
    TotalCharges: '',
  },
};

function ProbabilityGauge({ probability, riskLevel }) {
  const pct = Math.round(probability * 1000) / 10;
  const strokeColor =
    riskLevel === 'High' ? '#F43F5E' : riskLevel === 'Medium' ? '#F59E0B' : '#10B981';
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - probability);

  return (
    <div className="relative w-36 h-36 flex items-center justify-center mx-auto">
      <svg className="w-36 h-36 -rotate-90" viewBox="0 0 132 132">
        <circle
          cx="66"
          cy="66"
          r={radius}
          fill="none"
          stroke="rgba(148,163,184,0.16)"
          strokeWidth="10"
        />
        <motion.circle
          cx="66"
          cy="66"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-extrabold text-white">{pct}%</span>
        <span className="text-[10px] uppercase tracking-wider text-slate-400">Churn Prob</span>
      </div>
    </div>
  );
}

export default function ChurnPredictionPage() {
  const [mode, setMode] = useState('single'); // 'single' | 'batch'
  const [form, setForm] = useState(INITIAL_FORM);
  const [autoCalcTotal, setAutoCalcTotal] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  // Batch scoring state
  const [batchFile, setBatchFile] = useState(null);
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchError, setBatchError] = useState(null);
  const [batchResult, setBatchResult] = useState(null);

  const handleField = (name, value) => {
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'PhoneService' && value === 'No') {
        next.MultipleLines = 'No phone service';
      } else if (name === 'PhoneService' && value === 'Yes' && prev.MultipleLines === 'No phone service') {
        next.MultipleLines = 'No';
      }

      if (name === 'InternetService' && value === 'No') {
        next.OnlineSecurity = 'No internet service';
        next.OnlineBackup = 'No internet service';
        next.DeviceProtection = 'No internet service';
        next.TechSupport = 'No internet service';
        next.StreamingTV = 'No internet service';
        next.StreamingMovies = 'No internet service';
      } else if (name === 'InternetService' && value !== 'No' && prev.OnlineSecurity === 'No internet service') {
        next.OnlineSecurity = 'No';
        next.OnlineBackup = 'No';
        next.DeviceProtection = 'No';
        next.TechSupport = 'No';
        next.StreamingTV = 'No';
        next.StreamingMovies = 'No';
      }

      if (autoCalcTotal && (name === 'tenure' || name === 'MonthlyCharges')) {
        const t = name === 'tenure' ? Number(value) : Number(next.tenure);
        const m = name === 'MonthlyCharges' ? Number(value) : Number(next.MonthlyCharges);
        next.TotalCharges = Number((t * m).toFixed(2));
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        ...form,
        tenure: Number(form.tenure),
        MonthlyCharges: Number(form.MonthlyCharges),
        TotalCharges:
          form.TotalCharges === '' || form.TotalCharges === null
            ? null
            : Number(form.TotalCharges),
      };
      const res = await api.predictCustomer(payload);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Prediction request failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setResult(null);
    setError(null);
  };

  const handleBatchSubmit = async (e) => {
    e.preventDefault();
    if (!batchFile) return;
    setBatchLoading(true);
    setBatchError(null);
    try {
      const res = await api.predictBatchCsv(batchFile);
      setBatchResult(res);
    } catch (err) {
      setBatchError(err instanceof Error ? err.message : 'Batch scoring failed');
    } finally {
      setBatchLoading(false);
    }
  };

  const downloadBatchCsv = () => {
    if (!batchResult?.csv_content) return;
    const blob = new Blob([batchResult.csv_content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scored_${batchResult.filename || 'customers.csv'}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const internetDisabled = form.InternetService === 'No';
  const phoneDisabled = form.PhoneService === 'No';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-xl bg-slate-900/90 border border-slate-800 p-1">
          <button
            type="button"
            onClick={() => setMode('single')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              mode === 'single'
                ? 'bg-indigo-600 text-white shadow-glow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Single Customer Risk Analysis
          </button>
          <button
            type="button"
            onClick={() => setMode('batch')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              mode === 'batch'
                ? 'bg-indigo-600 text-white shadow-glow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Batch CSV Scoring
          </button>
        </div>

        {mode === 'single' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400">Load Preset:</span>
            <button
              type="button"
              onClick={() => {
                setForm(PRESETS.highRisk);
                setResult(null);
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20"
            >
              High-Risk Fiber
            </button>
            <button
              type="button"
              onClick={() => {
                setForm(PRESETS.loyal);
                setResult(null);
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20"
            >
              Loyal 2-Year
            </button>
            <button
              type="button"
              onClick={() => {
                setForm(PRESETS.newCustomer);
                setResult(null);
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20"
            >
              New Account (tenure=0)
            </button>
          </div>
        )}
      </div>

      {mode === 'single' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Customer Input Form */}
          <form
            onSubmit={handleSubmit}
            className="xl:col-span-7 glass-card rounded-2xl p-5 sm:p-6 space-y-6"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Customer Profile & Service Features
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  All 19 input features match Customer Churn (2).csv and the trained ColumnTransformer.
                </p>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>

            {/* Section 1: Demographics */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300 mb-3">
                1. Demographics & Account Identity
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <label className="block">
                  <span className="text-xs text-slate-400 block mb-1">Customer ID (Optional)</span>
                  <input
                    type="text"
                    value={form.customerID}
                    onChange={(e) => handleField('customerID', e.target.value)}
                    className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-slate-400 block mb-1">Gender</span>
                  <select
                    value={form.gender}
                    onChange={(e) => handleField('gender', e.target.value)}
                    className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs text-slate-400 block mb-1">Senior Citizen</span>
                  <select
                    value={form.SeniorCitizen}
                    onChange={(e) => handleField('SeniorCitizen', e.target.value)}
                    className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="No">No (0)</option>
                    <option value="Yes">Yes (1)</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs text-slate-400 block mb-1">Partner</span>
                  <select
                    value={form.Partner}
                    onChange={(e) => handleField('Partner', e.target.value)}
                    className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs text-slate-400 block mb-1">Dependents</span>
                  <select
                    value={form.Dependents}
                    onChange={(e) => handleField('Dependents', e.target.value)}
                    className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Section 2: Contract & Billing */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300 mb-3">
                2. Tenure, Contract & Billing
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <label className="block">
                  <span className="text-xs text-slate-400 block mb-1">Tenure (Months: 0–72)</span>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={form.tenure}
                    onChange={(e) => handleField('tenure', e.target.value)}
                    className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                    required
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-slate-400 block mb-1">Contract Type</span>
                  <select
                    value={form.Contract}
                    onChange={(e) => handleField('Contract', e.target.value)}
                    className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Month-to-month">Month-to-month</option>
                    <option value="One year">One year</option>
                    <option value="Two year">Two year</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs text-slate-400 block mb-1">Paperless Billing</span>
                  <select
                    value={form.PaperlessBilling}
                    onChange={(e) => handleField('PaperlessBilling', e.target.value)}
                    className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </label>

                <label className="block sm:col-span-2 lg:col-span-1">
                  <span className="text-xs text-slate-400 block mb-1">Payment Method</span>
                  <select
                    value={form.PaymentMethod}
                    onChange={(e) => handleField('PaymentMethod', e.target.value)}
                    className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Electronic check">Electronic check</option>
                    <option value="Mailed check">Mailed check</option>
                    <option value="Bank transfer (automatic)">Bank transfer (automatic)</option>
                    <option value="Credit card (automatic)">Credit card (automatic)</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs text-slate-400 block mb-1">Monthly Charges ($)</span>
                  <input
                    type="number"
                    step="0.05"
                    min={0}
                    max={500}
                    value={form.MonthlyCharges}
                    onChange={(e) => handleField('MonthlyCharges', e.target.value)}
                    className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                    required
                  />
                </label>

                <div className="block">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-slate-400">Total Charges ($)</span>
                    <label className="inline-flex items-center gap-1 text-[10px] text-cyan-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoCalcTotal}
                        onChange={(e) => setAutoCalcTotal(e.target.checked)}
                        className="rounded border-slate-600 bg-slate-800"
                      />
                      Auto
                    </label>
                  </div>
                  <input
                    type="number"
                    step="0.05"
                    min={0}
                    value={form.TotalCharges}
                    onChange={(e) => {
                      setAutoCalcTotal(false);
                      handleField('TotalCharges', e.target.value);
                    }}
                    placeholder="Optional if tenure=0"
                    className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Subscribed Services */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300 mb-3">
                3. Subscribed Telecom & Add-On Services
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <label className="block">
                  <span className="text-xs text-slate-400 block mb-1">Phone Service</span>
                  <select
                    value={form.PhoneService}
                    onChange={(e) => handleField('PhoneService', e.target.value)}
                    className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs text-slate-400 block mb-1">Multiple Lines</span>
                  <select
                    value={form.MultipleLines}
                    disabled={phoneDisabled}
                    onChange={(e) => handleField('MultipleLines', e.target.value)}
                    className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-3 py-2 text-xs text-white disabled:opacity-50 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                    <option value="No phone service">No phone service</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs text-slate-400 block mb-1">Internet Service</span>
                  <select
                    value={form.InternetService}
                    onChange={(e) => handleField('InternetService', e.target.value)}
                    className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Fiber optic">Fiber optic</option>
                    <option value="DSL">DSL</option>
                    <option value="No">No</option>
                  </select>
                </label>

                {[
                  ['OnlineSecurity', 'Online Security'],
                  ['OnlineBackup', 'Online Backup'],
                  ['DeviceProtection', 'Device Protection'],
                  ['TechSupport', 'Tech Support'],
                  ['StreamingTV', 'Streaming TV'],
                  ['StreamingMovies', 'Streaming Movies'],
                ].map(([key, label]) => (
                  <label key={key} className="block">
                    <span className="text-xs text-slate-400 block mb-1">{label}</span>
                    <select
                      value={form[key]}
                      disabled={internetDisabled}
                      onChange={(e) => handleField(key, e.target.value)}
                      className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-3 py-2 text-xs text-white disabled:opacity-50 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="No">No</option>
                      <option value="Yes">Yes</option>
                      <option value="No internet service">No internet service</option>
                    </select>
                  </label>
                ))}
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 p-3 text-xs text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white font-bold text-sm tracking-wide shadow-glow transition-all inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  ANALYZING WITH ML PIPELINE...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  ANALYZE CUSTOMER RISK
                </>
              )}
            </button>
          </form>

          {/* Prediction Result Panel */}
          <div className="xl:col-span-5 space-y-6">
            {!result ? (
              <div className="glass-card rounded-2xl p-8 text-center">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="w-6 h-6 text-cyan-300" />
                </div>
                <h3 className="text-base font-semibold text-white mb-2">
                  Ready for Real-Time Inference
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
                  Adjust any customer attributes on the left (or load a preset profile) and click{' '}
                  <strong className="text-slate-200">ANALYZE CUSTOMER RISK</strong> to compute live
                  churn probability, top drivers, and retention actions.
                </p>
              </div>
            ) : (
              <motion.div
                key={`${result.churn_probability}-${result.customerID}`}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="space-y-5"
              >
                {/* Outcome Summary Card */}
                <div className="glass-card rounded-2xl p-6 border-indigo-500/30">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div>
                      <span className="text-[11px] font-mono text-slate-400">
                        {result.customerID || 'SIMULATED ACCOUNT'}
                      </span>
                      <h3 className="text-lg font-bold text-white">{result.prediction}</h3>
                    </div>
                    <RiskBadge level={result.risk_level} />
                  </div>

                  <ProbabilityGauge
                    probability={result.churn_probability}
                    riskLevel={result.risk_level}
                  />

                  <div className="grid grid-cols-2 gap-3 mt-5 text-xs">
                    <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3">
                      <span className="text-slate-400 block">Retention Likelihood</span>
                      <span className="text-base font-bold text-emerald-300">
                        {(result.retention_probability * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3">
                      <span className="text-slate-400 block">Statistical Margin</span>
                      <span className="text-base font-bold text-cyan-300">
                        {(result.confidence_score * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 text-[11px] text-slate-400 flex items-center justify-between">
                    <span>{result.confidence_band}</span>
                    <span className="font-mono text-slate-300">{result.model_used}</span>
                  </div>
                </div>

                {/* Main Contributing Factors */}
                <div className="glass-card rounded-2xl p-5">
                  <h4 className="text-sm font-semibold text-white mb-3">
                    Main Contributing Factors
                  </h4>
                  <div className="space-y-2.5">
                    {result.top_drivers.map((d, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-slate-900/75 border border-slate-800 p-3"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-semibold text-white">
                            {d.feature}: <span className="text-cyan-300">{d.value}</span>
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-mono font-semibold ${
                              d.direction === 'increases_risk'
                                ? 'text-rose-400'
                                : d.direction === 'decreases_risk'
                                ? 'text-emerald-400'
                                : 'text-slate-400'
                            }`}
                          >
                            {d.direction === 'increases_risk' && (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            )}
                            {d.direction === 'decreases_risk' && (
                              <ArrowDownRight className="w-3.5 h-3.5" />
                            )}
                            {d.impact >= 0 ? '+' : ''}
                            {(d.impact * 100).toFixed(1)} pp
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          {d.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recommended Retention Actions */}
                <div className="glass-card rounded-2xl p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <ShieldCheck className="w-4 h-4 text-cyan-400" />
                    <h4 className="text-sm font-semibold text-white">
                      Recommended Retention Actions
                    </h4>
                  </div>
                  <div className="space-y-3">
                    {result.recommended_actions.map((act, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-indigo-950/30 border border-indigo-500/25 p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-semibold text-white">{act.title}</span>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              act.priority === 'High'
                                ? 'bg-rose-500/20 text-rose-300'
                                : act.priority === 'Medium'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-emerald-500/20 text-emerald-300'
                            }`}
                          >
                            {act.priority} Priority
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mb-1.5">{act.rationale}</p>
                        <p className="text-xs text-cyan-200 font-medium">{act.suggested_action}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      ) : (
        /* Batch CSV Scoring Panel */
        <div className="space-y-6">
          <form
            onSubmit={handleBatchSubmit}
            className="glass-card rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-cyan-300 text-xs font-semibold uppercase">
                <FileSpreadsheet className="w-4 h-4" /> Bulk ML Scoring
              </div>
              <h2 className="text-lg font-bold text-white">
                Upload Customer CSV for Batch Risk Predictions
              </h2>
              <p className="text-xs text-slate-400 max-w-2xl">
                Upload any CSV containing the 19 required customer features. The backend runs the
                persisted Scikit-learn pipeline and returns risk classifications + a downloadable
                scored CSV.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-indigo-500 text-xs font-medium text-slate-200 cursor-pointer">
                <Upload className="w-4 h-4 text-cyan-400" />
                <span>{batchFile ? batchFile.name : 'Choose .csv File'}</span>
                <input
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={(e) => setBatchFile(e.target.files?.[0] || null)}
                />
              </label>

              <button
                type="submit"
                disabled={!batchFile || batchLoading}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white text-xs font-semibold disabled:opacity-50"
              >
                {batchLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Scoring...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Run Batch Prediction
                  </>
                )}
              </button>
            </div>
          </form>

          {batchError && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 p-4 text-xs text-rose-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{batchError}</span>
            </div>
          )}

          {batchResult && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="glass-card rounded-2xl p-4">
                  <p className="text-xs text-slate-400">Total Scored</p>
                  <p className="text-2xl font-bold text-white mt-1">
                    {batchResult.total_rows.toLocaleString()}
                  </p>
                </div>
                <div className="glass-card rounded-2xl p-4">
                  <p className="text-xs text-slate-400">Predicted Churn</p>
                  <p className="text-2xl font-bold text-rose-300 mt-1">
                    {batchResult.predicted_churn_count.toLocaleString()} (
                    {batchResult.predicted_churn_rate}%)
                  </p>
                </div>
                <div className="glass-card rounded-2xl p-4">
                  <p className="text-xs text-slate-400">High Risk</p>
                  <p className="text-2xl font-bold text-rose-400 mt-1">
                    {batchResult.high_risk_count.toLocaleString()}
                  </p>
                </div>
                <div className="glass-card rounded-2xl p-4">
                  <p className="text-xs text-slate-400">Medium Risk</p>
                  <p className="text-2xl font-bold text-amber-300 mt-1">
                    {batchResult.medium_risk_count.toLocaleString()}
                  </p>
                </div>
                <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-400">Low Risk</p>
                    <p className="text-2xl font-bold text-emerald-300 mt-1">
                      {batchResult.low_risk_count.toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={downloadBatchCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25 text-xs font-semibold"
                  >
                    <Download className="w-4 h-4" /> Export
                  </button>
                </div>
              </div>

              <div className="glass-card rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      Showing up to 200 preview rows (scored with {batchResult.model_used})
                    </span>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900/90 text-slate-400 uppercase text-[11px]">
                      <tr>
                        <th className="px-4 py-3">Customer ID</th>
                        <th className="px-4 py-3">Contract</th>
                        <th className="px-4 py-3">Internet</th>
                        <th className="px-4 py-3">Tenure</th>
                        <th className="px-4 py-3">Monthly ($)</th>
                        <th className="px-4 py-3">Prediction</th>
                        <th className="px-4 py-3">Churn Prob</th>
                        <th className="px-4 py-3">Risk Tier</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {batchResult.results.map((r) => (
                        <tr key={r.row_index} className="hover:bg-slate-900/50">
                          <td className="px-4 py-3 font-mono text-white">{r.customerID}</td>
                          <td className="px-4 py-3 text-slate-300">{r.Contract}</td>
                          <td className="px-4 py-3 text-slate-300">{r.InternetService}</td>
                          <td className="px-4 py-3 text-slate-300">{r.tenure} mo</td>
                          <td className="px-4 py-3 text-slate-300">${r.MonthlyCharges.toFixed(2)}</td>
                          <td className="px-4 py-3 font-medium text-slate-200">{r.prediction}</td>
                          <td className="px-4 py-3 font-mono text-cyan-300">
                            {(r.churn_probability * 100).toFixed(1)}%
                          </td>
                          <td className="px-4 py-3">
                            <RiskBadge level={r.risk_level} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
