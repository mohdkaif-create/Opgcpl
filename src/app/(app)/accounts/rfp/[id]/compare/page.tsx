import Link from "next/link";
import { pagePerm, can } from "@/lib/auth";
import { comparison } from "@/server/rfp";
import { PageHead } from "@/components/ui";
import { fmtDateTime, toNum } from "@/lib/money";
import AcceptBar from "./AcceptBar";

const f2 = (n: number) => n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default async function Compare({ params }: { params: Promise<{ id: string }> }) {
  const u = await pagePerm("accounts");
  const { id } = await params;
  const c = await comparison(id);
  const quoted = c.cols.filter((x) => x.latest);

  return (
    <>
      <PageHead
        title={`Rate comparison — ${c.doc.number}`}
        sub="Every party's latest rate side by side · the lowest on each line in green"
        crumbs={[["Accounts"], ["RFPs / Rate Demands", "/accounts/docs/rfp"], [c.doc.number, `/accounts/docs/view/${c.doc.id}`]]}
      />

      {quoted.length === 0 ? (
        <div className="card"><div className="cb">No party has sent rates yet. They appear here once the WhatsApp links go out.</div></div>
      ) : (
        <>
          <div className="card">
            <div className="tw">
              <table className="t">
                <thead>
                  <tr>
                    <th style={{ minWidth: 220 }}>Item</th><th className="num">Qty</th><th>Unit</th>
                    {c.cols.map((x) => <th key={x.invite.id} className="num">{x.invite.name}{x.revisions > 1 ? <div className="small muted">rev {x.latest?.revision}</div> : null}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {c.rows.map((r) => (
                    <tr key={r.line.id}>
                      <td>{r.line.description}{r.line.hsn ? <div className="small muted">HSN {r.line.hsn}</div> : null}</td>
                      <td className="num">{f2(toNum(r.line.qty))}</td>
                      <td className="small">{r.line.unit}</td>
                      {r.cells.map((v, i) => (
                        <td key={i} className="num" style={v != null && v === r.best ? { color: "var(--green)", fontWeight: 700 } : undefined}>
                          {v == null ? "—" : f2(v)}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    <td colSpan={3}><b>Total</b></td>
                    {c.totals.map((t, i) => (
                      <td key={i} className="num" style={t != null && t === c.bestTotal ? { color: "var(--green)", fontWeight: 700 } : { fontWeight: 600 }}>
                        {t == null ? "—" : `₹${f2(t)}`}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="card" style={{ marginTop: 14 }}>
            <div className="ch"><h3>Negotiation trail</h3></div>
            <div className="cb">
              {c.cols.filter((x) => x.invite.responses.length).map((x) => (
                <div key={x.invite.id} style={{ marginBottom: 10 }}>
                  <b>{x.invite.name}</b>
                  <ul className="list">
                    {x.invite.responses.map((r) => (
                      <li key={r.id}>
                        Revision {r.revision} · ₹{f2(toNum(r.total))} · {fmtDateTime(r.submittedAt)}
                        {r.validDays ? ` · ${r.validDays} days valid` : ""}
                        {r.deliveryDays ? ` · delivery in ${r.deliveryDays} days` : ""}
                        {r.note ? <div className="small muted">{r.note}</div> : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div className="small muted">Every submission is its own revision — no rate is lost, so the whole negotiation stays readable.</div>
            </div>
          </div>

          {can(u, "accounts", "create") && (
            <AcceptBar
              documentId={c.doc.id}
              options={quoted.map((x) => ({ inviteId: x.invite.id, name: x.invite.name, total: toNum(x.latest!.total), best: toNum(x.latest!.total) === c.bestTotal }))}
            />
          )}
        </>
      )}

      <div style={{ marginTop: 12 }}><Link className="btn" href={`/accounts/docs/view/${c.doc.id}`}>← Back to the rate demand</Link></div>
    </>
  );
}
