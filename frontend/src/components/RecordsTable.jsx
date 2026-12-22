function formatUSD(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

export default function RecordsTable({ records, isAdmin, onEdit, onDelete }) {
  return (
    <section className="card table-card" aria-label="Daily performance records">
      <div className="card-header-row">
        <div>
          <h3>Daily Performance Records</h3>
          <p className="card-subtitle">
            Showing {records.length} record{records.length === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {records.length === 0 ? (
        <div className="empty-state">
          No performance records found. Adjust your filters
          {isAdmin ? ' or add a new record.' : '.'}
        </div>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Vessel</th>
                <th>Region</th>
                <th>HS Code</th>
                <th className="num-col">Hire Rate</th>
                <th className="num-col">Market Rate</th>
                <th className="num-col">Spread</th>
                {isAdmin && <th className="actions-col">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => {
                const spread = Number(rec.hire_rate) - Number(rec.market_rate);
                return (
                  <tr key={rec.id}>
                    <td>{rec.date}</td>
                    <td><strong>{rec.vessel_name}</strong></td>
                    <td>
                      <span className="pill">{rec.region_name}</span>
                    </td>
                    <td>
                      <code className="hs-badge">{rec.hs_code}</code>
                    </td>
                    <td className="num-col hire-text">{formatUSD(rec.hire_rate)}</td>
                    <td className="num-col market-text">{formatUSD(rec.market_rate)}</td>
                    <td className={`num-col ${spread >= 0 ? 'positive-text' : 'negative-text'}`}>
                      {spread >= 0 ? '+' : ''}
                      {formatUSD(spread)}
                    </td>
                    {isAdmin && (
                      <td className="actions-col">
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          onClick={() => onEdit(rec)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => onDelete(rec)}
                        >
                          Delete
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
