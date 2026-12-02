import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import LandingPage from './pages/LandingPage';
import OverviewPage from './pages/OverviewPage';
import CustomerAnalyticsPage from './pages/CustomerAnalyticsPage';
import ChurnPredictionPage from './pages/ChurnPredictionPage';
import CustomerExplorerPage from './pages/CustomerExplorerPage';
import ModelPerformancePage from './pages/ModelPerformancePage';
import RetentionInsightsPage from './pages/RetentionInsightsPage';
import DataManagementPage from './pages/DataManagementPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<OverviewPage />} />
          <Route path="analytics" element={<CustomerAnalyticsPage />} />
          <Route path="predict" element={<ChurnPredictionPage />} />
          <Route path="explorer" element={<CustomerExplorerPage />} />
          <Route path="models" element={<ModelPerformancePage />} />
          <Route path="insights" element={<RetentionInsightsPage />} />
          <Route path="data" element={<DataManagementPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
