import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { api } from '../services/api';
import { useAsyncData } from '../hooks/useAsyncData';
import { DEFAULT_FILTERS, FilterBar } from '../components/dashboard/FilterBar';
import { ChartCard, DashboardSkeleton, ErrorState } from '../components/ui/SharedUI';
import { GroupedRateChart } from '../charts/ChurnCharts';

export default function CustomerAnalyticsPage() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const {
    data: dist,
    loading,
    error,
    refetch,
  } = useAsyncData(() => api.getChurnDistribution(filters), [filters]);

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
        totalFiltered={dist?.total_filtered}
      />

      {loading || !dist ? (
        <DashboardSkeleton />
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard
              title="Internet Service Churn Rate"
              subtitle="Comparison across Fiber optic, DSL, and No internet accounts"
              badge="Service Tier"
            >
              <GroupedRateChart data={dist.internet_service_analysis} color="#8B5CF6" />
            </ChartCard>

            <ChartCard
              title="Payment Method Churn Rate"
              subtitle="Manual check methods vs. automatic recurring billing"
              badge="Billing Channel"
            >
              <GroupedRateChart data={dist.payment_method_analysis} color="#3B82F6" />
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            <ChartCard title="Senior Citizen Churn" subtitle="SeniorCitizen: Yes vs. No">
              <GroupedRateChart
                data={dist.demographic_analysis.senior_citizen}
                color="#F43F5E"
                height="h-52"
              />
            </ChartCard>
            <ChartCard title="Partner Status Churn" subtitle="Accounts with vs. without Partner">
              <GroupedRateChart
                data={dist.demographic_analysis.partner}
                color="#06B6D4"
                height="h-52"
              />
            </ChartCard>
            <ChartCard title="Dependents Churn" subtitle="Household dependents vs. single">
              <GroupedRateChart
                data={dist.demographic_analysis.dependents}
                color="#10B981"
                height="h-52"
              />
            </ChartCard>
            <ChartCard title="Gender Churn Split" subtitle="Female vs. Male churn parity">
              <GroupedRateChart
                data={dist.demographic_analysis.gender}
                color="#6366F1"
                height="h-52"
              />
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <ChartCard
              title="Online Security Add-On"
              subtitle="Observed churn by OnlineSecurity status"
            >
              <GroupedRateChart
                data={dist.service_retention_analysis.online_security}
                color="#06B6D4"
                height="h-56"
              />
            </ChartCard>
            <ChartCard
              title="Tech Support Add-On"
              subtitle="Observed churn by TechSupport subscription"
            >
              <GroupedRateChart
                data={dist.service_retention_analysis.tech_support}
                color="#8B5CF6"
                height="h-56"
              />
            </ChartCard>
            <ChartCard
              title="Paperless Billing"
              subtitle="Digital paperless vs. traditional paper billing"
            >
              <GroupedRateChart
                data={dist.service_retention_analysis.paperless_billing}
                color="#F59E0B"
                height="h-56"
              />
            </ChartCard>
          </div>
        </>
      )}
    </motion.div>
  );
}
