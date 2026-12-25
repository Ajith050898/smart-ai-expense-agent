import { AlertCircle, ReceiptText, X } from "lucide-react";
import { categoryMeta } from "../data/dashboardConfig";
import { currency } from "../utils/formatters";

export default function AllExpensesDialog({ expenses, error, total, onClose }) {
  return <div className="help-overlay expenses-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="all-expenses-dialog" role="dialog" aria-modal="true" aria-labelledby="all-expenses-title">
      <div className="help-dialog-header"><div className="help-heading-icon"><ReceiptText size={20} /></div><div><span className="help-eyebrow">EXPENSE HISTORY · {expenses.length} ITEMS</span><h2 id="all-expenses-title">All expenses</h2><p>{currency.format(total)} total saved in this workspace</p></div><button className="help-close icon-button" onClick={onClose} aria-label="Close all expenses"><X size={19} /></button></div>
      <div className="all-expenses-body">{error && <div className="error-banner"><AlertCircle size={15} /> {error}</div>}{expenses.length === 0 ? <div className="all-expenses-empty"><div className="empty-illustration"><ReceiptText size={27} /></div><strong>No expenses saved yet</strong><p>When you add expenses with Smart, they’ll appear here with their full details.</p></div> : expenses.map((expense) => { const meta = categoryMeta[expense.category] || categoryMeta.Other; const Icon = meta.icon; return <article className="all-expense-row" key={expense.id}><div className={`expense-icon ${meta.color}`}><Icon size={16} /></div><div className="all-expense-main"><strong>{expense.description}</strong><div><span className={`category-tag ${meta.color}`}>{expense.category}</span><time>{new Date(expense.date).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</time></div><small>ID: {expense.id}</small></div><strong className="all-expense-amount">{currency.format(expense.amount)}</strong></article>; })}</div>
      <div className="all-expenses-footer"><span><span className="online-dot" /> Showing saved expense data</span><button className="primary-button" onClick={onClose}>Done</button></div>
    </section>
  </div>;
}
