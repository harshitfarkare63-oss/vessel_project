import { useState } from 'react';
import Navbar from './components/Navbar';
import { useAuth } from './context/AuthContext';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import ManageEntitiesPage from './pages/ManageEntitiesPage';

export default function App() {
  const { user, loading, isAdmin } = useAuth();
  const [activePage, setActivePage] = useState('dashboard');

  if (loading) {
    return (
      <div className="fullscreen-state">
        <div className="spinner" />
        <p>Loading Vessel Market Performance Analysis System...</p>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const currentPage = activePage === 'manage' && isAdmin ? 'manage' : 'dashboard';

  return (
    <div className="app-shell">
      <Navbar activePage={currentPage} onNavigate={setActivePage} />
      <main className="main-container">
        {currentPage === 'dashboard' ? (
          <DashboardPage />
        ) : (
          <ManageEntitiesPage />
        )}
      </main>
    </div>
  );
}
