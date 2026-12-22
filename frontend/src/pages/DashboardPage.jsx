import { useCallback, useEffect, useState } from 'react';
import apiClient, { extractErrorMessage } from '../api/client';
import AdminDataForm from '../components/AdminDataForm';
import FilterBar from '../components/FilterBar';
import PerformanceCharts from '../components/PerformanceCharts';
import RecordsTable from '../components/RecordsTable';
import SummaryCards from '../components/SummaryCards';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { isAdmin } = useAuth();

  const [vessels, setVessels] = useState([]);
  const [regions, setRegions] = useState([]);
  const [records, setRecords] = useState([]);
  const [aggregated, setAggregated] = useState([]);
  const [summary, setSummary] = useState(null);
  const [dateBounds, setDateBounds] = useState({ minDate: '', maxDate: '' });

  const [filters, setFilters] = useState({
    vessel: '',
    region: '',
    startDate: '',
    endDate: '',
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Admin modal state
  const [showForm, setShowForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadMetadata = useCallback(async () => {
    try {
      const [vesselRes, regionRes] = await Promise.all([
        apiClient.get('/vessels/'),
        apiClient.get('/regions/'),
      ]);
      setVessels(vesselRes.data);
      setRegions(regionRes.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load vessels and regions.'));
    }
  }, []);

  const loadDashboardData = useCallback(async (activeFilters) => {
    setLoading(true);
    setError('');

    const params = {};
    if (activeFilters.vessel) params.vessel = activeFilters.vessel;
    if (activeFilters.region) params.region = activeFilters.region;
    if (activeFilters.startDate) params.start_date = activeFilters.startDate;
    if (activeFilters.endDate) params.end_date = activeFilters.endDate;

    try {
      const [perfRes, aggRes, sumRes] = await Promise.all([
        apiClient.get('/performance/', { params }),
        apiClient.get('/performance/aggregated/', { params }),
        apiClient.get('/dashboard/summary/', { params }),
      ]);

      setRecords(perfRes.data);
      setAggregated(aggRes.data);
      setSummary(sumRes.data);

      if (sumRes.data.min_date && sumRes.data.max_date) {
        setDateBounds({
          minDate: sumRes.data.min_date,
          maxDate: sumRes.data.max_date,
        });
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load performance analytics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    loadDashboardData(filters);
  }, [filters, loadDashboardData]);

  function handleFilterChange(patch) {
    setFilters((prev) => ({ ...prev, ...patch }));
    setSuccess('');
  }

  function handleResetFilters() {
    setFilters({ vessel: '', region: '', startDate: '', endDate: '' });
    setSuccess('');
  }

  function openAddModal() {
    setEditingRecord(null);
    setFormError('');
    setShowForm(true);
  }

  function openEditModal(record) {
    setEditingRecord(record);
    setFormError('');
    setShowForm(true);
  }

  async function handleSaveRecord(payload) {
    setSaving(true);
    setFormError('');
    setSuccess('');

    try {
      if (editingRecord) {
        await apiClient.put(`/performance/${editingRecord.id}/`, payload);
        setSuccess('Performance record updated successfully.');
      } else {
        await apiClient.post('/performance/', payload);
        setSuccess('New performance record added successfully.');
      }
      setShowForm(false);
      setEditingRecord(null);
      await loadDashboardData(filters);
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Failed to save record.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteRecord(record) {
    const confirmed = window.confirm(
      `Delete record for ${record.vessel_name} (${record.region_name}) on ${record.date}?`
    );
    if (!confirmed) return;

    setError('');
    setSuccess('');
    try {
      await apiClient.delete(`/performance/${record.id}/`);
      setSuccess('Performance record deleted successfully.');
      await loadDashboardData(filters);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete record.'));
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>Performance Dashboard</h1>
          <p className="page-subtitle">
            {isAdmin
              ? 'Manage daily vessel records and monitor hire vs. market rates across regions.'
              : 'Read-only market intelligence view. Filter by vessel, region, and date range.'}
          </p>
        </div>

        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            + Add Daily Record
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <SummaryCards summary={summary} />

      <FilterBar
        vessels={vessels}
        regions={regions}
        filters={filters}
        dateBounds={dateBounds}
        onFilterChange={handleFilterChange}
        onReset={handleResetFilters}
      />

      {loading ? (
        <div className="card loading-card">
          <div className="spinner" />
          <span>Refreshing charts and metrics...</span>
        </div>
      ) : (
        <>
          <PerformanceCharts
            records={records}
            aggregated={aggregated}
            vessels={vessels}
            selectedVessel={filters.vessel}
          />
          <RecordsTable
            records={records}
            isAdmin={isAdmin}
            onEdit={openEditModal}
            onDelete={handleDeleteRecord}
          />
        </>
      )}

      {showForm && isAdmin && (
        <AdminDataForm
          vessels={vessels}
          regions={regions}
          editingRecord={editingRecord}
          saving={saving}
          error={formError}
          onSubmit={handleSaveRecord}
          onCancel={() => {
            setShowForm(false);
            setEditingRecord(null);
            setFormError('');
          }}
        />
      )}
    </div>
  );
}
