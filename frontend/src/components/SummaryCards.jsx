function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export default function SummaryCards({ summary }) {
  const avgSpread = summary?.avg_spread ?? 0;
  const spreadPositive = avgSpread >= 0;

  return (
    <section className="kpi-grid" aria-label="Performance summary">
      <div className="kpi-card">
        <div className="kpi-label">
          <span className="legend-dot market-dot" /> Avg. Market Rate
        </div>
        <div className="kpi-value market-text">{formatCurrency(summary?.avg_market_rate)}</div>
        <div className="kpi-sub">Total: {formatCurrency(summary?.total_market_rate)}</div>
      </div>

      <div className="kpi-card">
        <div className="kpi-label">
          <span className="legend-dot hire-dot" /> Avg. Hire Rate
        </div>
        <div className="kpi-value hire-text">{formatCurrency(summary?.avg_hire_rate)}</div>
        <div className="kpi-sub">Total: {formatCurrency(summary?.total_hire_rate)}</div>
      </div>

      <div className="kpi-card">
        <div className="kpi-label">Avg. Daily Spread (Hire - Market)</div>
        <div className={`kpi-value ${spreadPositive ? 'positive-text' : 'negative-text'}`}>
          {spreadPositive ? '+' : ''}
          {formatCurrency(avgSpread)}
        </div>
        <div className="kpi-sub">
          {spreadPositive ? 'Outperforming market' : 'Below market benchmark'}
        </div>
      </div>

      <div className="kpi-card">
        <div className="kpi-label">Matching Records</div>
        <div className="kpi-value">{summary?.record_count ?? 0}</div>
        <div className="kpi-sub">
          {summary?.vessel_count ?? 0} vessels · {summary?.region_count ?? 0} regions
        </div>
      </div>
    </section>
  );
}
