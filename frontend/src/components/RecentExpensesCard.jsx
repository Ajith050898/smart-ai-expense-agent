import { AlertCircle, ArrowUpRight, Plus, ReceiptText } from "lucide-react";
import { currency } from "../utils/formatters";

export default function RecentExpensesCard({ error, expenses, total, isLoading, onRefresh, onAddExpense, onViewAll }) {
  return <section className="expenses-card glass-card" id="expenses">
    <div className="section-header"><div className="section-title"><div className="section-icon expense-heading-icon"><ReceiptText size={17} /></div><div><h3>Recent expenses</h3><p>Your latest activity</p></div></div><button className="view-all-button" onClick={onRefresh} disabled={isLoading}>{isLoading ? "Loading…" : "Refresh"} <ArrowUpRight size={13} /></button></div>
    {error ? <div className="error-banner"><AlertCircle size={15} /> {error}</div> : isLoading ? <div className="empty-state" role="status" aria-live="polite"><strong>Loading expenses…</strong><p>Your saved expenses will appear here shortly.</p></div> : expenses.length === 0 ? <div className="empty-state"><div className="empty-illustration"><div className="empty-glow" /><ReceiptText size={29} /></div><strong>Your story starts here</strong><p>Add your first expense and Smart will help you make sense of it.</p><button onClick={onAddExpense}><Plus size={15} /> Add your first expense</button></div> : <div className="recent-summary"><div className="recent-summary-art"><div className="empty-glow" /><ReceiptText size={25} /><span>{expenses.length}</span></div><strong>{expenses.length} saved expense{expenses.length === 1 ? "" : "s"}</strong><button className="all-expenses-link" onClick={onViewAll}>View all expenses <ArrowUpRight size={14} /></button><div className="recent-summary-total"><span>Total recorded</span><b>{currency.format(total)}</b></div></div>}
    {!isLoading && expenses.length === 0 && <button className="all-expenses-link" onClick={onViewAll}>View all expenses <ArrowUpRight size={13} /></button>}
  </section>;
}
