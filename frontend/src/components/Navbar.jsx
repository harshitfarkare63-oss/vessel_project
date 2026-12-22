import { useAuth } from '../context/AuthContext';

export default function Navbar({ activePage, onNavigate }) {
  const { user, isAdmin, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand" onClick={() => onNavigate('dashboard')} role="button" tabIndex={0}>
          <span className="brand-icon" aria-hidden="true">
            ⚓
          </span>
          <div>
            <div className="brand-title">Vessel Market Analysis</div>
            <div className="brand-subtitle">Hire vs. Market Rate Analytics</div>
          </div>
        </div>

        <nav className="nav-links" aria-label="Primary navigation">
          <button
            type="button"
            className={`nav-btn ${activePage === 'dashboard' ? 'active' : ''}`}
            onClick={() => onNavigate('dashboard')}
          >
            Dashboard
          </button>
          {isAdmin && (
            <button
              type="button"
              className={`nav-btn ${activePage === 'manage' ? 'active' : ''}`}
              onClick={() => onNavigate('manage')}
            >
              Vessels &amp; Regions
            </button>
          )}
        </nav>

        <div className="nav-user">
          <div className="user-info">
            <span className="user-name">{user?.first_name || user?.username}</span>
            <span className={`role-badge ${isAdmin ? 'role-admin' : 'role-user'}`}>
              {isAdmin ? 'Office Admin' : 'Office User · Read Only'}
            </span>
          </div>
          <button type="button" className="btn btn-outline-light btn-sm" onClick={logout}>
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
