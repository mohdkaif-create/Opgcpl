"use client";
import { useEffect, useState } from "react";
import { addRfpInvitesAction, cancelRfpInviteAction, markRfpSentAction } from "../../../actions";

export type InviteRow = {
  id: string; name: string; mobile: string; token: string; status: string;
  revisions: number; latestTotal: number | null; submittedAt: string | null;
};

const f2 = (n: number) => n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function RfpPanel(p: {
  documentId: string; rfpNo: string; company: string;
  parties: { id: string; name: string; phone: string | null }[];
  invites: InviteRow[];
}) {
  const [rows, setRows] = useState([{ partyId: "", name: "", mobile: "" }]);

  // Built in the browser so the link always carries the host the user is actually on —
  // a LAN address while testing, the real domain in production.
  // Read after mount: the server render has no window, and React does not patch a mismatched href
  // on hydration, so a value computed during render would stay empty until the next client render.
  const [origin, setOrigin] = useState("");
  useEffect(() => { setOrigin(window.location.origin); }, []);
  const linkFor = (token: string) => (origin ? `${origin}/rfp/${token}` : "");
  const waFor = (inv: InviteRow) => {
    const d = inv.mobile.replace(/[^0-9]/g, "");
    const num = d.length === 10 ? `91${d}` : d.replace(/^0+/, "");
    const text = [
      `Dear ${inv.name},`, "",
      `Rate demand ${p.rfpNo} from ${p.company.replace(/\.$/, "")}.`,
      "Open the link below, enter your rate against each item and submit.", "",
      linkFor(inv.token), "",
      "This link is meant for you alone — please do not forward it.",
    ].join("\n");
    return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
  };

  const pick = (i: number, partyId: string) => {
    const party = p.parties.find((x) => x.id === partyId);
    const next = [...rows];
    next[i] = { partyId, name: party?.name ?? next[i].name, mobile: party?.phone ?? next[i].mobile };
    setRows(next);
  };
  const set = (i: number, k: "name" | "mobile", v: string) => {
    const next = [...rows]; next[i] = { ...next[i], [k]: v }; setRows(next);
  };

  return (
    <div className="card" style={{ marginTop: 14 }}>
      <div className="ch"><h3>Parties invited to quote</h3></div>

      {p.invites.length > 0 && (
        <div className="tw">
          <table className="t">
            <thead><tr><th>Party</th><th>Mobile</th><th>Status</th><th className="num">Revisions</th><th className="num">Latest total</th><th>Link</th><th></th></tr></thead>
            <tbody>
              {p.invites.map((inv) => (
                <tr key={inv.id}>
                  <td><b>{inv.name}</b></td>
                  <td className="small">{inv.mobile}</td>
                  <td><span className={`pill ${inv.status === "SUBMITTED" ? "ok" : inv.status === "CANCELLED" ? "er" : ""}`}>{inv.status}</span></td>
                  <td className="num">{inv.revisions || "—"}</td>
                  <td className="num">{inv.latestTotal == null ? "—" : <b>₹{f2(inv.latestTotal)}</b>}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    {inv.status === "CANCELLED" ? <span className="muted small">withdrawn</span> : (
                      <>
                        <a className="btn sm p" href={waFor(inv)} target="_blank" rel="noreferrer">WhatsApp</a>{" "}
                        <button type="button" className="btn sm" onClick={() => navigator.clipboard?.writeText(linkFor(inv.token))}>Copy link</button>
                      </>
                    )}
                  </td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    {inv.status === "DRAFT" && (
                      <form action={markRfpSentAction} style={{ display: "inline" }}>
                        <input type="hidden" name="inviteId" value={inv.id} />
                        <button className="btn sm">Mark sent</button>
                      </form>
                    )}{" "}
                    {inv.status !== "CANCELLED" && (
                      <form action={cancelRfpInviteAction} style={{ display: "inline" }}>
                        <input type="hidden" name="inviteId" value={inv.id} />
                        <button className="btn sm d">Withdraw</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <form action={addRfpInvitesAction} className="cb">
        <input type="hidden" name="documentId" value={p.documentId} />
        {rows.map((r, i) => (
          <div className="form c3" key={i} style={{ marginBottom: 8 }}>
            <div className="f">
              <label>Party (from master)</label>
              <select className="select" name="partyId" value={r.partyId} onChange={(e) => pick(i, e.target.value)}>
                <option value="">— type by hand —</option>
                {p.parties.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </div>
            <div className="f"><label>Name <span className="req">*</span></label><input className="input" name="name" value={r.name} onChange={(e) => set(i, "name", e.target.value)} /></div>
            <div className="f"><label>WhatsApp number <span className="req">*</span></label><input className="input" name="mobile" inputMode="tel" placeholder="10 digit" value={r.mobile} onChange={(e) => set(i, "mobile", e.target.value)} /></div>
          </div>
        ))}
        <button type="button" className="btn sm" onClick={() => setRows([...rows, { partyId: "", name: "", mobile: "" }])}>+ One more party</button>{" "}
        <button className="btn p sm">Invite</button>
        <div className="small muted" style={{ marginTop: 6 }}>
          Once invited, each party gets its own WhatsApp button. A link works only for the party it was made for.
        </div>
      </form>
    </div>
  );
}
