import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
} from 'lucide-react';
import { api } from '../services/api';

export default function DataManagementPage() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [audit, setAudit] = useState(null);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.uploadAuditCsv(file);
      setAudit(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to audit CSV file');
    } finally {
      setLoading(false);
    }
  };

  const downloadProcessed = () => {
    if (!audit?.processed_csv) return;
    const blob = new Blob([audit.processed_csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audited_${audit.filename || 'dataset.csv'}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Top Action Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleUpload}
          className="lg:col-span-8 glass-card rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
            <Database className="w-4 h-4" /> Non-Destructive CSV Quality Audit
          </div>
          <h2 className="text-lg font-bold text-white">
            Upload CSV for Schema Validation & Profiling
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Inspect row counts, missing values, column data types, duplicate records, and category
            integrity before scoring. Uploaded files never overwrite the original training dataset or
            saved ML pipeline.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-indigo-500 text-xs font-medium text-slate-200 cursor-pointer">
              <Upload className="w-4 h-4 text-cyan-400" />
              <span>{file ? file.name : 'Select CSV File'}</span>
              <input
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>

            <button
              type="submit"
              disabled={!file || loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white text-xs font-semibold disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Auditing...
                </>
              ) : (
                <>
                  <FileSpreadsheet className="w-4 h-4" /> Run Data Quality Audit
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 p-3 text-xs text-rose-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </form>

        <div className="lg:col-span-4 glass-card rounded-2xl p-6 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-base font-semibold text-white">Export Production Dataset</h3>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              Download the complete 7,043-row dataset enriched with genuine ML churn probabilities,
              predicted labels, and risk tiers.
            </p>
          </div>
          <a
            href={api.getExportDatasetUrl()}
            download="churniq_scored_customers.csv"
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold transition-colors"
          >
            <Download className="w-4 h-4" />
            Export Scored Dataset CSV
          </a>
        </div>
      </div>

      {/* Audit Results */}
      {audit && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="glass-card rounded-2xl p-4">
              <span className="text-xs text-slate-400">Rows</span>
              <p className="text-2xl font-bold text-white mt-1">
                {audit.row_count.toLocaleString()}
              </p>
            </div>
            <div className="glass-card rounded-2xl p-4">
              <span className="text-xs text-slate-400">Columns</span>
              <p className="text-2xl font-bold text-white mt-1">{audit.column_count}</p>
            </div>
            <div className="glass-card rounded-2xl p-4">
              <span className="text-xs text-slate-400">Missing Cells</span>
              <p className="text-2xl font-bold text-amber-300 mt-1">
                {audit.total_missing_cells.toLocaleString()}
              </p>
            </div>
            <div className="glass-card rounded-2xl p-4">
              <span className="text-xs text-slate-400">Duplicate Rows</span>
              <p className="text-2xl font-bold text-slate-200 mt-1">
                {audit.duplicate_rows.toLocaleString()}
              </p>
            </div>
            <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400">Schema Match</span>
                <p
                  className={`text-sm font-bold mt-1 flex items-center gap-1.5 ${
                    audit.schema_valid ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {audit.schema_valid ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" /> Valid
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4" /> Missing Cols
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={downloadProcessed}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300"
                title="Download audited CSV"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!audit.schema_valid && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 p-4 text-xs text-rose-200">
              Missing required ML columns: {audit.missing_required_columns.join(', ')}
            </div>
          )}

          {audit.category_warnings?.length > 0 && (
            <div className="rounded-xl bg-amber-500/15 border border-amber-500/30 p-4 text-xs text-amber-200 space-y-1">
              {audit.category_warnings.map((w, i) => (
                <p key={i}>{w}</p>
              ))}
            </div>
          )}

          {/* Column Metadata & Missingness */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800">
              <h3 className="text-sm font-semibold text-white">
                Column Data Types & Missing Values
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/90 text-slate-400 uppercase text-[11px]">
                  <tr>
                    <th className="px-4 py-3">Column</th>
                    <th className="px-4 py-3">Detected Dtype</th>
                    <th className="px-4 py-3">Missing / Blank Values</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {audit.columns.map((col) => (
                    <tr key={col}>
                      <td className="px-4 py-2.5 font-mono text-cyan-300">{col}</td>
                      <td className="px-4 py-2.5 text-slate-300">{audit.dtypes[col]}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-200">
                        {audit.missing_values[col]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Preview Rows */}
          <div className="glass-card rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800">
              <h3 className="text-sm font-semibold text-white">
                Data Preview (First {audit.preview.length} Rows)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/90 text-slate-400 uppercase text-[11px]">
                  <tr>
                    {audit.columns.slice(0, 10).map((col) => (
                      <th key={col} className="px-3 py-2.5 whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {audit.preview.map((row, idx) => (
                    <tr key={idx}>
                      {audit.columns.slice(0, 10).map((col) => (
                        <td key={col} className="px-3 py-2 text-slate-300 whitespace-nowrap">
                          {String(row[col])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
