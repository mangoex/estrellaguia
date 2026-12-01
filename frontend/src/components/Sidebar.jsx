import React, { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Building2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  LogOut,
  QrCode,
  Radar,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Sidebar() {
  const { user, organization, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    document.documentElement.style.setProperty("--sidebar-width", collapsed ? "72px" : "260px");
  }, [collapsed]);

  const navItems = isAdmin
    ? [
        { to: "/dashboard-clima", label: "Dashboard Clima", icon: BarChart3 },
        { to: "/dashboard-360", label: "Dashboard 180°/360°", icon: Radar },
        { to: "/campaigns", label: "Campañas y QR", icon: QrCode },
        { to: "/templates", label: "Plantillas y Encuestas", icon: ClipboardList },
        { to: "/users", label: "Cuentas y Roles", icon: Users },
        { to: "/organization", label: "Organización", icon: Building2 },
      ]
    : [
        { to: "/dashboard-clima", label: "Clima de mi Área", icon: BarChart3 },
        { to: "/dashboard-360", label: "Mi Equipo / Mis Resultados", icon: Radar },
      ];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <aside className={`sidebar ${collapsed ? "sidebar--collapsed" : ""}`}>
      <button
        type="button"
        className="sidebar-toggle"
        onClick={() => setCollapsed((c) => !c)}
        aria-label={collapsed ? "Expandir menú" : "Colapsar menú"}
      >
        {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
      </button>

      <div className="sidebar-brand">
        {organization?.logo_url ? (
          <img
            src={organization.logo_url}
            alt={organization.name}
            style={{ width: 38, height: 38, borderRadius: 10, objectFit: "cover" }}
          />
        ) : (
          <div className="sidebar-logo-mark">EG</div>
        )}
        <div className="sidebar-brand-copy" style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: "#fff", lineHeight: 1.2 }}>
            {organization?.name || "Estrella Guía I.A.P."}
          </div>
          <div style={{ fontSize: 11, color: "#C7E678", marginTop: 2 }}>
            Clima &amp; 180°/360°
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={item.label}
              className={({ isActive }) =>
                `sidebar-nav-link ${isActive ? "sidebar-nav-link--active" : ""}`
              }
            >
              <Icon size={18} style={{ flexShrink: 0 }} />
              <span className="sidebar-label">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 6px" }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: "50%",
              background: "rgba(199, 230, 120, 0.2)",
              color: "#C7E678",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 700,
              fontSize: 13,
              flexShrink: 0,
            }}
          >
            {(user?.name || "U").slice(0, 2).toUpperCase()}
          </div>
          <div className="sidebar-profile-copy" style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {user?.name || "Usuario"}
            </div>
            <div style={{ fontSize: 11, color: "#94a3b8", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {isAdmin ? "Administrador" : user?.area || "Evaluador"}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="sidebar-nav-link"
          style={{ width: "100%", border: "none", background: "transparent", cursor: "pointer" }}
          title="Cerrar sesión"
        >
          <LogOut size={17} style={{ flexShrink: 0 }} />
          <span className="sidebar-label">Cerrar sesión</span>
        </button>
      </div>
    </aside>
  );
}
