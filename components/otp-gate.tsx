"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";

const CODE = "123456";
const MAX_ATTEMPTS = 3;

export default function OtpGate({ onVerified }: { onVerified: () => void }) {
  const [code, setCode] = useState("");
  const [attempts, setAttempts] = useState(MAX_ATTEMPTS);
  const [status, setStatus] = useState<"entry" | "checking" | "wrong" | "verified" | "locked">("entry");
  const root = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const tiles = useRef<(HTMLDivElement | null)[]>([]);
  const tick = useRef<SVGPathElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const verifiedOnce = useRef(false);

  useLayoutEffect(() => {
    if (!root.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(".rr-twofold-card", { opacity: 0, y: 28, rotateX: -7, scale: .97 }, { opacity: 1, y: 0, rotateX: 0, scale: 1, duration: .9, ease: "power3.out" });
      gsap.fromTo(".rr-twofold-brand, .rr-twofold-kicker, .rr-twofold-title, .rr-twofold-copy", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .65, stagger: .08, delay: .18, ease: "power2.out" });
      gsap.fromTo(".rr-fold-digit", { opacity: 0, y: 16, rotateX: -35 }, { opacity: 1, y: 0, rotateX: 0, duration: .55, stagger: .07, delay: .42, ease: "back.out(1.5)" });
    }, root);
    input.current?.focus();
    return () => { timeline.current?.kill(); ctx.revert(); };
  }, []);

  useEffect(() => {
    if (status !== "entry") return;
    const filled = code.length;
    const tile = tiles.current[filled - 1];
    if (tile && filled > 0) {
      gsap.fromTo(tile, { scale: .82, rotateX: -55, y: 8 }, { scale: 1, rotateX: 0, y: 0, duration: .42, ease: "back.out(2.2)", overwrite: true });
      gsap.fromTo(tile.querySelector(".rr-fold-value"), { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: .24, ease: "power2.out" });
    }
  }, [code, status]);

  function change(value: string) {
    if (status === "checking" || status === "verified" || status === "locked") return;
    const next = value.replace(/\D/g, "").slice(0, 6);
    setCode(next);
    if (status === "wrong") setStatus("entry");
    if (next.length === 6) window.setTimeout(() => submit(next), 80);
  }

  function submit(value = code) {
    if (value.length !== 6 || status === "checking" || status === "verified" || status === "locked") return;
    setStatus("checking");
    timeline.current?.kill();
    const tl = gsap.timeline();
    timeline.current = tl;
    tl.to(".rr-twofold-status", { opacity: 0, y: -5, duration: .16 })
      .to(".rr-fold-digit", { rotateX: -82, y: -3, duration: .32, stagger: .055, transformOrigin: "50% 50%", ease: "power2.in" }, 0)
      .to(".rr-twofold-seam", { scaleX: 1.3, opacity: .2, duration: .28 }, 0);
    window.setTimeout(() => {
      if (value === CODE) {
        setStatus("verified");
        const success = gsap.timeline();
        success.set(".rr-fold-digit", { transformOrigin: "50% 50%" })
          .to(".rr-fold-digit", { rotateX: 0, y: 0, backgroundColor: "#18251b", borderColor: "#a7e77c", color: "#d8ffb2", duration: .42, stagger: .06, ease: "back.out(1.7)" })
          .fromTo(".rr-twofold-tick", { scale: .4, opacity: 0, rotate: -35 }, { scale: 1, opacity: 1, rotate: 0, duration: .45, ease: "back.out(2)" }, "-=.08")
          .fromTo(tick.current, { strokeDasharray: 40, strokeDashoffset: 40 }, { strokeDashoffset: 0, duration: .42, ease: "power2.out" }, "-=.2")
          .to(".rr-twofold-card", { boxShadow: "0 30px 110px rgba(110,210,100,.12)", borderColor: "#526b45", duration: .4 }, 0);
        if (!verifiedOnce.current) {
          verifiedOnce.current = true;
          window.setTimeout(onVerified, 1550);
        }
      } else {
        const left = Math.max(0, attempts - 1);
        setAttempts(left);
        setStatus(left ? "wrong" : "locked");
        gsap.timeline()
          .to(".rr-fold-digit", { x: -7, duration: .055, stagger: .012, ease: "power1.inOut" })
          .to(".rr-fold-digit", { x: 7, duration: .07, stagger: .012, ease: "power1.inOut" })
          .to(".rr-fold-digit", { x: 0, rotateX: 0, duration: .18, stagger: .02, ease: "power2.out" })
          .to(".rr-twofold-card", { x: -5, duration: .05, repeat: 3, yoyo: true, ease: "power1.inOut" }, 0);
        if (left > 0) window.setTimeout(() => { setCode(""); setStatus("entry"); input.current?.focus(); }, 950);
      }
    }, 950);
  }

  return (
    <main className="rr-twofold-screen" ref={root}>
      <section className="rr-twofold-card">
        <div className="rr-twofold-brand"><span className="rr-twofold-mark">▶</span><span>ReelRoom<span className="rr-twofold-dot">.</span></span></div>
        <div className="rr-twofold-kicker"><i /> PRIVATE ACCESS</div>
        <h1 className="rr-twofold-title">Your cinema.<br/><em>One little key.</em></h1>
        <p className="rr-twofold-copy">Enter the six-digit access code to unlock your private cinema.</p>
        <div className="rr-twofold-field" onClick={() => input.current?.focus()}>
          <div className="rr-twofold-digits">
            {Array.from({ length: 6 }, (_, i) => (
              <div className="rr-fold-digit" key={i} ref={el => { tiles.current[i] = el; }}>
                <span className="rr-fold-value">{code[i] || ""}</span>
                <span className="rr-fold-reflection">{code[i] || ""}</span>
              </div>
            ))}
          </div>
          <span className="rr-twofold-seam" />
          <input ref={input} aria-label="Six-digit access code" autoComplete="one-time-code" inputMode="numeric" maxLength={6} value={code} onChange={e => change(e.target.value)} onKeyDown={e => { if (e.key === "Enter") submit(); }} disabled={status === "checking" || status === "verified" || status === "locked"} />
        </div>
        <div className={`rr-twofold-status rr-twofold-${status}`} aria-live="polite">
          {status === "entry" && "Enter the six digits to continue"}
          {status === "checking" && "Verifying access · please wait"}
          {status === "wrong" && `That code doesn't match · ${attempts} attempts left`}
          {status === "locked" && "No attempts left · refresh to try again"}
          {status === "verified" && "Access granted · welcome to ReelRoom"}
        </div>
        <div className="rr-twofold-success" aria-hidden="true">
          <span className="rr-twofold-tick"><svg viewBox="0 0 48 48"><path ref={tick} d="M10 25.5 20 35 38 14" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
        </div>
        <button className="rr-twofold-button" onClick={() => submit()} disabled={code.length !== 6 || status === "checking" || status === "verified" || status === "locked"}>
          {status === "checking" ? "VERIFYING" : status === "verified" ? "VERIFIED ✓" : "CONTINUE"} <span>↗</span>
        </button>
        <div className="rr-twofold-foot"><span>REELROOM · YOUR CINEMA, EVERYWHERE</span><span>PRIVATE ENTRY</span></div>
      </section>
    </main>
  );
}
