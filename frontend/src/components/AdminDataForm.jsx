import { useEffect, useState } from 'react';

const EMPTY_FORM = {
  date: new Date().toISOString().slice(0, 10),
  vessel: '',
  region: '',
  hire_rate: '',
  market_rate: '',
  hs_code: '',
};

export default function AdminDataForm({
  vessels,
  regions,
  editingRecord,
  saving,
  error,
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (editingRecord) {
      setForm({
        date: editingRecord.date,
        vessel: String(editingRecord.vessel),
        region: String(editingRecord.region),
        hire_rate: String(editingRecord.hire_rate),
        market_rate: String(editingRecord.market_rate),
        hs_code: editingRecord.hs_code,
      });
    } else {
      setForm({
        ...EMPTY_FORM,
        vessel: vessels[0] ? String(vessels[0].id) : '',
        region: regions[0] ? String(regions[0].id) : '',
      });
    }
    setValidationError('');
  }, [editingRecord, vessels, regions]);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setValidationError('');
  }

  function handleSubmit(e) {
    e.preventDefault();

    if (!form.date || !form.vessel || !form.region) {
      setValidationError('Date, vessel, and region are required.');
      return;
    }
    if (Number(form.hire_rate) <= 0 || Number(form.market_rate) <= 0) {
      setValidationError('Hire rate and market rate must both be greater than 0.');
      return;
    }
    if (!/^(\d{4}(\.\d{2}){0,2}|\d{6,10})$/.test(form.hs_code.trim())) {
      setValidationError('HS Code must be 4-10 digits (example: 2709.00).');
      return;
    }

    onSubmit({
      date: form.date,
      vessel: Number(form.vessel),
      region: Number(form.region),
      hire_rate: Number(form.hire_rate).toFixed(2),
      market_rate: Number(form.market_rate).toFixed(2),
      hs_code: form.hs_code.trim(),
    });
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="record-modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <h3 id="record-modal-title">
            {editingRecord ? 'Edit Performance Record' : 'Add Daily Performance Record'}
          </h3>
          <button type="button" className="icon-close" onClick={onCancel} aria-label="Close">
            ×
          </button>
        </div>

        {(validationError || error) && (
          <div className="alert alert-error">{validationError || error}</div>
        )}

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="rec-date">Date *</label>
              <input
                id="rec-date"
                type="date"
                value={form.date}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => updateField('date', e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="rec-hs">HS Code *</label>
              <input
                id="rec-hs"
                type="text"
                placeholder="e.g. 2709.00"
                value={form.hs_code}
                onChange={(e) => updateField('hs_code', e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="rec-vessel">Vessel Name *</label>
              <select
                id="rec-vessel"
                value={form.vessel}
                onChange={(e) => updateField('vessel', e.target.value)}
                required
              >
                <option value="">Select vessel</option>
                {vessels.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="rec-region">Region *</label>
              <select
                id="rec-region"
                value={form.region}
                onChange={(e) => updateField('region', e.target.value)}
                required
              >
                <option value="">Select region</option>
                {regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="rec-hire">Hire Rate (USD/day) *</label>
              <input
                id="rec-hire"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="e.g. 21500.00"
                value={form.hire_rate}
                onChange={(e) => updateField('hire_rate', e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="rec-market">Market Rate (USD/day) *</label>
              <input
                id="rec-market"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="e.g. 20800.00"
                value={form.market_rate}
                onChange={(e) => updateField('market_rate', e.target.value)}
                required
              />
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingRecord ? 'Update Record' : 'Save Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
