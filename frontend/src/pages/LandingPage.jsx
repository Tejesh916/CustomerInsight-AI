import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Brain,
  CheckCircle2,
  Cpu,
  Database,
  ExternalLink,
  Github,
  Layers,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  Users,
  Zap,
} from 'lucide-react';

const GITHUB_URL = 'https://github.com/Tejesh916/Customer-Churn-Prediction';

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Data Cleaning & Audit',
    desc: 'Parses 7,043 customer accounts across 21 schema columns, resolves numeric TotalCharges gaps, and normalizes SeniorCitizen indicators.',
    icon: Database,
  },
  {
    step: '02',
    title: 'Leak-Free Preprocessing',
    desc: 'Standardizes tenure, MonthlyCharges, and TotalCharges alongside One-Hot Encoding inside a unified scikit-learn ColumnTransformer.',
    icon: Layers,
  },
  {
    step: '03',
    title: 'Multi-Model Validation',
    desc: 'Benchmarks Random Forest, Logistic Regression, Decision Tree, SVM, and KNN on a stratified 70/30 split with ROC-AUC and F1 tracking.',
    icon: Cpu,
  },
  {
    step: '04',
    title: 'Risk Scoring & Action',
    desc: 'Scores individual or batch accounts in real time, explains key risk drivers, and recommends targeted retention interventions.',
    icon: Sparkles,
  },
];

const TECH_STACK = [
  { name: 'React 18 + Vite', role: 'Fast SPA & Modular UI' },
  { name: 'Tailwind CSS', role: 'Enterprise Dark Design System' },
  { name: 'Recharts + Framer Motion', role: 'Interactive Charts & Transitions' },
  { name: 'FastAPI + Pydantic v2', role: 'Typed ML Inference Backend' },
  { name: 'Scikit-learn + Joblib', role: 'Pipeline & Classifier Serving' },
  { name: 'Pandas + NumPy', role: 'Cohort Analytics & CSV Auditing' },
];

export default function LandingPage() {
  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#050816] text-slate-100 bg-grid-pattern relative overflow-hidden">
      {/* Subtle Ambient Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-32 w-[520px] h-[520px] rounded-full bg-indigo-600/15 blur-[130px]" />
        <div className="absolute top-1/3 -right-40 w-[480px] h-[480px] rounded-full bg-cyan-500/12 blur-[130px]" />
      </div>

      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-[#050816]/80 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 flex items-center justify-center shadow-glow">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-white tracking-tight text-lg leading-none block">
                ChurnIQ
              </span>
              <span className="text-[10px] text-cyan-300 font-medium uppercase tracking-wider">
                CustomerInsight AI
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-300">
            <button
              type="button"
              onClick={() => scrollToSection('overview')}
              className="hover:text-white transition-colors"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="hover:text-white transition-colors"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('capabilities')}
              className="hover:text-white transition-colors"
            >
              ML Capabilities
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('tech-stack')}
              className="hover:text-white transition-colors"
            >
              Tech Stack
            </button>
          </nav>

          <div className="flex items-center gap-3">
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white bg-slate-900/80 border border-slate-700/70 transition-colors"
            >
              <Github className="w-4 h-4" />
              GitHub
            </a>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white shadow-glow transition-all"
            >
              Explore Dashboard
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-14 pb-20 sm:pt-20 sm:pb-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-xs font-medium text-cyan-300">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              Predict Churn. Retain Customers. Grow Revenue.
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight text-white leading-[1.08]">
              Understand Your Customers{' '}
              <span className="bg-gradient-to-r from-indigo-400 via-blue-400 to-cyan-300 bg-clip-text text-transparent">
                Before They Leave.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              ChurnIQ turns your customer billing, contract, and service usage records into
              real-time ML churn probabilities, cohort risk analytics, and actionable retention
              strategies—powered by a validated Scikit-learn inference backend.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-semibold text-sm shadow-glow transition-all"
              >
                Explore Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => scrollToSection('how-it-works')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-slate-900/80 hover:bg-slate-800/80 border border-slate-700/80 text-slate-200 font-semibold text-sm transition-colors"
              >
                How It Works
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-800/80 max-w-lg">
              <div>
                <p className="text-2xl font-bold text-white">7,043</p>
                <p className="text-xs text-slate-400">Customer Records</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-cyan-300">85.8%</p>
                <p className="text-xs text-slate-400">Random Forest ROC-AUC</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-indigo-300">26.5%</p>
                <p className="text-xs text-slate-400">Dataset Churn Rate</p>
              </div>
            </div>
          </motion.div>

          {/* Animated Dashboard Preview Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="glass-card rounded-3xl p-5 sm:p-6 border-indigo-500/25 relative">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800/80">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-mono text-slate-400">
                    churniq-live-inference.v1
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  Validated Pipeline Active
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 my-4">
                <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">
                    Dataset Churn Split
                  </p>
                  <p className="text-xl font-bold text-white mt-1">1,869 / 7,043</p>
                  <p className="text-xs text-rose-300 mt-1">26.54% historical churn</p>
                </div>
                <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">
                    Best Test Accuracy
                  </p>
                  <p className="text-xl font-bold text-white mt-1">81.37%</p>
                  <p className="text-xs text-cyan-300 mt-1">Notebook RF · 500 trees</p>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-medium">
                    Top Observed Churn Risk Signals
                  </span>
                  <span className="text-slate-400">Customer Churn (2).csv</span>
                </div>
                {[
                  { label: 'Month-to-Month Contract', pct: 42.7, color: 'bg-rose-500' },
                  { label: 'Fiber Optic Internet', pct: 41.9, color: 'bg-indigo-500' },
                  { label: 'Electronic Check Billing', pct: 45.3, color: 'bg-violet-500' },
                  { label: 'Two-Year Contract (Low Risk)', pct: 2.8, color: 'bg-emerald-500' },
                ].map((bar) => (
                  <div key={bar.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300">{bar.label}</span>
                      <span className="font-mono text-slate-200">{bar.pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, bar.pct * 2)}%` }}
                        transition={{ duration: 0.9, delay: 0.25 }}
                        className={`h-full rounded-full ${bar.color}`}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                <span>19 validated customer features</span>
                <Link
                  to="/dashboard/predict"
                  className="text-cyan-300 hover:text-cyan-200 font-medium inline-flex items-center gap-1"
                >
                  Run Live Prediction <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 1. Platform Overview */}
      <section id="overview" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">Platform Overview</h2>
          <p className="text-sm sm:text-base text-slate-400 mt-3">
            Built directly on the Customer Churn Prediction repository—combining exploratory
            analytics, real-time ML risk scoring, and customer retention intelligence in one workspace.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: BarChart3,
              title: 'Interactive Cohort Analytics',
              desc: 'Slice 7,043 customer accounts by contract type, tenure cohort, monthly charges, demographics, and add-on services.',
            },
            {
              icon: Brain,
              title: 'Genuine ML Risk Scoring',
              desc: 'Predict individual or batch CSV churn probability using the persisted Scikit-learn pipeline—never synthetic mock numbers.',
            },
            {
              icon: ShieldCheck,
              title: 'Actionable Retention Playbooks',
              desc: 'Identify high-risk customers early and receive tailored interventions grounded in per-customer feature sensitivity drivers.',
            },
          ].map((card) => (
            <div key={card.title} className="glass-card glass-card-hover rounded-2xl p-6">
              <div className="w-11 h-11 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center mb-4">
                <card.icon className="w-5 h-5 text-cyan-300" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">{card.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 2. How Churn Prediction Works */}
      <section id="how-it-works" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">How Churn Prediction Works</h2>
          <p className="text-sm sm:text-base text-slate-400 mt-3">
            End-to-end reproducibility from the original Jupyter Notebook to production FastAPI inference.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PIPELINE_STEPS.map((item) => (
            <div key={item.step} className="glass-card rounded-2xl p-6 relative">
              <span className="text-xs font-mono text-cyan-400 font-semibold">STEP {item.step}</span>
              <div className="w-10 h-10 rounded-xl bg-slate-800/90 border border-slate-700/70 flex items-center justify-center my-4">
                <item.icon className="w-5 h-5 text-indigo-400" />
              </div>
              <h3 className="text-base font-semibold text-white mb-2">{item.title}</h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Machine Learning Capabilities & 4. Customer Risk Analysis */}
      <section id="capabilities" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="glass-card rounded-2xl p-6 sm:p-8">
            <div className="flex items-center gap-2 text-cyan-300 text-xs font-semibold uppercase tracking-wider mb-3">
              <Cpu className="w-4 h-4" /> Machine Learning Capabilities
            </div>
            <h3 className="text-2xl font-bold text-white mb-3">
              Five Evaluated Classifiers. One Production Pipeline.
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed mb-6">
              All models are trained and evaluated on the stratified 70/30 split of{' '}
              <code className="text-cyan-300">Customer Churn (2).csv</code> without preprocessing
              data leakage.
            </p>
            <div className="space-y-3 text-sm">
              {[
                'Random Forest (500 trees): 81.00% accuracy · 0.8582 ROC-AUC',
                'Logistic Regression: 81.09% accuracy · 0.6182 Churn F1 · 0.8577 ROC-AUC',
                'Support Vector Machine (SVC): 80.85% accuracy · 0.8072 ROC-AUC',
                'K-Nearest Neighbors (k=11): 78.20% accuracy · 0.8163 ROC-AUC',
                'Decision Tree (max_depth=6): 78.10% accuracy · 0.8339 ROC-AUC',
              ].map((line) => (
                <div key={line} className="flex items-start gap-2.5 text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{line}</span>
                </div>
              ))}
            </div>
            <Link
              to="/dashboard/models"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-300 hover:text-indigo-200"
            >
              Inspect Confusion Matrices & ROC Curves <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="glass-card rounded-2xl p-6 sm:p-8">
            <div className="flex items-center gap-2 text-rose-300 text-xs font-semibold uppercase tracking-wider mb-3">
              <TrendingDown className="w-4 h-4" /> Customer Risk Analysis
            </div>
            <h3 className="text-2xl font-bold text-white mb-3">
              Pinpoint High-Risk Segments Before Renewal
            </h3>
            <p className="text-sm text-slate-400 leading-relaxed mb-6">
              ChurnIQ automatically segments accounts into Low (&lt;35%), Medium (35–59%), and High
              (≥60%) predicted churn risk tiers and highlights statistical patterns across your base.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { label: 'Contract Vulnerability', detail: 'Month-to-month vs. 1 & 2-year lock-in' },
                { label: 'Tenure Cliff', detail: 'First 12 months show highest attrition' },
                { label: 'Service Stickiness', detail: 'OnlineSecurity & TechSupport impact' },
                { label: 'Billing Friction', detail: 'Electronic check vs. automatic payments' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl bg-slate-900/75 border border-slate-800 p-4"
                >
                  <p className="text-sm font-semibold text-white">{item.label}</p>
                  <p className="text-xs text-slate-400 mt-1">{item.detail}</p>
                </div>
              ))}
            </div>
            <Link
              to="/dashboard/insights"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300 hover:text-cyan-200"
            >
              Explore Retention Insights <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Business Benefits */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="glass-card rounded-3xl p-6 sm:p-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
            <div>
              <h2 className="text-2xl font-bold text-white">Built for Revenue & Retention Teams</h2>
              <p className="text-sm text-slate-400 mt-1">
                Designed for telecom operators, subscription SaaS, fintech, and customer success leaders.
              </p>
            </div>
            <Link
              to="/dashboard/explorer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600/20 border border-indigo-500/40 text-indigo-200 hover:bg-indigo-600/30 text-sm font-medium shrink-0"
            >
              <Users className="w-4 h-4" /> Open Customer Explorer
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { title: 'Proactive Outreach', text: 'Prioritize Customer Success calls by predicted churn probability.' },
              { title: 'Targeted Incentives', text: 'Reserve discounts for high-risk month-to-month accounts.' },
              { title: 'Batch CSV Scoring', text: 'Score new customer cohorts and export actionable CRM lists.' },
              { title: 'Transparent ML', text: 'Audit exact feature weights, ROC curves, and missing data quality.' },
            ].map((b) => (
              <div key={b.title} className="rounded-2xl bg-slate-900/70 border border-slate-800/90 p-5">
                <Zap className="w-4 h-4 text-cyan-400 mb-3" />
                <h4 className="text-sm font-semibold text-white">{b.title}</h4>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{b.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Technology Stack & 7. Project Information */}
      <section id="tech-stack" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            <h2 className="text-2xl font-bold text-white mb-2">Technology Stack</h2>
            <p className="text-sm text-slate-400 mb-6">
              Production-ready full-stack architecture configured for Render Static Site & Web Service deployment.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {TECH_STACK.map((t) => (
                <div
                  key={t.name}
                  className="glass-card rounded-xl p-4 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{t.name}</p>
                    <p className="text-xs text-slate-400">{t.role}</p>
                  </div>
                  <span className="w-2 h-2 rounded-full bg-cyan-400" />
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 glass-card rounded-2xl p-6">
            <h3 className="text-lg font-bold text-white mb-2">Project Information</h3>
            <p className="text-sm text-slate-400 leading-relaxed mb-5">
              ChurnIQ (<strong className="text-slate-200">CustomerInsight AI</strong>) transforms the
              open-source <code className="text-cyan-300">ChurnPrediction.ipynb</code> research
              notebook and <code className="text-cyan-300">Customer Churn (2).csv</code> dataset into
              an interactive enterprise retention intelligence platform.
            </p>
            <div className="space-y-2 text-xs text-slate-300 mb-6">
              <div className="flex justify-between py-1.5 border-b border-slate-800">
                <span className="text-slate-400">Dataset Size</span>
                <span>7,043 rows × 21 columns</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800">
                <span className="text-slate-400">Input Features</span>
                <span>19 numeric & categorical attributes</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-800">
                <span className="text-slate-400">Target Variable</span>
                <span>Churn (Yes: 1,869 / No: 5,174)</span>
              </div>
            </div>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-medium text-white transition-colors"
            >
              <Github className="w-4 h-4" />
              View Source Repository
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* 8. Footer */}
      <footer className="border-t border-slate-800/80 py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-400" />
            <span>
              <strong className="text-slate-200">ChurnIQ</strong> · CustomerInsight AI Platform
            </span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/dashboard" className="hover:text-white transition-colors">
              Dashboard
            </Link>
            <Link to="/dashboard/predict" className="hover:text-white transition-colors">
              Predictor
            </Link>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition-colors inline-flex items-center gap-1"
            >
              <Github className="w-3.5 h-3.5" /> GitHub Repository
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
