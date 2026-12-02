import React from 'react';
import { Filter, RotateCcw } from 'lucide-react';

export const DEFAULT_FILTERS = {
  gender: 'All',
  contract: 'All',
  internet_service: 'All',
  churn_status: 'All',
  min_tenure: 0,
  max_tenure: 72,
  min_charges: 0,
  max_charges: 120,
};

export function FilterBar({ filters, onChange, onReset, totalFiltered }) {
  const update = (key, value) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <div className="glass-card rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
            <Filter className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Interactive Cohort Filters</h3>
            <p className="text-xs text-slate-400">
              {totalFiltered !== undefined
                ? `Showing ${totalFiltered.toLocaleString()} matching customer accounts`
                : 'Filter KPIs and charts in real time'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/60 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Filters
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        <label className="block">
          <span className="text-[11px] font-medium text-slate-400 block mb-1">Gender</span>
          <select
            value={filters.gender}
            onChange={(e) => update('gender', e.target.value)}
            className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
          >
            <option value="All">All Genders</option>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
          </select>
        </label>

        <label className="block">
          <span className="text-[11px] font-medium text-slate-400 block mb-1">Contract Type</span>
          <select
            value={filters.contract}
            onChange={(e) => update('contract', e.target.value)}
            className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
          >
            <option value="All">All Contracts</option>
            <option value="Month-to-month">Month-to-month</option>
            <option value="One year">One year</option>
            <option value="Two year">Two year</option>
          </select>
        </label>

        <label className="block">
          <span className="text-[11px] font-medium text-slate-400 block mb-1">Internet Service</span>
          <select
            value={filters.internet_service}
            onChange={(e) => update('internet_service', e.target.value)}
            className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
          >
            <option value="All">All Services</option>
            <option value="Fiber optic">Fiber optic</option>
            <option value="DSL">DSL</option>
            <option value="No">No Internet</option>
          </select>
        </label>

        <label className="block">
          <span className="text-[11px] font-medium text-slate-400 block mb-1">Churn Status</span>
          <select
            value={filters.churn_status}
            onChange={(e) => update('churn_status', e.target.value)}
            className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
          >
            <option value="All">All Statuses</option>
            <option value="Yes">Churned (Yes)</option>
            <option value="No">Retained (No)</option>
          </select>
        </label>

        <div className="block">
          <span className="text-[11px] font-medium text-slate-400 block mb-1">
            Tenure Range: {filters.min_tenure}–{filters.max_tenure} mo
          </span>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              max={filters.max_tenure}
              value={filters.min_tenure}
              onChange={(e) => update('min_tenure', Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              aria-label="Minimum tenure months"
            />
            <span className="text-slate-500 text-xs">–</span>
            <input
              type="number"
              min={filters.min_tenure}
              max={72}
              value={filters.max_tenure}
              onChange={(e) => update('max_tenure', Math.min(72, Number(e.target.value) || 72))}
              className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              aria-label="Maximum tenure months"
            />
          </div>
        </div>

        <div className="block">
          <span className="text-[11px] font-medium text-slate-400 block mb-1">
            Monthly ($): ${filters.min_charges}–${filters.max_charges}
          </span>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              max={filters.max_charges}
              value={filters.min_charges}
              onChange={(e) => update('min_charges', Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              aria-label="Minimum monthly charges"
            />
            <span className="text-slate-500 text-xs">–</span>
            <input
              type="number"
              min={filters.min_charges}
              max={150}
              value={filters.max_charges}
              onChange={(e) => update('max_charges', Math.min(150, Number(e.target.value) || 120))}
              className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              aria-label="Maximum monthly charges"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
