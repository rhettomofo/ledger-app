"use client";

import { useState } from "react";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
} from "recharts";
import { AlertTriangle, ChevronRight } from "lucide-react";
import { fmtMoney, monthKey } from "@/lib/constants";

export default function OverviewTab({ transactions, budgets, categoryColors, netWorth, totalBalance, onNavigate, onSelectMonth }) {
  const [hoveredCategory, setHoveredCategory] = useState(null);

  const nonTransfer = transactions.filter((t) => !t.is_transfer);

  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const currentTx = nonTransfer.filter((t) => monthKey(t.date) === currentMonthKey);

  const spentThisMonth = currentTx.filter((t) => Number(t.amount) < 0).reduce((s, t) => s + Math.abs(Number(t.amount)), 0);
  const incomeThisMonth = currentTx.filter((t) => Number(t.amount) > 0).reduce((s, t) => s + Number(t.amount), 0);

  const spendByCategory = {};
  currentTx.forEach((t) => {
    if (Number(t.amount) >= 0) return;
    spendByCategory[t.category] = (spendByCategory[t.category] || 0) + Math.abs(Number(t.amount));
  });

  const overBudget = budgets.filter((b) => (spendByCategory[b.category] || 0) > Number(b.monthly_limit));

  // Last 6 months of real activity, for the trend chart.
  const monthKeys = Array.from(new Set(nonTransfer.map((t) => monthKey(t.date)))).sort().slice(-6);
  const trendData = monthKeys.map((mk) => {
    const txs = nonTransfer.filter((t) => monthKey(t.date) === mk);
    const spend = txs.filter((t) => Number(t.amount) < 0).reduce((s, t) => s + Math.abs(Number(t.amount)), 0);
    const income = txs.filter((t) => Number(t.amount) > 0).reduce((s, t) => s + Number(t.amount), 0);
    const label = new Date(mk + "-01T00:00:00").toLocaleDateString("en-US", { month: "short" });
    return { key: mk, month: label, Spending: Math.round(spend), Income: Math.round(income) };
  });

  const pieData = Object.entries(spendByCategory).filter(([, v]) => v > 0).map(([name, value]) => ({ name, value }));
  const totalPie = pieData.reduce((s, d) => s + d.value, 0);
  const sortedPie = [...pieData].sort((a, b) => b.value - a.value);

  return (
    <div>
      <h1 className="font-display" style={{ fontSize: 24, marginBottom: 4 }}>Overview</h1>
      <p style={{ color: "var(--ink-muted)", fontSize: 14, marginTop: 0, marginBottom: 24 }}>This month</p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginBottom: 16 }}>
        <StatCard label="Net worth" value={fmtMoney(netWorth)} tone="gold" onClick={() => onNavigate("assets")} />
        <StatCard label="Total balance" value={fmtMoney(totalBalance)} />
        <StatCard label="Spent this month" value={fmtMoney(spentThisMonth)} tone="stamp" />
        <StatCard label="Income this month" value={fmtMoney(incomeThisMonth)} tone="gold" />
      </div>

      {overBudget.length > 0 && (
        <button
          onClick={() => onNavigate("budgets")}
          className="card"
          style={{ background: "var(--stamp-bg)", color: "var(--stamp)", marginBottom: 20, border: "none", width: "100%", textAlign: "left", display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}
        >
          <AlertTriangle size={16} />
          <span>Over budget in: {overBudget.map((b) => b.category).join(", ")}</span>
          <ChevronRight size={16} style={{ marginLeft: "auto" }} />
        </button>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 12 }}>
        <div className="card" style={{ gridColumn: "span 3" }}>
          <h3 className="font-display" style={{ fontSize: 16, marginTop: 0, marginBottom: 2 }}>Income vs. spending</h3>
          <p style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 0, marginBottom: 12 }}>
            Last 6 months — click a month name for all its transactions, or click a bar to filter by income or spending
          </p>
          {trendData.length === 0 ? (
            <EmptyState text="No transactions yet." />
          ) : (
            <div style={{ height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                  <XAxis
                    dataKey="month"
                    axisLine={{ stroke: "var(--line)" }}
                    tickLine={false}
                    interval={0}
                    tick={<MonthTick data={trendData} onClick={(mk) => onSelectMonth(mk)} />}
                  />
                  <YAxis tick={{ fontSize: 11, fill: "var(--ink-muted)" }} axisLine={false} tickLine={false} width={48} tickFormatter={(v) => `$${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`} />
                  <Tooltip formatter={(v) => fmtMoney(v)} contentStyle={{ fontFamily: "IBM Plex Mono", fontSize: 12, border: "1px solid var(--line)", borderRadius: 6 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="Income"
                    fill="var(--gold)"
                    radius={[3, 3, 0, 0]}
                    style={{ cursor: "pointer" }}
                    onClick={(data, index, event) => { event?.stopPropagation?.(); onSelectMonth((data.payload || data).key, { type: "income" }); }}
                  />
                  <Bar
                    dataKey="Spending"
                    fill="var(--forest)"
                    radius={[3, 3, 0, 0]}
                    style={{ cursor: "pointer" }}
                    onClick={(data, index, event) => { event?.stopPropagation?.(); onSelectMonth((data.payload || data).key, { type: "expense" }); }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card" style={{ gridColumn: "span 2" }}>
          <h3 className="font-display" style={{ fontSize: 16, marginTop: 0, marginBottom: 2 }}>Where it went</h3>
          <p style={{ fontSize: 12, color: "var(--ink-muted)", marginTop: 0, marginBottom: 12 }}>This month, by category</p>
          {pieData.length === 0 ? (
            <EmptyState text="No spending recorded yet this month." />
          ) : (
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
              <div style={{ width: 150, height: 150, flexShrink: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={42}
                      outerRadius={68}
                      paddingAngle={2}
                      onMouseEnter={(d) => setHoveredCategory(d.name)}
                      onMouseLeave={() => setHoveredCategory(null)}
                    >
                      {pieData.map((d) => (
                        <Cell
                          key={d.name}
                          fill={categoryColors[d.name] || "#93A398"}
                          stroke="var(--paper-raised)"
                          strokeWidth={2}
                          style={{ opacity: hoveredCategory && hoveredCategory !== d.name ? 0.35 : 1, cursor: "pointer", transition: "opacity 120ms ease" }}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v, n) => [fmtMoney(v), n]} contentStyle={{ fontFamily: "IBM Plex Mono", fontSize: 12, border: "1px solid var(--line)", borderRadius: 6 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ flex: 1, minWidth: 160, display: "flex", flexDirection: "column", gap: 2 }}>
                {sortedPie.map((d) => {
                  const active = hoveredCategory === d.name;
                  return (
                    <div
                      key={d.name}
                      onMouseEnter={() => setHoveredCategory(d.name)}
                      onMouseLeave={() => setHoveredCategory(null)}
                      style={{
                        display: "flex", alignItems: "center", gap: 8, fontSize: 13,
                        padding: "3px 6px", margin: "-3px -6px", borderRadius: 5, cursor: "pointer",
                        background: active ? "var(--bar)" : "transparent",
                        opacity: hoveredCategory && !active ? 0.55 : 1,
                        transition: "background 120ms ease, opacity 120ms ease",
                      }}
                    >
                      <span style={{ width: 9, height: 9, borderRadius: 9, background: categoryColors[d.name] || "#93A398", flexShrink: 0 }} />
                      <span style={{ flex: 1, fontWeight: active ? 600 : 400 }}>{d.name}</span>
                      <span className="font-mono" style={{ fontSize: 12, color: "var(--ink-muted)" }}>
                        {fmtMoney(d.value)} · {totalPie > 0 ? Math.round((d.value / totalPie) * 100) : 0}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, tone, onClick }) {
  const color = tone === "stamp" ? "var(--stamp)" : tone === "gold" ? "var(--gold)" : "var(--ink)";
  const Tag = onClick ? "button" : "div";
  return (
    <Tag className="card" onClick={onClick} style={{ textAlign: "left", width: "100%", cursor: onClick ? "pointer" : "default" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <span style={{ fontSize: 11, fontWeight: 500, textTransform: "uppercase", color: "var(--ink-muted)" }}>{label}</span>
        {onClick && <ChevronRight size={14} style={{ color: "var(--ink-faint)" }} />}
      </div>
      <div className="font-mono" style={{ fontSize: 22, fontWeight: 500, color }}>{value}</div>
    </Tag>
  );
}

function EmptyState({ text }) {
  return (
    <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--ink-faint)", fontSize: 13 }}>
      {text}
    </div>
  );
}

function MonthTick({ x, y, payload, data, onClick }) {
  const row = data.find((d) => d.month === payload.value);
  return (
    <text
      x={x}
      y={y + 12}
      textAnchor="middle"
      fontSize={12}
      fill="var(--forest)"
      style={{ cursor: "pointer", textDecoration: "underline", textDecorationStyle: "dotted" }}
      onClick={() => row && onClick(row.key)}
    >
      {payload.value}
    </text>
  );
}
