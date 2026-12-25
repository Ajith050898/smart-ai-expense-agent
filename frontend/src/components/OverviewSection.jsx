import { ArrowUpRight, Command, MoreHorizontal, Plus, ReceiptText, Sparkles, Wallet } from "lucide-react";
import { currency } from "../utils/formatters";

export default function OverviewSection({ summary, total, onAddExpense, onAskSmart }) {
  return <>
    <div className="welcome-row">
      <div><div className="eyebrow"><span className="eyebrow-line" /> YOUR FINANCIAL OVERVIEW</div><h2>A clearer view of <em>your money.</em></h2><p>Track every little thing. Make room for what matters.</p></div>
      <button className="primary-button add-expense-button" onClick={onAddExpense}><Plus size={17} /> Add expense</button>
    </div>
    <section className="overview-grid" aria-label="Financial overview">
      <article className="total-card glass-card">
        <div className="total-card-glow" />
        <div className="total-card-top"><span className="total-label"><span className="label-icon"><Wallet size={15} /></span> TOTAL SPENT</span><button className="card-menu" aria-label="Total spent options"><MoreHorizontal size={19} /></button></div>
        <div className="total-amount">{currency.format(total)}</div>
        <div className="total-subline"><span className="trend-chip"><ArrowUpRight size={14} /> Live total</span><span>across {summary.expenseCount || 0} recorded expenses</span></div>
        <div className="total-card-divider" />
        <div className="total-foot"><div className="mini-avatar-stack"><span>A</span><span><Sparkles size={12} /></span></div><span>Every rupee, accounted for</span><div className="wave-bars"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div></div>
        <div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbital-core"><Command size={29} strokeWidth={1.3} /></div>
      </article>
      <article className="stat-card glass-card">
        <div className="stat-top"><div className="stat-icon purple"><ReceiptText size={18} /></div><span className="stat-note">THIS WORKSPACE</span></div>
        <div className="stat-value">{summary.expenseCount || 0}</div><div className="stat-title">Recorded expenses</div>
        <div className="stat-bottom"><div className="stat-sparkline"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div><span>All time</span></div>
      </article>
      <article className="stat-card glass-card insight-card">
        <div className="stat-top"><div className="stat-icon blue"><Sparkles size={18} /></div><span className="stat-note">SMART INSIGHT</span></div>
        <div className="insight-copy">Small steps add up.<br /><span>Keep your spending visible.</span></div>
        <button className="insight-link" onClick={onAskSmart}>Ask Smart for a summary <ArrowUpRight size={14} /></button>
      </article>
    </section>
  </>;
}
