import { useState } from "react";
import { C, FONT, TXNS } from "../../constants";
import TxnRow from "../TxnRow";

export default function TxnScreen({ filter, setFilter }) {
  const [search, setSearch] = useState("");

  const filters = [
    { key:"all",    label:"All"     },
    { key:"credit", label:"Credits" },
    { key:"debit",  label:"Debits"  },
  ];

  const visible = TXNS
    .filter(t => filter === "all" || t.type === filter)
    .filter(t =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.sub.toLowerCase().includes(search.toLowerCase())
    );

  const totalCredit = TXNS.filter(t => t.type === "credit")
                          .reduce((s, t) => s + t.amount, 0);
  const totalDebit  = TXNS.filter(t => t.type === "debit")
                          .reduce((s, t) => s + t.amount, 0);

  return (
    <div style={{ padding:"52px 24px 20px", minHeight:"100vh", paddingBottom:"80px" }}>
      <h2 style={{ color:C.white, fontSize:"22px", fontWeight:"700",
                   margin:"0 0 18px", fontFamily:FONT }}>Transactions 📋</h2>

      {/* Summary row */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr",
                    gap:"10px", marginBottom:"18px" }}>
        <div style={{ background:C.surface, borderRadius:"14px", padding:"14px 16px",
                      border:"1px solid rgba(16,185,129,0.25)" }}>
          <p style={{ color:C.muted, fontSize:"11px", margin:"0 0 4px", fontFamily:FONT }}>
            Total Credits
          </p>
          <p style={{ color:C.green, fontSize:"18px", fontWeight:"700",
                      margin:0, fontFamily:FONT }}>
            +₹{totalCredit.toLocaleString("en-IN")}
          </p>
        </div>
        <div style={{ background:C.surface, borderRadius:"14px", padding:"14px 16px",
                      border:"1px solid rgba(239,68,68,0.25)" }}>
          <p style={{ color:C.muted, fontSize:"11px", margin:"0 0 4px", fontFamily:FONT }}>
            Total Debits
          </p>
          <p style={{ color:C.red, fontSize:"18px", fontWeight:"700",
                      margin:0, fontFamily:FONT }}>
            -₹{totalDebit.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {/* Search */}
      <div style={{ display:"flex", alignItems:"center", background:C.surface,
                    border:`1px solid ${C.border}`, borderRadius:"12px",
                    padding:"0 14px", marginBottom:"14px" }}>
        <span style={{ color:C.muted, fontSize:"16px", marginRight:"8px" }}>🔍</span>
        <input type="text" value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search transactions…"
          style={{ flex:1, background:"transparent", border:"none", outline:"none",
                   padding:"12px 0", color:C.white, fontSize:"14px", fontFamily:FONT }} />
      </div>

      {/* Filter chips */}
      <div style={{ display:"flex", gap:"8px", marginBottom:"16px" }}>
        {filters.map(f => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            style={{ padding:"8px 18px", borderRadius:"20px", border:"none",
                     cursor:"pointer",
                     background: filter === f.key ? C.purple : C.surface,
                     color:      filter === f.key ? C.white  : C.muted,
                     fontSize:"13px", fontWeight:"700", fontFamily:FONT,
                     transition:"all 0.15s",
                     boxShadow: filter === f.key ? `0 4px 12px ${C.purple}50` : "none" }}>
            {f.label}
          </button>
        ))}
      </div>

      {/* List */}
      {visible.length === 0
        ? <div style={{ textAlign:"center", padding:"40px 0" }}>
            <p style={{ fontSize:"32px", margin:"0 0 8px" }}>🔍</p>
            <p style={{ color:C.muted, fontFamily:FONT, fontSize:"14px" }}>
              No transactions found
            </p>
          </div>
        : visible.map(t => <TxnRow key={t.id} t={t} />)
      }
    </div>
  );
}