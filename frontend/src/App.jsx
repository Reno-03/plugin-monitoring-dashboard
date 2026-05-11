import React, { useEffect, useState } from "react";
import "./App.css";

const API_BASE_URL = "http://127.0.0.1:8000";

// ─── Icons ───────────────────────────────────────────────────────────────────

const OctocatIcon = () => (
  <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor">
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
  </svg>
);

const GlobeIcon = () => (
  <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor">
    <path d="M8 0a8 8 0 100 16A8 8 0 008 0zM1.92 4.792A6.97 6.97 0 017 2.051v1.2c0 .527-.16 1.042-.46 1.476L4.96 6.9a6.98 6.98 0 00-3.04-2.108zM8 14a6 6 0 110-12A6 6 0 018 14z"/>
  </svg>
);

const SearchIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" className="search-icon">
    <path d="M10.68 11.74a6 6 0 01-7.922-8.982 6 6 0 018.982 7.922l3.04 3.04a.749.749 0 01-.326 1.275.749.749 0 01-.734-.215l-3.04-3.04zM11.5 7a4.499 4.499 0 11-8.997 0A4.499 4.499 0 0111.5 7z"/>
  </svg>
);

// ─── Helpers ─────────────────────────────────────────────────────────────────

function isOnline(lastSeen) {
  if (!lastSeen) return false;
  return Date.now() - new Date(lastSeen).getTime() < 5 * 60 * 1000;
}

function fmtDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

// ─── Components ──────────────────────────────────────────────────────────────

function StatusSelect({ site, onChange }) {
  const cls =
    site.license_status === "active"    ? "status-active" :
    site.license_status === "suspended" ? "status-suspended" :
                                          "status-inactive";
  return (
    <select value={site.license_status || "inactive"} onChange={onChange} className={`status-select ${cls}`}>
      <option value="active">Active</option>
      <option value="inactive">Inactive</option>
      <option value="suspended">Suspended</option>
    </select>
  );
}

function SiteCard({ site, onUpdateStatus, onShowLogs }) {
  const handleStatusChange = async (e) => {
    const newStatus = e.target.value;
    try {
      const res = await fetch(`${API_BASE_URL}/licenses/${site.id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      onUpdateStatus(site.id, data.status);
    } catch (err) {
      console.error("Failed to update license:", err);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-domain-wrap">
          <span className="card-domain" title={site.domain}>{site.domain}</span>
        </div>
        <StatusSelect site={site} onChange={handleStatusChange} />
      </div>

      <div className="meta">
        <div className="meta-item">
          <span className="meta-label">Owner</span>
          <span className="meta-value highlight">{site.owner_email || "—"}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">ID</span>
          <span className="meta-value">{site.id}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Plugin ver</span>
          <span className="meta-value">{site.plugin_version || "—"}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">WP ver</span>
          <span className="meta-value">{site.wordpress_version || "—"}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">PHP</span>
          <span className="meta-value">{site.php_version || "—"}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Plugins</span>
          <span className="meta-value">{site.active_plugins_count ?? "—"}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Theme</span>
          <span className="meta-value">{site.active_theme || "—"}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Server</span>
          <span className="meta-value">{site.server_software || "—"}</span>
        </div>
      </div>

      <div className="divider" />

      <div className="key-row">
        <div className="key-item">
          <span className="key-label">API Key</span>
          <span className={`key-value ${!site.api_key ? "empty" : ""}`}>{site.api_key || "not set"}</span>
        </div>
        <div className="key-item">
          <span className="key-label">License</span>
          <span className={`key-value ${!site.license_key ? "empty" : ""}`}>{site.license_key || "not set"}</span>
        </div>
      </div>

      <div className="divider" />

      <div className="timestamps">
        <div className="ts-item">
          <span className="ts-dot" />
          <span>Created {fmtDate(site.created_at)}</span>
        </div>
        <div className="ts-item">
          <span className={`ts-dot ${isOnline(site.last_seen) ? "online" : ""}`} />
          <span>{isOnline(site.last_seen) ? "Online" : `Seen ${fmtDate(site.last_seen)}`}</span>
        </div>
      </div>

      <div className="card-footer">
        <button className="btn btn-ghost" onClick={() => onShowLogs(site)}>
           View Logs
        </button>
      </div>
    </div>
  );
}

function LogsModal({ site, logs, onClose }) {
  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <div>
            <div className="modal-title">Activity Logs</div>
            <div className="modal-subtitle">{site.domain}</div>
          </div>
          <button className="modal-close" onClick={onClose}>✕ Close</button>
        </div>
        <div className="modal-body">
          {logs.length > 0 ? (
            logs.map((log, idx) => (
              <div key={idx} className="log-item">
                <span className="log-event">{log.event_type}</span>
                <span className="log-message">{log.message}</span>
                <span className="log-time">{fmtDate(log.created_at)}</span>
              </div>
            ))
          ) : (
            <div className="modal-empty">No log entries found for this site.</div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── App ─────────────────────────────────────────────────────────────────────

export default function App() {
  const [websites, setWebsites] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [search, setSearch]     = useState("");
  const [modal, setModal]       = useState(null);

  useEffect(() => {
    fetch(`${API_BASE_URL}/websites`)
      .then((r) => r.json())
      .then((data) => { setWebsites(Array.isArray(data) ? data : []); setLoading(false); })
      .catch((err) => { setError(err.message); setLoading(false); });
  }, []);

  const handleShowLogs = async (site) => {
    try {
      const res  = await fetch(`${API_BASE_URL}/websites/${site.id}/logs`);
      const logs = await res.json();
      setModal({ site, logs });
    } catch (err) {
      console.error("Failed to fetch logs:", err);
    }
  };

  const handleUpdateStatus = (id, status) =>
    setWebsites((prev) => prev.map((w) => w.id === id ? { ...w, license_status: status } : w));

  const filtered = websites.filter((s) =>
    s.domain.toLowerCase().includes(search.toLowerCase()) ||
    (s.owner_email && s.owner_email.toLowerCase().includes(search.toLowerCase()))
  );

  if (loading) return (
    <div className="app-root">
      <div className="state-screen"><div className="spinner" /><span>Fetching sites…</span></div>
    </div>
  );

  if (error) return (
    <div className="app-root">
      <div className="state-screen"><span className="err-icon">⚠</span><span>Error: {error}</span></div>
    </div>
  );

  return (
    <div className="app-root">
      <header className="header">
        <div className="header-logo">plugin-admin</div>
        <span className="header-divider">/</span>
        <span className="header-title">Dashboard</span>
        <div className="header-spacer" />
        <span className="header-badge">{websites.length} sites</span>
      </header>

      <main className="main">
        <div className="hero">
  <h1 className="hero-title">Plugin Admin</h1>
  <p className="hero-desc">Monitor and manage your WordPress plugin licenses across all registered sites.</p>
</div>
        <div className="toolbar">
          <div className="search-wrap">
            <SearchIcon />
            <input
              className="search-input"
              type="text"
              placeholder="Filter by domain or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span className="count-badge">{filtered.length} of {websites.length} sites</span>
        </div>

        {filtered.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">🔍</div>
            <h3>No results</h3>
            <p>No sites match &ldquo;{search}&rdquo;</p>
          </div>
        ) : (
          <div className="grid">
            {filtered.map((site) => (
              <SiteCard
                key={site.id}
                site={site}
                onUpdateStatus={handleUpdateStatus}
                onShowLogs={handleShowLogs}
              />
            ))}
          </div>
        )}
      </main>

      {modal && <LogsModal site={modal.site} logs={modal.logs} onClose={() => setModal(null)} />}
    </div>
  );
}