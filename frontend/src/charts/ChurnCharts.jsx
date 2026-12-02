import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const TOOLTIP_STYLE = {
  backgroundColor: 'rgba(9, 14, 35, 0.96)',
  border: '1px solid rgba(99, 102, 241, 0.35)',
  borderRadius: '12px',
  color: '#f8fafc',
  fontSize: '12px',
  boxShadow: '0 10px 25px rgba(2, 6, 23, 0.6)',
};

const DONUT_COLORS = ['#06B6D4', '#F43F5E'];
const RISK_COLORS = {
  Low: '#10B981',
  Medium: '#F59E0B',
  High: '#F43F5E',
};

export function ChurnDonutChart({ data = [] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={62}
            outerRadius={92}
            paddingAngle={4}
            stroke="rgba(5,8,22,0.8)"
            strokeWidth={2}
          >
            {data.map((_, idx) => (
              <Cell key={idx} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(val, name, props) => [
              `${Number(val).toLocaleString()} (${props.payload.percentage}%)`,
              name,
            ]}
          />
          <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TenureTrendChart({ data = [] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="churnTrendGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.45} />
              <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="predRiskGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
          <XAxis dataKey="cohort" stroke="#94a3b8" fontSize={11} />
          <YAxis stroke="#94a3b8" fontSize={11} unit="%" />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(val, name) => [`${val}%`, name]}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <Area
            type="monotone"
            dataKey="churn_rate"
            name="Observed Churn Rate"
            stroke="#8B5CF6"
            strokeWidth={2.5}
            fill="url(#churnTrendGrad)"
          />
          <Line
            type="monotone"
            dataKey="avg_predicted_risk"
            name="Avg Predicted Risk"
            stroke="#06B6D4"
            strokeWidth={2}
            dot={{ r: 3, fill: '#06B6D4' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ContractChurnChart({ data = [] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
          <XAxis dataKey="category" stroke="#94a3b8" fontSize={11} />
          <YAxis stroke="#94a3b8" fontSize={11} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <Bar dataKey="retained" name="Retained" stackId="a" fill="#06B6D4" radius={[0, 0, 4, 4]} />
          <Bar dataKey="churned" name="Churned" stackId="a" fill="#F43F5E" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ChargesBracketChart({ data = [] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
          <XAxis dataKey="bracket" stroke="#94a3b8" fontSize={11} />
          <YAxis stroke="#94a3b8" fontSize={11} unit="%" />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(val, name) => [name === 'Churn Rate' ? `${val}%` : val, name]}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <Bar dataKey="churn_rate" name="Churn Rate" fill="#3B82F6" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RiskDistributionChart({ data = [] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
          <XAxis dataKey="risk_level" stroke="#94a3b8" fontSize={11} />
          <YAxis stroke="#94a3b8" fontSize={11} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(val, _name, props) => [
              `${Number(val).toLocaleString()} accounts (${props.payload.percentage}%)`,
              'Customers',
            ]}
          />
          <Bar dataKey="count" name="Accounts" radius={[8, 8, 0, 0]}>
            {data.map((entry, idx) => (
              <Cell key={idx} fill={RISK_COLORS[entry.risk_level] || '#6366F1'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function FeatureImportanceChart({ data = [], maxItems = 10 }) {
  const sliced = data.slice(0, maxItems).map((d) => ({
    ...d,
    pct: Number((d.importance * 100).toFixed(1)),
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={sliced}
          layout="vertical"
          margin={{ top: 4, right: 20, left: 28, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" horizontal={false} />
          <XAxis type="number" stroke="#94a3b8" fontSize={11} unit="%" />
          <YAxis type="category" dataKey="feature" stroke="#cbd5e1" fontSize={11} width={112} />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(val) => [`${val}% normalized importance`, 'Weight']}
          />
          <Bar dataKey="pct" name="Importance (%)" fill="#8B5CF6" radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function GroupedRateChart({ data = [], color = '#06B6D4', height = 'h-64' }) {
  return (
    <div className={`${height} w-full`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
          <XAxis dataKey="category" stroke="#94a3b8" fontSize={11} />
          <YAxis stroke="#94a3b8" fontSize={11} unit="%" />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(val, name, props) => {
              if (name === 'Churn Rate') {
                return [`${val}% (${props.payload.churned}/${props.payload.total})`, name];
              }
              return [val, name];
            }}
          />
          <Bar dataKey="churn_rate" name="Churn Rate" fill={color} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
