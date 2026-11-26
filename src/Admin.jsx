import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "./api";
import "./analytics.css";

export default function Admin({ user }) {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updating, setUpdating] = useState(null);

  const load = async () => {
    try {
      const r = await api.get("/admin/users");
      setUsers(r.data.users);
    } catch (e) {
      setError(e.response?.status === 403 ? "forbidden" : "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const toggleRole = async (u) => {
    setUpdating(u._id);
    try {
      const newRole = u.role === "admin" ? "user" : "admin";
      await api.put(`/admin/users/${u._id}/role`, { role: newRole });
      setUsers(prev => prev.map(x => x._id === u._id ? { ...x, role: newRole } : x));
    } catch (e) {
      load();
    } finally {
      setUpdating(null);
    }
  };

  const totalTopos = users.reduce((s, u) => s + (u.topologies || 0), 0);
  const totalTraces = users.reduce((s, u) => s + (u.traces || 0), 0);
  const adminCount = users.filter(u => u.role === "admin").length;

  return (
    <div className="an-shell" style={{ minHeight: "100vh" }}>
      <div className="an-header">
        <div className="an-header-left">
          <div className="an-trace-id">
            <button className="an-back-btn" onClick={() => navigate("/")}>← BACK TO LAB</button>
            <span className="an-label">SIGNED IN AS</span>
            <span className="an-mono">{user?.email}</span>
          </div>
          <div className="an-meta-row">
            <span className="an-meta-item"><span className="an-label">ROLE</span><span style={{ color: "#00d4ff" }}>ADMIN</span></span>
          </div>
        </div>
        <div className="an-header-center">
          <div className="an-title-glow" style={{ fontSize: "clamp(14px,2vw,24px)" }}>PACKETPLAY ADMIN</div>
          <div className="an-subtitle">USER MANAGEMENT</div>
        </div>
        <div className="an-header-right" />
      </div>

      <div style={{ padding: "16px" }}>
        {loading && (
          <div style={{ textAlign: "center", padding: "60px", color: "rgba(0,212,255,.4)", fontFamily: "monospace", fontSize: "12px" }}>
            Loading users…
          </div>
        )}

        {error === "forbidden" && (
          <div style={{ textAlign: "center", padding: "60px" }}>
            <div style={{ color: "#ff3b5c", fontSize: "14px", marginBottom: "8px" }}>Administrator access required.</div>
            <div style={{ color: "rgba(0,212,255,.4)", fontSize: "11px" }}>Your account does not have admin privileges.</div>
          </div>
        )}

        {!loading && !error && <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "8px", marginBottom: "16px" }}>
            {[
              { label: "TOTAL USERS",      val: users.length },
              { label: "ADMINS",           val: adminCount },
              { label: "TOTAL TOPOLOGIES", val: totalTopos },
              { label: "TOTAL TRACES",     val: totalTraces },
            ].map(t => (
              <div key={t.label} className="an-panel" style={{ textAlign: "center", padding: "14px 10px" }}>
                <div className="an-label" style={{ marginBottom: "6px" }}>{t.label}</div>
                <div style={{ fontFamily: "'Orbitron',monospace", fontSize: "24px", fontWeight: 700, color: "#c8e0ff" }}>{t.val}</div>
              </div>
            ))}
          </div>

          <div className="an-panel" style={{ padding: 0, overflow: "hidden" }}>
            <div className="an-panel-head" style={{ padding: "10px 14px" }}>◉ REGISTERED USERS</div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid rgba(0,212,255,.1)" }}>
                    {["NAME","EMAIL","ROLE","TOPOLOGIES","TRACES","JOINED","ACTIONS"].map(h => (
                      <th key={h} style={{ textAlign: "left", padding: "8px 14px", fontFamily: "monospace", fontSize: "8px", letterSpacing: "1px", color: "rgba(0,212,255,.45)", fontWeight: 400 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u._id} style={{ borderBottom: "1px solid rgba(0,212,255,.05)" }}>
                      <td style={{ padding: "10px 14px", color: "#c8e0ff", fontWeight: 500 }}>{u.name}</td>
                      <td style={{ padding: "10px 14px", color: "rgba(0,212,255,.7)", fontFamily: "monospace", fontSize: "10px" }}>{u.email}</td>
                      <td style={{ padding: "10px 14px" }}>
                        <span className="an-error-badge" style={u.role === "admin" ? { color: "#00d4ff", borderColor: "rgba(0,212,255,.4)", background: "rgba(0,212,255,.1)" } : { color: "rgba(0,212,255,.4)", borderColor: "rgba(0,212,255,.15)", background: "transparent" }}>
                          {u.role.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding: "10px 14px", color: "rgba(0,212,255,.55)", fontFamily: "monospace" }}>{u.topologies}</td>
                      <td style={{ padding: "10px 14px", color: "rgba(0,212,255,.55)", fontFamily: "monospace" }}>{u.traces}</td>
                      <td style={{ padding: "10px 14px", color: "rgba(0,212,255,.4)", fontFamily: "monospace", fontSize: "9px" }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                      <td style={{ padding: "10px 14px" }}>
                        {u._id !== user?.id && (
                          <button
                            className="an-btn-view"
                            style={{ width: "auto", padding: "3px 10px", opacity: updating === u._id ? 0.5 : 1 }}
                            disabled={updating === u._id}
                            onClick={() => toggleRole(u)}
                          >
                            {updating === u._id ? "…" : u.role === "admin" ? "Demote" : "Make Admin"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>}
      </div>
    </div>
  );
}
