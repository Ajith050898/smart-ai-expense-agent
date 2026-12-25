import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Sparkles,
  X
} from "lucide-react";
import { navItems } from "../data/dashboardConfig";

export default function Sidebar({
  collapsed,
  onToggleCollapsed,
  mobileOpen,
  onCloseMobile,
  activeNav,
  onNavigate,
  onToggleProfile
}) {
  return (
    <>
      {mobileOpen && <button className="drawer-scrim" aria-label="Close navigation" onClick={onCloseMobile} />}
      <aside className={`sidebar ${mobileOpen ? "drawer-open" : ""}`} aria-label="Main navigation">
        <div className="brand-lockup">
          <div className="brand-mark"><Sparkles size={19} strokeWidth={2.2} /></div>
          <div className="brand-copy"><strong>Smart<span>flow</span></strong><small>PERSONAL FINANCE</small></div>
          <button className="icon-button collapse-button" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand menu" : "Collapse menu"} onClick={onToggleCollapsed}>{collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}</button>
          <button className="icon-button close-drawer" aria-label="Close menu" onClick={onCloseMobile}><X size={19} /></button>
        </div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="side-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return <button key={item.label} className={`nav-item ${activeNav === item.label ? "active" : ""}`} onClick={() => onNavigate(item)} title={collapsed ? item.label : undefined}>
              <Icon size={18} strokeWidth={1.8} /><span>{item.label}</span>{item.label === "Chat Agent" && <i className="nav-live-dot" />}
            </button>;
          })}
        </nav>
        <div className="sidebar-spacer" />
        <div className="upgrade-card">
          <div className="upgrade-icon"><Sparkles size={16} /></div>
          <strong>Make money clearer</strong>
          <p>Your AI copilot is ready to help you stay on track.</p>
          <button onClick={() => onNavigate(navItems[0])}>Explore Smart <ArrowUpRight size={14} /></button>
        </div>
        <button className="sidebar-profile" onClick={onToggleProfile}>
          <div className="profile-avatar">A</div><div className="profile-copy"><strong>Ajithkumar</strong><small>Personal account</small></div><MoreHorizontal size={18} className="profile-more" />
        </button>
      </aside>
    </>
  );
}
