"use client";
import { useMemo, useState, useTransition } from "react";
import { invoiceTotals } from "@/lib/calc";
import { saveDocument } from "../actions";

type Party = { id: string; name: string; state: string | null; gstin: string | null; creditDays: number; balance: number };
type Item = { id: string; name: string; unit: string; hsn: string | null; gst: number; sale: number; purchase: number; stock: number; stockBy: Record<string, number>; kind: string };
type Line = { itemId: string; qty: number; rate: number; discountPct: number; taxRate: number };
export type EditorProps = {
  type: string; title: string; sale: boolean; pays: boolean; stockOut: boolean; parties: Party[]; items: Item[]; godowns: { id: string; name: string }[]; schemes: { id: string; name: string }[];
  banks: { id: string; name: string; type: string }[]; bizState: string; terms: string; init?: { partyId?: string; lines?: Line[]; schemeId?: string | null; godownId?: string | null; notes?: string | null; reference?: string | null; convertedFromId?: string; charges?: number; discount?: number };
};
const f2 = (n: number) => n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const plus = (d: string, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };

export default function DocEditor(p: EditorProps) {
  const [partyId, setPartyId] = useState(p.init?.partyId ?? ""); const party = p.parties.find((x) => x.id === partyId);
  const [date, setDate] = useState(today()); const [dueDate, setDueDate] = useState(plus(today(), party?.creditDays ?? 30));
  const [number, setNumber] = useState(""); const [schemeId, setSchemeId] = useState(p.init?.schemeId ?? ""); const [godownId, setGodownId] = useState(p.init?.godownId ?? p.godowns[0]?.id ?? "");
  const blank = (): Line => ({ itemId: "", qty: 1, rate: 0, discountPct: 0, taxRate: 18 });
  const [lines, setLines] = useState<Line[]>(p.init?.lines?.length ? p.init.lines : [blank()]);
  const [charges, setCharges] = useState(p.init?.charges ?? 0); const [chargesLabel, setChargesLabel] = useState("Transport"); const [discount, setDiscount] = useState(p.init?.discount ?? 0);
  const [tds, setTds] = useState(false); const [tcs, setTcs] = useState(false); const [roundOff, setRoundOff] = useState(true);
  const [notes, setNotes] = useState(p.init?.notes ?? ""); const [terms, setTerms] = useState(p.terms); const [reference, setReference] = useState(p.init?.reference ?? "");
  const [eway, setEway] = useState(""); const [vehicle, setVehicle] = useState("");
  const [paidOn, setPaidOn] = useState(false); const [paidAmt, setPaidAmt] = useState(0); const [mode, setMode] = useState("Cash"); const [bankId, setBankId] = useState(p.banks.find((b) => b.type === "CASH")?.id ?? p.banks[0]?.id ?? "");
  const [err, setErr] = useState(""); const [pending, start] = useTransition();
  const inter = !!party?.state && party.state !== p.bizState;
  const t = useMemo(() => invoiceTotals({ lines: lines.filter((l) => l.itemId), interState: inter, charges, discount, tdsPct: tds ? 2 : 0, tcsPct: tcs ? 0.1 : 0, roundOff }), [lines, inter, charges, discount, tds, tcs, roundOff]);
  const setLine = (i: number, patch: Partial<Line>) => setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const pickItem = (i: number, id: string) => { const it = p.items.find((x) => x.id === id); setLine(i, it ? { itemId: id, rate: p.sale ? it.sale : it.purchase, taxRate: it.gst } : { itemId: "" }); if (i === lines.length - 1 && id) setLines((ls) => [...ls, blank()]); };
  const valid = lines.filter((l) => l.itemId);
  const lineIdx = (l: Line) => valid.indexOf(l);
  const submit = () => {
    setErr("");
    if (!partyId) return setErr("Select a party");
    if (!valid.length) return setErr("Add at least one item");
    if (p.stockOut) { for (const l of valid) { const it = p.items.find((x) => x.id === l.itemId)!; const g = it.stockBy[godownId] ?? 0; if (it.kind === "PRODUCT" && l.qty > g) return setErr(`Only ${g} ${it.unit} of ${it.name} in the selected godown`); } }
    const amt = paidOn ? paidAmt || t.total - t.tds : 0;
    start(async () => { const r = await saveDocument({ type: p.type, partyId, date, dueDate: p.pays ? dueDate : undefined, number: number || undefined, schemeId: schemeId || null, godownId, reference, ewayBillNo: eway, vehicleNo: vehicle, notes, terms, charges, chargesLabel, discount, tds, tcs, roundOff, lines: valid, paid: amt > 0 ? { amount: amt, mode, bankAccountId: bankId } : null, convertedFromId: p.init?.convertedFromId }); if (r?.error) setErr(r.error); });
  };
  return (
    <div className="card">
      <div className="cb">
        {err && <div className="note er">{err}</div>}
        <div className="grid g2" style={{ gap: 16 }}>
          <div className="form">
            <div className="f"><label>{p.sale ? "Bill to (customer)" : "Bill from (supplier)"} <span className="req">*</span></label>
              <select className="select" value={partyId} onChange={(e) => { setPartyId(e.target.value); const pp = p.parties.find((x) => x.id === e.target.value); if (pp) setDueDate(plus(date, pp.creditDays)); }}><option value="">Select party…</option>{p.parties.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
              {party && <div className="small muted" style={{ marginTop: 4 }}>{party.state ?? "State not set"} {party.gstin ? `· ${party.gstin}` : "· unregistered"} · balance {party.balance >= 0 ? `₹${f2(party.balance)} to collect` : `₹${f2(-party.balance)} to pay`} · {inter ? "IGST (inter-state)" : "CGST + SGST"}</div>}
              <a className="small" href="/r/parties/new" target="_blank">+ New party</a></div>
            <div className="form c2"><div className="f"><label>Scheme / project</label><select className="select" value={schemeId ?? ""} onChange={(e) => setSchemeId(e.target.value)}><option value="">— none —</option>{p.schemes.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
              <div className="f"><label>Godown</label><select className="select" value={godownId} onChange={(e) => setGodownId(e.target.value)}>{p.godowns.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></div></div>
          </div>
          <div className="form c2">
            <div className="f"><label>{p.title} no.</label><input className="input" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="auto" /></div>
            <div className="f"><label>Date</label><input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
            {p.pays && <div className="f"><label>Due date</label><input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></div>}
            <div className="f"><label>Reference / PO no.</label><input className="input" value={reference ?? ""} onChange={(e) => setReference(e.target.value)} /></div>
            {p.sale && <><div className="f"><label>E-way bill no.</label><input className="input" value={eway} onChange={(e) => setEway(e.target.value)} placeholder="if generated on portal" /></div><div className="f"><label>Vehicle no.</label><input className="input" value={vehicle} onChange={(e) => setVehicle(e.target.value)} /></div></>}
          </div>
        </div>
      </div>
      <div className="tw"><table className="t inv"><thead><tr><th>#</th><th style={{ minWidth: 220 }}>Item</th><th>HSN</th><th className="num">Qty</th><th>Unit</th><th className="num">Rate (₹)</th><th className="num">Disc %</th><th className="num">Tax %</th><th className="num">Tax</th><th className="num">Amount</th><th></th></tr></thead><tbody>
        {lines.map((l, i) => { const it = p.items.find((x) => x.id === l.itemId); const k = lineIdx(l); const c = k >= 0 ? t.lines[k] : null; return (
          <tr key={i}><td>{i + 1}</td>
            <td><select className="select" style={{ width: "100%" }} value={l.itemId} onChange={(e) => pickItem(i, e.target.value)}><option value="">Select item…</option>{p.items.map((x) => <option key={x.id} value={x.id}>{x.name}{x.kind === "PRODUCT" ? ` (${x.stockBy[godownId] ?? 0} ${x.unit} here)` : ""}</option>)}</select></td>
            <td className="small">{it?.hsn}</td>
            <td><input className="input num" style={{ width: 80 }} type="number" min={0} step="any" value={l.qty} onChange={(e) => setLine(i, { qty: Number(e.target.value) })} /></td><td className="small">{it?.unit}</td>
            <td><input className="input num" style={{ width: 100 }} type="number" min={0} step="any" value={l.rate} onChange={(e) => setLine(i, { rate: Number(e.target.value) })} /></td>
            <td><input className="input num" style={{ width: 64 }} type="number" min={0} max={100} value={l.discountPct} onChange={(e) => setLine(i, { discountPct: Number(e.target.value) })} /></td>
            <td><select className="select" value={l.taxRate} onChange={(e) => setLine(i, { taxRate: Number(e.target.value) })}>{[0, 0.25, 3, 5, 12, 18, 28].map((r) => <option key={r} value={r}>{r}%</option>)}</select></td>
            <td className="num">{c ? f2(c.tax) : ""}</td><td className="num"><b>{c ? f2(c.amount) : ""}</b></td>
            <td>{lines.length > 1 && <button type="button" className="btn sm d" onClick={() => setLines(lines.filter((_, j) => j !== i))}>✕</button>}</td></tr>); })}
      </tbody></table></div>
      <div className="cb"><button type="button" className="btn sm" onClick={() => setLines([...lines, blank()])}>+ Add item</button></div>
      <div className="cb grid g2" style={{ gap: 16, borderTop: "1px solid var(--line)" }}>
        <div className="form">
          <div className="f"><label>Notes</label><textarea value={notes ?? ""} onChange={(e) => setNotes(e.target.value)} /></div>
          <div className="f"><label>Terms &amp; conditions</label><textarea value={terms} onChange={(e) => setTerms(e.target.value)} /></div>
        </div>
        <div>
          <table className="t"><tbody>
            <tr><td>Taxable amount</td><td className="num">{f2(t.taxable)}</td></tr>
            <tr><td><input className="input" style={{ width: 120 }} value={chargesLabel} onChange={(e) => setChargesLabel(e.target.value)} /> charges</td><td className="num"><input className="input num" style={{ width: 110 }} type="number" min={0} value={charges} onChange={(e) => setCharges(Number(e.target.value))} /></td></tr>
            <tr><td>Discount on total</td><td className="num"><input className="input num" style={{ width: 110 }} type="number" min={0} value={discount} onChange={(e) => setDiscount(Number(e.target.value))} /></td></tr>
            {inter ? <tr><td>IGST</td><td className="num">{f2(t.igst)}</td></tr> : <><tr><td>CGST</td><td className="num">{f2(t.cgst)}</td></tr><tr><td>SGST</td><td className="num">{f2(t.sgst)}</td></tr></>}
            <tr><td><label><input type="checkbox" checked={tcs} onChange={(e) => setTcs(e.target.checked)} /> TCS @0.1%</label></td><td className="num">{f2(t.tcs)}</td></tr>
            <tr><td><label><input type="checkbox" checked={roundOff} onChange={(e) => setRoundOff(e.target.checked)} /> Round off</label></td><td className="num">{f2(t.roundOff)}</td></tr>
            <tr><td><b>Total amount</b></td><td className="num"><b style={{ fontSize: 16 }}>₹{f2(t.total)}</b></td></tr>
            <tr><td><label><input type="checkbox" checked={tds} onChange={(e) => setTds(e.target.checked)} /> TDS @2% {p.sale ? "deducted by customer" : "deducted by us"}</label></td><td className="num">{t.tds ? `− ${f2(t.tds)}` : "—"}</td></tr>
          </tbody></table>
          {p.pays && <div className="card cb" style={{ marginTop: 10 }}>
            <label><input type="checkbox" checked={paidOn} onChange={(e) => { setPaidOn(e.target.checked); setPaidAmt(t.total - t.tds); }} /> {p.sale ? "Amount received now" : "Amount paid now"}</label>
            {paidOn && <div className="form c3" style={{ marginTop: 8 }}><div className="f"><label>Amount</label><input className="input" type="number" min={0} value={paidAmt} onChange={(e) => setPaidAmt(Number(e.target.value))} /></div><div className="f"><label>Mode</label><select className="select" value={mode} onChange={(e) => setMode(e.target.value)}>{["Cash", "UPI", "Bank transfer", "Cheque", "Card"].map((m) => <option key={m}>{m}</option>)}</select></div><div className="f"><label>Account</label><select className="select" value={bankId} onChange={(e) => setBankId(e.target.value)}>{p.banks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div></div>}
            <div className="small muted" style={{ marginTop: 6 }}>Balance due: ₹{f2(Math.max(0, t.total - t.tds - (paidOn ? paidAmt : 0)))}</div>
          </div>}
        </div>
      </div>
      <div className="mf"><a className="btn" href="/accounts" onClick={(e) => { e.preventDefault(); history.back(); }}>Cancel</a><button className="btn p" disabled={pending} onClick={submit}>{pending ? "Saving…" : `Save ${p.title.toLowerCase()}`}</button></div>
    </div>
  );
}
