import React, { useEffect, useState } from "react";

// const API_BASE_URL = "https://ai-tour-assistant.onrender.com";
const API_BASE_URL = "http://127.0.0.1:8000";

function App() {
  const [websites, setWebsites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [modalLogs, setModalLogs] = useState([]);
  const [modalWebsite, setModalWebsite] = useState(null);

  useEffect(() => {
    async function fetchWebsites() {
      try {
        const res = await fetch(`${API_BASE_URL}/websites`);
        const data = await res.json();

        if (Array.isArray(data)) setWebsites(data);
        else setWebsites([]);
        setLoading(false);
      } catch (err) {
        console.error("Fetch error:", err);
        setError(err.message);
        setLoading(false);
      }
    }

    fetchWebsites();
  }, []);

  const handleShowLogs = async (site) => {
    try {
      const res = await fetch(`${API_BASE_URL}/websites/${site.id}/logs`);
      const logs = await res.json();
      setModalLogs(logs);
      setModalWebsite(site);
      setShowModal(true);
    } catch (err) {
      console.error("Failed to fetch logs", err);
    }
  };

  if (loading) return <p className="p-6 text-gray-500">Loading websites...</p>;
  if (error)
    return <p className="p-6 text-red-500">Error fetching data: {error}</p>;

  const filteredWebsites = websites.filter(
    (site) =>
      site.domain.toLowerCase().includes(search.toLowerCase()) ||
      (site.owner_email && site.owner_email.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-4xl font-bold mb-6 text-center text-gray-800">
        Plugin Admin Dashboard
      </h1>

      <div className="mb-6 flex justify-center">
        <input
          type="text"
          placeholder="Search by domain or email..."
          className="border p-2 rounded-lg w-full max-w-md focus:outline-none focus:ring-2 focus:ring-blue-400"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredWebsites.map((site) => (
          <div
            key={site.id}
            className="bg-white shadow-md rounded-xl p-5 hover:shadow-xl transition-shadow duration-200"
          >
            <div className="flex justify-between items-center mb-2 space-x-2">
              <h2 className="flex-1 truncate font-semibold">{site.domain}</h2>
              <select
                value={site.license_status || "inactive"}
                onChange={async (e) => {
                  const newStatus = e.target.value;

                  try {
                    const res = await fetch(
                      `${API_BASE_URL}/licenses/${site.id}/status`,
                      {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ status: newStatus }),
                      }
                    );
                    const data = await res.json();

                    setWebsites((prev) =>
                      prev.map((w) =>
                        w.id === site.id ? { ...w, license_status: data.status } : w
                      )
                    );
                  } catch (err) {
                    console.error("Failed to update license:", err);
                  }
                }}
                className={`px-3 py-1 text-sm rounded-full font-semibold min-w-22.5 text-center ${
                  site.license_status === "active"
                    ? "bg-green-100 text-green-800"
                    : site.license_status === "suspended"
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>

            <div className="text-gray-600 text-sm mb-2">
              <p><strong>ID:</strong> {site.id}</p>
              <p><strong>Owner:</strong> {site.owner_email || "-"}</p>
              <p><strong>Plugin Version:</strong> {site.plugin_version || "-"}</p>
            </div>

            <div className="text-gray-700 text-sm break-all mb-2">
              <p><strong>API Key:</strong> {site.api_key || "-"}</p>
              <p><strong>License Key:</strong> {site.license_key || "-"}</p>
              <p><strong>WordPress Version:</strong> {site.wordpress_version || "-"}</p>
              <p><strong>PHP Version:</strong> {site.php_version || "-"}</p>
              <p><strong>Active Plugins Count:</strong> {site.active_plugins_count || "-"}</p>
              <p><strong>Active Theme:</strong> {site.active_theme || "-"}</p>
              <p><strong>Theme Version:</strong> {site.theme_version || "-"}</p>
              <p><strong>Server Software:</strong> {site.server_software || "-"}</p>
            </div>

            <div className="text-gray-500 text-xs mt-2">
              <p>
                <strong>Created:</strong>{" "}
                {site.created_at ? new Date(site.created_at).toLocaleString() : "-"}
              </p>
              <p>
                <strong>Last Seen:</strong>{" "}
                {site.last_seen ? new Date(site.last_seen).toLocaleString() : "-"}
              </p>
            </div>

            {/* Show Logs Button */}
            <button
              onClick={() => handleShowLogs(site)}
              className="mt-2 px-3 py-1 text-sm bg-blue-100 text-blue-800 rounded hover:bg-blue-200"
            >
              Show Logs
            </button>
          </div>
        ))}
      </div>

      {filteredWebsites.length === 0 && (
        <p className="text-center mt-6 text-gray-500">
          No websites found matching your search.
        </p>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50">
          <div className="bg-white rounded-lg p-6 w-11/12 max-w-2xl relative">
            <h2 className="text-xl font-bold mb-4">Logs for {modalWebsite.domain}</h2>

            <div className="max-h-96 overflow-y-auto">
              {modalLogs.length > 0 ? (
                modalLogs.map((log, idx) => (
                  <div key={idx} className="border-b py-2">
                    <p><strong>{log.event_type}</strong>: {log.message}</p>
                    <p className="text-xs text-gray-500">{new Date(log.created_at).toLocaleString()}</p>
                  </div>
                ))
              ) : (
                <p className="text-gray-500">No logs found.</p>
              )}
            </div>

            <button
              onClick={() => setShowModal(false)}
              className="absolute top-3 right-3 px-2 py-1 bg-red-200 text-red-800 rounded hover:bg-red-300"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;