import { Activity, MoreHorizontal } from "lucide-react";
import { categoryMeta } from "../data/dashboardConfig";
import { currency } from "../utils/formatters";

export default function CategoryBreakdownCard({ categoryRows, total, donutGradient }) {
  const topCategory = categoryRows.reduce((top, row) => row.amount > top.amount ? row : top, { category: "None", amount: 0 });

  return <section className="category-card glass-card" id="categories">
    <div className="section-header"><div className="section-title"><div className="section-icon chart-icon"><Activity size={17} /></div><div><h3>Category breakdown</h3><p>Where your money is going</p></div></div><button className="card-menu" aria-label="Category options"><MoreHorizontal size={19} /></button></div>
    <div className="category-visual"><div className="donut-chart" style={{ background: donutGradient }}><div className="donut-hole"><span>TOTAL</span><strong>{currency.format(total)}</strong></div></div><div className="donut-legend"><span><i className="legend-dot food" />Top category</span><strong>{topCategory.category}</strong><small>{total ? `${Math.round(topCategory.amount / total * 100)}% of spending` : "No spending yet"}</small></div></div>
    <div className="category-list">{categoryRows.map(({ category, amount }) => { const Icon = categoryMeta[category].icon; const percent = total ? (amount / total) * 100 : 0; return <div className="category-row" key={category}><div className={`category-icon ${categoryMeta[category].color}`}><Icon size={14} /></div><div className="category-details"><div className="category-label-line"><span>{category}</span><strong>{currency.format(amount)}</strong></div><div className="progress-track"><div className={`progress-fill ${categoryMeta[category].color}`} style={{ width: `${percent}%` }} /></div></div><span className="category-percent">{Math.round(percent)}%</span></div>; })}</div>
  </section>;
}
