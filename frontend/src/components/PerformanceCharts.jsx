import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const MARKET_BLUE = '#2563eb';
const HIRE_YELLOW = '#eab308';

function formatUSD(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function formatAxisUSD(value) {
  if (Math.abs(value) >= 1000) {
    return `$${(value / 1000).toFixed(0)}k`;
  }
  return `$${value}`;
}

function IndividualTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;
  const spread = Number(row.hire_rate) - Number(row.market_rate);

  return (
    <div className="custom-tooltip">
      <div className="tooltip-title">{row.date}</div>
      <div className="tooltip-meta">
        <span><strong>Vessel:</strong> {row.vessel_name}</span>
        <span><strong>Region:</strong> {row.region_name}</span>
        <span className="tooltip-hs"><strong>HS Code:</strong> {row.hs_code}</span>
      </div>
      <div className="tooltip-values">
        <div className="tooltip-row">
          <span className="legend-dot market-dot" />
          Market Rate: <strong>{formatUSD(row.market_rate)}</strong>
        </div>
        <div className="tooltip-row">
          <span className="legend-dot hire-dot" />
          Hire Rate: <strong>{formatUSD(row.hire_rate)}</strong>
        </div>
        <div className={`tooltip-spread ${spread >= 0 ? 'positive-text' : 'negative-text'}`}>
          Spread: {spread >= 0 ? '+' : ''}
          {formatUSD(spread)}
        </div>
      </div>
    </div>
  );
}

// Aggregated tooltip intentionally excludes HS Code per requirement
function AggregatedTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;
  const spread = Number(row.total_hire_rate) - Number(row.total_market_rate);

  return (
    <div className="custom-tooltip">
      <div className="tooltip-title">{row.date} (Daily Sum)</div>
      <div className="tooltip-meta">
        <span><strong>Records Combined:</strong> {row.record_count}</span>
      </div>
      <div className="tooltip-values">
        <div className="tooltip-row">
          <span className="legend-dot market-dot" />
          Total Market Rate: <strong>{formatUSD(row.total_market_rate)}</strong>
        </div>
        <div className="tooltip-row">
          <span className="legend-dot hire-dot" />
          Total Hire Rate: <strong>{formatUSD(row.total_hire_rate)}</strong>
        </div>
        <div className={`tooltip-spread ${spread >= 0 ? 'positive-text' : 'negative-text'}`}>
          Net Spread: {spread >= 0 ? '+' : ''}
          {formatUSD(spread)}
        </div>
      </div>
    </div>
  );
}

export default function PerformanceCharts({ records, aggregated, vessels, selectedVessel }) {
  const [chartTab, setChartTab] = useState('both');
  const [individualFocusVessel, setIndividualFocusVessel] = useState('');

  // Ensure the individual chart plots one clean daily line when multiple vessels exist
  const effectiveVesselId = selectedVessel || individualFocusVessel;

  const individualData = useMemo(() => {
    let source = [...records];
    if (effectiveVesselId) {
      source = source.filter((item) => String(item.vessel) === String(effectiveVesselId));
    }
    return source
      .sort((a, b) => a.date.localeCompare(b.date) || a.vessel_name.localeCompare(b.vessel_name))
      .map((item) => ({
        ...item,
        hire_rate: Number(item.hire_rate),
        market_rate: Number(item.market_rate),
        label: effectiveVesselId ? item.date : `${item.date} (${item.region_code})`,
      }));
  }, [records, effectiveVesselId]);

  return (
    <section className="charts-section" aria-label="Performance charts">
      <div className="chart-toolbar">
        <h2>Market vs. Hire Rate Charts</h2>
        <div className="tab-group" role="tablist" aria-label="Chart view toggle">
          <button
            type="button"
            className={`tab-btn ${chartTab === 'both' ? 'active' : ''}`}
            onClick={() => setChartTab('both')}
          >
            Both Charts
          </button>
          <button
            type="button"
            className={`tab-btn ${chartTab === 'individual' ? 'active' : ''}`}
            onClick={() => setChartTab('individual')}
          >
            Individual View
          </button>
          <button
            type="button"
            className={`tab-btn ${chartTab === 'aggregated' ? 'active' : ''}`}
            onClick={() => setChartTab('aggregated')}
          >
            Aggregated View
          </button>
        </div>
      </div>

      <div className={`charts-grid ${chartTab === 'both' ? 'two-col' : 'one-col'}`}>
        {(chartTab === 'both' || chartTab === 'individual') && (
          <div className="card chart-card">
            <div className="card-header-row">
              <div>
                <h3>Individual Vessel Performance</h3>
                <p className="card-subtitle">
                  Daily hire vs. market rate with <strong>HS code</strong> shown in hover tooltip
                </p>
              </div>
              {!selectedVessel && vessels.length > 0 && (
                <select
                  className="compact-select"
                  value={individualFocusVessel}
                  onChange={(e) => setIndividualFocusVessel(e.target.value)}
                  aria-label="Focus vessel for individual chart"
                >
                  <option value="">All matching records</option>
                  {vessels.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {individualData.length === 0 ? (
              <div className="empty-state">No records match the selected filters.</div>
            ) : (
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={320}>
                  <LineChart data={individualData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      minTickGap={20}
                    />
                    <YAxis
                      tickFormatter={formatAxisUSD}
                      tick={{ fontSize: 11, fill: '#475569' }}
                    />
                    <Tooltip content={<IndividualTooltip />} />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="market_rate"
                      name="Market Rate (USD)"
                      stroke={MARKET_BLUE}
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: MARKET_BLUE }}
                      activeDot={{ r: 6 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="hire_rate"
                      name="Hire Rate (USD)"
                      stroke={HIRE_YELLOW}
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: HIRE_YELLOW }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        )}

        {(chartTab === 'both' || chartTab === 'aggregated') && (
          <div className="card chart-card">
            <div className="card-header-row">
              <div>
                <h3>Aggregated Daily Performance</h3>
                <p className="card-subtitle">
                  Combined daily sums of hire &amp; market rates (HS codes omitted)
                </p>
              </div>
            </div>

            {aggregated.length === 0 ? (
              <div className="empty-state">No aggregated data for the selected filters.</div>
            ) : (
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={320}>
                  <LineChart data={aggregated} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      minTickGap={20}
                    />
                    <YAxis
                      tickFormatter={formatAxisUSD}
                      tick={{ fontSize: 11, fill: '#475569' }}
                    />
                    <Tooltip content={<AggregatedTooltip />} />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="total_market_rate"
                      name="Total Market Rate (USD)"
                      stroke={MARKET_BLUE}
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: MARKET_BLUE }}
                      activeDot={{ r: 6 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="total_hire_rate"
                      name="Total Hire Rate (USD)"
                      stroke={HIRE_YELLOW}
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: HIRE_YELLOW }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
