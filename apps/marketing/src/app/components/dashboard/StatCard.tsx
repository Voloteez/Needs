interface StatCardProps {
  label: string;
  value: number | string;
  total?: number;
  trend?: { value: number; isPositive: boolean };
  icon: React.ReactNode;
  color: "primary" | "success" | "warning" | "info" | "muted";
}

export default function StatCard({ label, value, total, trend, icon, color }: StatCardProps) {
  return (
    <div className="stat-card">
      <div className="stat-card-header">
        <span className="stat-card-label">{label}</span>
        <div className={`stat-card-icon stat-card-icon-${color}`}>
          {icon}
        </div>
      </div>

      <div className="stat-card-value">
        <span className="stat-card-number">{value}</span>
        {total !== undefined && (
          <span className="stat-card-total">/ {total}</span>
        )}
      </div>

      {trend && (
        <div className="stat-card-trend">
          <span className={`stat-card-trend-badge ${trend.isPositive ? "positive" : "negative"}`}>
            {trend.isPositive ? "↑" : "↓"} {trend.value}%
          </span>
          <span className="stat-card-trend-label">vs last month</span>
        </div>
      )}
    </div>
  );
}
