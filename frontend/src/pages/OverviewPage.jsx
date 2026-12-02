import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  DollarSign,
  Percent,
  ShieldAlert,
  UserCheck,
  UserMinus,
  Users,
} from 'lucide-react';
import { api } from '../services/api';
import { useAsyncData } from '../hooks/useAsyncData';
import { DEFAULT_FILTERS, FilterBar } from '../components/dashboard/FilterBar';
import {
  ChartCard,
  DashboardSkeleton,
  ErrorState,
  StatCard,
} from '../components/ui/SharedUI';
import {
  ChargesBracketChart,
  ChurnDonutChart,
  ContractChurnChart,
  FeatureImportanceChart,
  RiskDistributionChart,
  TenureTrendChart,
} from '../charts/ChurnCharts';

export default function OverviewPage() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const {
    data: bundle,
    loading,
    error,
    refetch,
  } = useAsyncData(async () => {
    const [summary, distribution, importance] = await Promise.all([
      api.getDashboardSummary(filters),
      api.getChurnDistribution(filters),
      api.getFeatureImportance(),
    ]);
    return { summary, distribution, importance };
  }, [filters]);

  if (error) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  const summary = bundle?.summary;
  const dist = bundle?.distribution;
  const imp = bundle?.importance;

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
        totalFiltered={summary?.total_customers}
      />

      {loading || !summary || !dist ? (
        <DashboardSkeleton />
      ) : (
        <>
          {/* 6 KPI Cards calculated from actual dataset */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <StatCard
              title="Total Customers"
              value={summary.total_customers.toLocaleString()}
              subtitle={`Of ${summary.dataset_total_rows.toLocaleString()} loaded accounts`}
              icon={Users}
              accent="indigo"
            />
            <StatCard
              title="Churned Customers"
              value={summary.churned_customers.toLocaleString()}
              subtitle="Historical Churn = Yes"
              icon={UserMinus}
              accent="rose"
            />
            <StatCard
              title="Active Customers"
              value={summary.active_customers.toLocaleString()}
              subtitle="Historical Churn = No"
              icon={UserCheck}
              accent="cyan"
            />
            <StatCard
              title="Overall Churn Rate"
              value={`${summary.overall_churn_rate.toFixed(2)}%`}
              subtitle={`Avg tenure: ${summary.avg_tenure} months`}
              icon={Percent}
              accent="amber"
            />
            <StatCard
              title="High-Risk Customers"
              value={summary.high_risk_customers.toLocaleString()}
              subtitle={`$${summary.monthly_revenue_at_risk.toLocaleString()} / mo at risk (≥60% prob)`}
              icon={ShieldAlert}
              accent="rose"
            />
            <StatCard
              title="Avg Monthly Charges"
              value={`$${summary.avg_monthly_charges.toFixed(2)}`}
              subtitle="Mean recurring monthly billing"
              icon={DollarSign}
              accent="emerald"
            />
          </div>

          {/* Primary Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <ChartCard
              title="Churn Distribution"
              subtitle="Retained vs. churned account split"
              badge="Donut Breakdown"
              className="lg:col-span-5"
            >
              <ChurnDonutChart data={dist.donut} />
            </ChartCard>

            <ChartCard
              title="Churn Rate Across Customer Tenure"
              subtitle="Observed churn vs. model predicted risk by tenure cohort (Months 0–72)"
              badge="Cohort Trend"
              className="lg:col-span-7"
            >
              <TenureTrendChart data={dist.tenure_trend} />
              <div className="mt-3 flex items-start gap-2 text-[11px] text-slate-400 bg-slate-900/60 border border-slate-800 rounded-xl px-3 py-2">
                <AlertCircle className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                <span>{dist.time_series_note}</span>
              </div>
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard
              title="Contract Type Analysis"
              subtitle="Retained vs. churned volume across contract terms"
              badge="Segmented Bar"
            >
              <ContractChurnChart data={dist.contract_analysis} />
            </ChartCard>

            <ChartCard
              title="Monthly Charges Churn Analysis"
              subtitle="Observed churn rate across recurring monthly fee tiers"
              badge="Pricing Sensitivity"
            >
              <ChargesBracketChart data={dist.charges_analysis} />
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard
              title="Customer Risk Distribution"
              subtitle="ML-predicted Low (<35%), Medium (35–59%), and High (≥60%) risk tiers"
              badge="ML Scoring"
            >
              <RiskDistributionChart data={dist.risk_distribution} />
            </ChartCard>

            <ChartCard
              title="Top Model Feature Importance"
              subtitle={`Normalized importance from ${imp?.selected_model_name || 'Trained Model'}`}
              badge="Explainability"
            >
              <FeatureImportanceChart data={imp?.selected_model_importance || []} maxItems={8} />
            </ChartCard>
          </div>
        </>
      )}
    </motion.div>
  );
}
