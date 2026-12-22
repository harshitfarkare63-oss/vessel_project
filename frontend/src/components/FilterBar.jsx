import DateRangeSlider from './DateRangeSlider';

export default function FilterBar({
  vessels,
  regions,
  filters,
  dateBounds,
  onFilterChange,
  onReset,
}) {
  return (
    <section className="card filter-card" aria-label="Dashboard filters">
      <div className="filter-grid">
        <div className="form-group">
          <label htmlFor="filter-vessel">Vessel</label>
          <select
            id="filter-vessel"
            value={filters.vessel}
            onChange={(e) => onFilterChange({ vessel: e.target.value })}
          >
            <option value="">All Vessels</option>
            {vessels.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="filter-region">Region</label>
          <select
            id="filter-region"
            value={filters.region}
            onChange={(e) => onFilterChange({ region: e.target.value })}
          >
            <option value="">All Regions</option>
            {regions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.code})
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="filter-start">Start Date</label>
          <input
            id="filter-start"
            type="date"
            value={filters.startDate}
            max={filters.endDate || dateBounds.maxDate || undefined}
            onChange={(e) => onFilterChange({ startDate: e.target.value })}
          />
        </div>

        <div className="form-group">
          <label htmlFor="filter-end">End Date</label>
          <input
            id="filter-end"
            type="date"
            value={filters.endDate}
            min={filters.startDate || dateBounds.minDate || undefined}
            onChange={(e) => onFilterChange({ endDate: e.target.value })}
          />
        </div>

        <div className="form-group filter-reset-group">
          <button type="button" className="btn btn-secondary" onClick={onReset}>
            Reset Filters
          </button>
        </div>
      </div>

      <DateRangeSlider
        minDate={dateBounds.minDate}
        maxDate={dateBounds.maxDate}
        startDate={filters.startDate}
        endDate={filters.endDate}
        onChange={({ startDate, endDate }) => onFilterChange({ startDate, endDate })}
      />
    </section>
  );
}
