import { Bell, ChevronDown, CircleHelp, Menu, Settings } from "lucide-react";

export default function TopHeader({
  profileOpen,
  onToggleProfile,
  onCloseProfile,
  notificationsOpen,
  onToggleNotifications,
  onOpenHelp,
  onOpenMobileMenu
}) {
  return (
    <header className="top-header">
      <div className="header-title-wrap">
        <button className="mobile-menu icon-button" aria-label="Open navigation" onClick={onOpenMobileMenu}><Menu size={21} /></button>
        <div><div className="header-kicker">PERSONAL FINANCE COPILOT</div><h1>Smart AI Expense Agent</h1></div>
      </div>
      <div className="header-actions">
        <span className="header-date"><span className="online-dot" /> Your finances, in focus</span>
        <button className="help-button" onClick={onOpenHelp} aria-label="How to use Smart AI Expense Agent"><CircleHelp size={16} /><span>Help</span></button>
        <div className="popover-wrap">
          <button className={`header-icon-button ${notificationsOpen ? "selected" : ""}`} aria-label="Notifications" onClick={onToggleNotifications}><Bell size={18} /><i /></button>
          {notificationsOpen && <div className="header-popover"><strong>You’re all caught up</strong><p>New expense activity will show here.</p></div>}
        </div>
        <div className="popover-wrap profile-wrap">
          <button className="user-menu" onClick={onToggleProfile}><div className="profile-avatar">A</div><span>Ajithkumar</span><ChevronDown size={15} /></button>
          {profileOpen && <div className="header-popover profile-popover"><strong>Ajithkumar</strong><p>Personal account</p><button onClick={onCloseProfile}><Settings size={15} /> Account settings</button><button onClick={onCloseProfile}><CircleHelp size={15} /> Help & support</button></div>}
        </div>
      </div>
    </header>
  );
}
