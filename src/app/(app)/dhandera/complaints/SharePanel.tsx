"use client";
import { useEffect, useRef, useState } from "react";
import { sendComplaintLink } from "../actions";

/** QR to print or forward, and a link the office can text to a consumer so they file it themselves. */
export default function SharePanel() {
  const dlg = useRef<HTMLDialogElement>(null);
  const [phone, setPhone] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  // Set after mount: the server has no window, and a value read during render would not match on hydration.
  const [link, setLink] = useState("/complaint");
  useEffect(() => { setLink(`${window.location.origin}/complaint`); }, []);

  const send = async () => {
    setBusy(true); setMsg("");
    const r = await sendComplaintLink(phone);
    setMsg(r.message); if (r.ok) setPhone("");
    setBusy(false);
  };

  return (
    <>
      <button className="btn" onClick={() => dlg.current?.showModal()}>QR / share link</button>
      <dialog ref={dlg} className="mdl" style={{ maxWidth: 560, borderRadius: 10 }}>
        <div className="mh"><h3>Let consumers file their own complaint</h3><button className="ib" onClick={() => dlg.current?.close()}>✕</button></div>
        <div className="mb">
          <div style={{ display: "flex", gap: 18, flexWrap: "wrap", alignItems: "flex-start" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/api/complaint-qr" alt="QR code for the complaint form" width={160} height={160} style={{ border: "1px solid var(--line)", borderRadius: 10 }} />
            <div style={{ flex: 1, minWidth: 220 }}>
              <p className="small" style={{ marginTop: 0 }}>Print this QR for the office wall, or send the image on WhatsApp. The consumer scans it, types their meter number, and the rest of the form fills itself.</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <a className="btn sm" href="/api/complaint-qr?dl=1" download>Download QR</a>
                <button className="btn sm" onClick={() => { navigator.clipboard?.writeText(link); setMsg("Link copied."); }}>Copy link</button>
              </div>
              <p className="small mono" style={{ marginTop: 8, wordBreak: "break-all" }}>{link}</p>
            </div>
          </div>
          <div style={{ borderTop: "1px solid var(--line)", marginTop: 14, paddingTop: 12 }}>
            <label className="small"><b>Text the link to a consumer</b></label>
            <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
              <input className="input" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="10-digit mobile number" inputMode="numeric" style={{ flex: 1 }} />
              <button className="btn p" disabled={busy || phone.length !== 10} onClick={send}>{busy ? "Sending…" : "Send SMS"}</button>
            </div>
            {msg && <p className="small" style={{ marginTop: 6 }}>{msg}</p>}
          </div>
        </div>
        <div className="mf"><button className="btn" onClick={() => dlg.current?.close()}>Close</button></div>
      </dialog>
    </>
  );
}
