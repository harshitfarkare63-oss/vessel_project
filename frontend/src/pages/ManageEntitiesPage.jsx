import { useCallback, useEffect, useState } from 'react';
import apiClient, { extractErrorMessage } from '../api/client';

const VESSEL_TYPES = [
  'Bulk Carrier',
  'Tanker',
  'Container Ship',
  'LNG Carrier',
  'General Cargo',
];

export default function ManageEntitiesPage() {
  const [vessels, setVessels] = useState([]);
  const [regions, setRegions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Vessel form state
  const [vesselForm, setVesselForm] = useState({
    name: '',
    imo_number: '',
    vessel_type: 'Bulk Carrier',
  });
  const [editingVesselId, setEditingVesselId] = useState(null);

  // Region form state
  const [regionForm, setRegionForm] = useState({
    name: '',
    code: '',
    description: '',
  });
  const [editingRegionId, setEditingRegionId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [vRes, rRes] = await Promise.all([
        apiClient.get('/vessels/'),
        apiClient.get('/regions/'),
      ]);
      setVessels(vRes.data);
      setRegions(rRes.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load vessels and regions.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSaveVessel(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const payload = {
      name: vesselForm.name.trim(),
      imo_number: vesselForm.imo_number.trim() || null,
      vessel_type: vesselForm.vessel_type,
    };

    try {
      if (editingVesselId) {
        await apiClient.put(`/vessels/${editingVesselId}/`, payload);
        setSuccess('Vessel updated successfully.');
      } else {
        await apiClient.post('/vessels/', payload);
        setSuccess('Vessel added successfully.');
      }
      setVesselForm({ name: '', imo_number: '', vessel_type: 'Bulk Carrier' });
      setEditingVesselId(null);
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not save vessel.'));
    }
  }

  function startEditVessel(v) {
    setEditingVesselId(v.id);
    setVesselForm({
      name: v.name,
      imo_number: v.imo_number || '',
      vessel_type: v.vessel_type,
    });
    setSuccess('');
    setError('');
  }

  async function handleDeleteVessel(v) {
    if (!window.confirm(`Delete vessel "${v.name}"?`)) return;
    setError('');
    setSuccess('');
    try {
      await apiClient.delete(`/vessels/${v.id}/`);
      setSuccess('Vessel deleted successfully.');
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not delete vessel.'));
    }
  }

  async function handleSaveRegion(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const payload = {
      name: regionForm.name.trim(),
      code: regionForm.code.trim().toUpperCase(),
      description: regionForm.description.trim(),
    };

    try {
      if (editingRegionId) {
        await apiClient.put(`/regions/${editingRegionId}/`, payload);
        setSuccess('Region updated successfully.');
      } else {
        await apiClient.post('/regions/', payload);
        setSuccess('Region added successfully.');
      }
      setRegionForm({ name: '', code: '', description: '' });
      setEditingRegionId(null);
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not save region.'));
    }
  }

  function startEditRegion(r) {
    setEditingRegionId(r.id);
    setRegionForm({
      name: r.name,
      code: r.code,
      description: r.description || '',
    });
    setSuccess('');
    setError('');
  }

  async function handleDeleteRegion(r) {
    if (!window.confirm(`Delete region "${r.name}"?`)) return;
    setError('');
    setSuccess('');
    try {
      await apiClient.delete(`/regions/${r.id}/`);
      setSuccess('Region deleted successfully.');
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not delete region.'));
    }
  }

  if (loading) {
    return (
      <div className="card loading-card">
        <div className="spinner" />
        <span>Loading vessels and regions...</span>
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>Manage Vessels &amp; Regions</h1>
          <p className="page-subtitle">
            Office Admin console to add, update, or remove fleet vessels and trade regions.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="manage-grid">
        {/* Vessels Panel */}
        <section className="card">
          <h3>{editingVesselId ? 'Edit Vessel' : 'Add Vessel'}</h3>
          <form onSubmit={handleSaveVessel} className="entity-form">
            <div className="form-group">
              <label htmlFor="vessel-name">Vessel Name *</label>
              <input
                id="vessel-name"
                type="text"
                placeholder="e.g. MV Emerald Wave"
                value={vesselForm.name}
                onChange={(e) => setVesselForm((p) => ({ ...p, name: e.target.value }))}
                required
              />
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="vessel-imo">IMO Number</label>
                <input
                  id="vessel-imo"
                  type="text"
                  placeholder="IMO9123456"
                  value={vesselForm.imo_number}
                  onChange={(e) => setVesselForm((p) => ({ ...p, imo_number: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label htmlFor="vessel-type">Vessel Type *</label>
                <select
                  id="vessel-type"
                  value={vesselForm.vessel_type}
                  onChange={(e) => setVesselForm((p) => ({ ...p, vessel_type: e.target.value }))}
                >
                  {VESSEL_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="inline-actions">
              <button type="submit" className="btn btn-primary">
                {editingVesselId ? 'Update Vessel' : 'Add Vessel'}
              </button>
              {editingVesselId && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setEditingVesselId(null);
                    setVesselForm({ name: '', imo_number: '', vessel_type: 'Bulk Carrier' });
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="table-scroll entity-table">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>IMO</th>
                  <th>Type</th>
                  <th className="num-col">Records</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {vessels.map((v) => (
                  <tr key={v.id}>
                    <td><strong>{v.name}</strong></td>
                    <td><code>{v.imo_number || '—'}</code></td>
                    <td>{v.vessel_type}</td>
                    <td className="num-col">{v.record_count}</td>
                    <td className="actions-col">
                      <button type="button" className="btn btn-sm btn-secondary" onClick={() => startEditVessel(v)}>
                        Edit
                      </button>
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDeleteVessel(v)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Regions Panel */}
        <section className="card">
          <h3>{editingRegionId ? 'Edit Region' : 'Add Region'}</h3>
          <form onSubmit={handleSaveRegion} className="entity-form">
            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="region-name">Region Name *</label>
                <input
                  id="region-name"
                  type="text"
                  placeholder="e.g. Africa"
                  value={regionForm.name}
                  onChange={(e) => setRegionForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="region-code">Code *</label>
                <input
                  id="region-code"
                  type="text"
                  placeholder="e.g. AFR"
                  value={regionForm.code}
                  onChange={(e) => setRegionForm((p) => ({ ...p, code: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="region-desc">Description</label>
              <input
                id="region-desc"
                type="text"
                placeholder="Optional shipping corridor description"
                value={regionForm.description}
                onChange={(e) => setRegionForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>

            <div className="inline-actions">
              <button type="submit" className="btn btn-primary">
                {editingRegionId ? 'Update Region' : 'Add Region'}
              </button>
              {editingRegionId && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setEditingRegionId(null);
                    setRegionForm({ name: '', code: '', description: '' });
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="table-scroll entity-table">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Code</th>
                  <th className="num-col">Records</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {regions.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.name}</strong>
                      {r.description && <div className="sub-text">{r.description}</div>}
                    </td>
                    <td><code className="hs-badge">{r.code}</code></td>
                    <td className="num-col">{r.record_count}</td>
                    <td className="actions-col">
                      <button type="button" className="btn btn-sm btn-secondary" onClick={() => startEditRegion(r)}>
                        Edit
                      </button>
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDeleteRegion(r)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
