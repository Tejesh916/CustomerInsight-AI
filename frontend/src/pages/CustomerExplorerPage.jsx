import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import { useAsyncData } from '../hooks/useAsyncData';
import { ErrorState, RiskBadge, Skeleton } from '../components/ui/SharedUI';

const QUICK_TABS = [
  { id: 'all', label: 'All Customers', risk_tier: 'All', churn_status: 'All' },
  { id: 'high', label: 'High Risk', risk_tier: 'High', churn_status: 'All' },
  { id: 'medium', label: 'Medium Risk', risk_tier: 'Medium', churn_status: 'All' },
  { id: 'low', label: 'Low Risk', risk_tier: 'Low', churn_status: 'All' },
  { id: 'churned', label: 'Churned', risk_tier: 'All', churn_status: 'Yes' },
  { id: 'retained', label: 'Retained', risk_tier: 'All', churn_status: 'No' },
];

export default function CustomerExplorerPage() {
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('churn_probability');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);

  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const currentTab = QUICK_TABS.find((t) => t.id === activeTab) || QUICK_TABS[0];

  const { data, loading, error, refetch } = useAsyncData(
    () =>
      api.getCustomers({
        risk_tier: currentTab.risk_tier,
        churn_status: currentTab.churn_status,
        search,
        sort_by: sortBy,
        sort_dir: sortDir,
        page,
        page_size: 15,
      }),
    [activeTab, search, sortBy, sortDir, page]
  );

  const toggleSort = (col) => {
    if (sortBy === col) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(col);
      setSortDir('desc');
    }
    setPage(1);
  };

  const openCustomerDrawer = async (customerId) => {
    setProfileLoading(true);
    setSelectedProfile({ customerID: customerId });
    try {
      const details = await api.getCustomerProfile(customerId);
      setSelectedProfile(details);
    } catch {
      setSelectedProfile(null);
    } finally {
      setProfileLoading(false);
    }
  };

  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-5"
    >
      {/* Controls */}
      <div className="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {QUICK_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                  activeTab === tab.id
                    ? 'bg-indigo-600 border-indigo-500 text-white shadow-glow'
                    : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, contract, payment..."
              className="w-full rounded-xl bg-slate-900/90 border border-slate-700/70 pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      {loading && !data ? (
        <Skeleton className="h-[520px]" />
      ) : (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/90 text-slate-400 uppercase text-[11px] border-b border-slate-800">
                <tr>
                  {[
                    ['customerID', 'Customer ID'],
                    ['Contract', 'Contract'],
                    ['InternetService', 'Internet'],
                    ['tenure', 'Tenure'],
                    ['MonthlyCharges', 'Monthly ($)'],
                    ['Churn', 'Actual Churn'],
                    ['churn_probability', 'Churn Probability'],
                    ['risk_level', 'Predicted Risk'],
                  ].map(([col, label]) => (
                    <th key={col} className="px-4 py-3.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort(col)}
                        className="inline-flex items-center gap-1 hover:text-white transition-colors"
                      >
                        {label}
                        <ArrowUpDown className="w-3 h-3 opacity-60" />
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {data?.items?.map((row) => (
                  <tr
                    key={row.customerID}
                    onClick={() => openCustomerDrawer(row.customerID)}
                    className="hover:bg-indigo-950/30 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3.5 font-mono font-semibold text-cyan-300">
                      {row.customerID}
                    </td>
                    <td className="px-4 py-3.5 text-slate-200">{row.Contract}</td>
                    <td className="px-4 py-3.5 text-slate-300">{row.InternetService}</td>
                    <td className="px-4 py-3.5 text-slate-300">{row.tenure} mo</td>
                    <td className="px-4 py-3.5 text-slate-200">
                      ${Number(row.MonthlyCharges).toFixed(2)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          row.Churn === 'Yes'
                            ? 'bg-rose-500/15 text-rose-300'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {row.Churn}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono font-semibold text-white">
                      {(Number(row.churn_probability) * 100).toFixed(1)}%
                    </td>
                    <td className="px-4 py-3.5">
                      <RiskBadge level={row.risk_level} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-4 py-3.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
            <span>
              Showing page <strong className="text-white">{data?.page}</strong> of{' '}
              <strong className="text-white">{data?.total_pages}</strong> (
              {data?.total?.toLocaleString()} matching accounts) · Click any row for profile
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 disabled:opacity-40 hover:bg-slate-800"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={!data || page >= data.total_pages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 disabled:opacity-40 hover:bg-slate-800"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customer Profile Slide-Over Drawer */}
      {selectedProfile && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            onClick={() => setSelectedProfile(null)}
          />
          <div className="relative w-full max-w-lg bg-[#080D21] border-l border-slate-800 h-full overflow-y-auto p-6 z-10 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <span className="text-[11px] font-mono text-cyan-400">CUSTOMER PROFILE</span>
                <h3 className="text-xl font-bold text-white">{selectedProfile.customerID}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProfile(null)}
                className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
                aria-label="Close profile drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {profileLoading || !selectedProfile.attributes ? (
              <div className="py-16 flex items-center justify-center gap-2 text-sm text-slate-400">
                <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
                Loading ML risk analysis...
              </div>
            ) : (
              <>
                <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-400">ML Churn Probability</p>
                    <p className="text-2xl font-extrabold text-white mt-0.5">
                      {(selectedProfile.churn_probability * 100).toFixed(1)}%
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Actual Historical Churn:{' '}
                      <strong className="text-slate-200">{selectedProfile.actual_churn}</strong>
                    </p>
                  </div>
                  <RiskBadge level={selectedProfile.risk_level} />
                </div>

                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-cyan-300 mb-3">
                    Top Risk Drivers
                  </h4>
                  <div className="space-y-2">
                    {selectedProfile.top_drivers?.slice(0, 4).map((d, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-slate-900/80 border border-slate-800 p-3 text-xs"
                      >
                        <div className="flex justify-between font-medium text-white mb-1">
                          <span>
                            {d.feature}: {d.value}
                          </span>
                          <span
                            className={
                              d.direction === 'increases_risk'
                                ? 'text-rose-400 font-mono'
                                : 'text-emerald-400 font-mono'
                            }
                          >
                            {d.impact >= 0 ? '+' : ''}
                            {(d.impact * 100).toFixed(1)} pp
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">{d.explanation}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <ShieldCheck className="w-4 h-4 text-cyan-400" />
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                      Recommended Retention Playbook
                    </h4>
                  </div>
                  <div className="space-y-2">
                    {selectedProfile.recommended_actions?.map((act, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-indigo-950/30 border border-indigo-500/25 p-3 text-xs"
                      >
                        <p className="font-semibold text-white">{act.title}</p>
                        <p className="text-cyan-200 mt-1">{act.suggested_action}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                    Complete Account Attributes (19 Features)
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {Object.entries(selectedProfile.attributes)
                      .filter(([k]) => k !== 'customerID')
                      .map(([key, val]) => (
                        <div
                          key={key}
                          className="rounded-lg bg-slate-900/70 border border-slate-800/80 px-3 py-2"
                        >
                          <span className="text-[10px] text-slate-400 block">{key}</span>
                          <span className="text-slate-100 font-medium">{String(val)}</span>
                        </div>
                      ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
