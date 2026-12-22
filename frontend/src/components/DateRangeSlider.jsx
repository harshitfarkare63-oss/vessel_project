const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toDayNumber(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / MS_PER_DAY);
}

function fromDayNumber(dayNum) {
  return new Date(dayNum * MS_PER_DAY).toISOString().slice(0, 10);
}

export default function DateRangeSlider({ minDate, maxDate, startDate, endDate, onChange }) {
  if (!minDate || !maxDate) {
    return null;
  }

  const minNum = toDayNumber(minDate);
  const maxNum = toDayNumber(maxDate);
  const totalSpan = Math.max(maxNum - minNum, 1);

  const safeStart = startDate ? Math.max(minNum, Math.min(toDayNumber(startDate), maxNum)) : minNum;
  const safeEnd = endDate ? Math.min(maxNum, Math.max(toDayNumber(endDate), safeStart)) : maxNum;

  const leftPercent = ((safeStart - minNum) / totalSpan) * 100;
  const rightPercent = ((safeEnd - minNum) / totalSpan) * 100;

  function handleStartSlider(e) {
    const nextStart = Math.min(Number(e.target.value), safeEnd);
    onChange({ startDate: fromDayNumber(nextStart), endDate: fromDayNumber(safeEnd) });
  }

  function handleEndSlider(e) {
    const nextEnd = Math.max(Number(e.target.value), safeStart);
    onChange({ startDate: fromDayNumber(safeStart), endDate: fromDayNumber(nextEnd) });
  }

  function applyPreset(days) {
    if (days === null) {
      onChange({ startDate: minDate, endDate: maxDate });
      return;
    }
    const nextStart = Math.max(minNum, maxNum - (days - 1));
    onChange({ startDate: fromDayNumber(nextStart), endDate: maxDate });
  }

  return (
    <div className="slider-section">
      <div className="slider-header">
        <span className="slider-title">Date Range Slider</span>
        <div className="preset-group">
          <button type="button" className="preset-btn" onClick={() => applyPreset(7)}>
            7D
          </button>
          <button type="button" className="preset-btn" onClick={() => applyPreset(14)}>
            14D
          </button>
          <button type="button" className="preset-btn" onClick={() => applyPreset(30)}>
            30D
          </button>
          <button type="button" className="preset-btn" onClick={() => applyPreset(null)}>
            All
          </button>
        </div>
      </div>

      <div className="dual-slider-wrapper">
        <div className="slider-track" />
        <div
          className="slider-range-highlight"
          style={{
            left: `${leftPercent}%`,
            width: `${Math.max(rightPercent - leftPercent, 0)}%`,
          }}
        />
        <input
          type="range"
          min={minNum}
          max={maxNum}
          value={safeStart}
          onChange={handleStartSlider}
          className="range-input"
          aria-label="Start date slider"
        />
        <input
          type="range"
          min={minNum}
          max={maxNum}
          value={safeEnd}
          onChange={handleEndSlider}
          className="range-input"
          aria-label="End date slider"
        />
      </div>

      <div className="slider-labels">
        <span>From: <strong>{fromDayNumber(safeStart)}</strong></span>
        <span>To: <strong>{fromDayNumber(safeEnd)}</strong></span>
      </div>
    </div>
  );
}
