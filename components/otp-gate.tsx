"use client";

import { useEffect, useRef, useState } from "react";
import "./otp-gate.css";

const CODE = "123456";
const MAX_ATTEMPTS = 3;

export default function OtpGate({ onVerified }: { onVerified: () => void }) {
  const [code, setCode] = useState("");
  const [attempts, setAttempts] = useState(MAX_ATTEMPTS);
  const [status, setStatus] = useState<"idle" | "checking" | "error" | "success">("idle");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  function submit(value = code) {
    if (value.length !== 6 || status === "checking" || status === "success") return;
    setStatus("checking");
    window.setTimeout(() => {
      if (value === CODE) {
        setStatus("success");
        window.setTimeout(onVerified, 850);
      } else {
        const left = Math.max(0, attempts - 1);
        setAttempts(left);
        setStatus("error");
        if (left > 0) window.setTimeout(() => { setCode(""); setStatus("idle"); inputRef.current?.focus(); }, 900);
      }
    }, 650);
  }

  function change(value: string) {
    const next = value.replace(/\D/g, "").slice(0, 6);
    setCode(next);
    if (status === "error") setStatus("idle");
    if (next.length === 6) submit(next);
  }

  return (
    <main className="rr-otp-screen">
      <section className={`rr-otp-card rr-otp-${status}`}>
        <div className="rr-otp-brand"><span className="rr-otp-mark">▶</span><span>ReelRoom<span className="rr-otp-dot">.</span></span></div>
        <div className="rr-otp-kicker"><span className="rr-otp-pulse" /> PRIVATE ACCESS</div>
        <h1>Enter your<br/><em>access code.</em></h1>
        <p className="rr-otp-copy">A six-digit code is required to enter your cinema.</p>
        <div className="rr-otp-entry" onClick={() => inputRef.current?.focus()}>
          <div className="rr-otp-half">
            {Array.from({length:3},(_,i)=><span className={`rr-otp-digit ${code[i] ? "filled" : ""}`} key={i}>{code[i] || ""}</span>)}
          </div>
          <span className="rr-otp-seam">·</span>
          <div className="rr-otp-half">
            {Array.from({length:3},(_,i)=><span className={`rr-otp-digit ${code[i+3] ? "filled" : ""}`} key={i}>{code[i+3] || ""}</span>)}
          </div>
          <input ref={inputRef} aria-label="Six-digit access code" autoComplete="one-time-code" inputMode="numeric" maxLength={6} value={code} onChange={e=>change(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")submit();}} />
        </div>
        <div className="rr-otp-status" aria-live="polite">
          {status === "checking" && "Checking your code…"}
          {status === "success" && "Access verified"}
          {status === "error" && (attempts ? `That code doesn't match · ${attempts} attempts left` : "No attempts left. Refresh to try again.")}
          {status === "idle" && "Enter the six digits to continue"}
        </div>
        <button className="rr-otp-submit" onClick={()=>submit()} disabled={code.length!==6 || status==="checking" || status==="success" || attempts===0}>
          {status==="checking" ? "VERIFYING" : status==="success" ? "VERIFIED ✓" : "CONTINUE"}
          <span>↗</span>
        </button>
        <div className="rr-otp-foot"><span>REELROOM · YOUR CINEMA, EVERYWHERE</span><span>SECURE ENTRY</span></div>
      </section>
    </main>
  );
}
