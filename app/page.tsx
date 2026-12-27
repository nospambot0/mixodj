"use client";
import OtpGate from "../components/otp-gate";
import gsap from "gsap";
import "../components/otp-gate.css";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import seedMovies from "../data/movies.json";

type Movie = { id: string; title: string; url: string; sourceType?: "terabox" | "embed"; surl?: string; year?: string; genre?: string; description?: string; poster?: string; addedAt?: string };
function getTeraBoxShareId(value: string): string | null {
  try {
    const u = new URL(value);
    const host = u.hostname.toLowerCase();
    if (!(host.includes("terabox") || host.includes("terashare") || host.includes("terafileshare") || host.includes("freeterabox") || host.includes("1024tera"))) return null;
    const queryId = u.searchParams.get("surl") || u.searchParams.get("shorturl");
    if (queryId) return queryId.trim();
    const match = u.pathname.match(/\/s\/([^/?#]+)/i);
    return match?.[1] || null;
  } catch { return null; }
}
const STORE = "reelroom-movies-v1";
const PROGRESS = "reelroom-progress-v1";
const gradients = ["poster-violet", "poster-blue", "poster-rose", "poster-green", "poster-gold"];
function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  if (name === "search") return <svg {...common}><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>;
  if (name === "play") return <svg {...common}><path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none"/></svg>;
  if (name === "plus") return <svg {...common}><path d="M12 5v14M5 12h14"/></svg>;
  if (name === "film") return <svg {...common}><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 3v18M17 3v18M3 8h4m-4 8h4m10-8h4m-4 8h4"/></svg>;
  if (name === "close") return <svg {...common}><path d="m6 6 12 12M18 6 6 18"/></svg>;
  if (name === "external") return <svg {...common}><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"/></svg>;
  return <svg {...common}><circle cx="12" cy="12" r="9"/></svg>;
}
function safeHttpUrl(value: string) { try { const u = new URL(value); return u.protocol === "https:" || u.protocol === "http:"; } catch { return false; } }
function getEmbedUrl(movie: Movie) {
  try {
    const u = new URL(movie.url);
    const host = u.hostname.toLowerCase();
    if (host === "youtu.be") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : movie.url;
    }
    if (host === "youtube.com" || host === "www.youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com" || host === "www.youtube-nocookie.com") {
const pathParts = u.pathname.split("/").filter(Boolean);
      const id = u.searchParams.get("v") || (["embed", "shorts", "live"].includes(pathParts[0]?.toLowerCase()) ? pathParts[1] : undefined);
      if (id) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`;
    }
    return movie.url;
  } catch { return movie.url; }
}
function isEmbedMovie(movie: Movie) {
  if (movie.sourceType === "embed") return true;
  try {
    const host = new URL(movie.url).hostname.toLowerCase();
    return host === "youtu.be" || host === "youtube.com" || host.endsWith(".youtube.com") || host === "youtube-nocookie.com" || host.endsWith(".play4u.org") || host === "play4u.org";
  } catch { return false; }
}
export default function Home() {
  const homeMotionRef = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const isManageRoute = pathname === "/manage";
  const isCatalogueRoute = pathname === "/catalogue";
  const [siteAccess, setSiteAccess] = useState(false);
  const [siteAccessReady, setSiteAccessReady] = useState(false);
  useEffect(() => {
    try {
      const expiresAt = Number(localStorage.getItem("reelroom_site_access_expires") || 0);
      if (expiresAt > Date.now()) setSiteAccess(true);
      else localStorage.removeItem("reelroom_site_access_expires");
    } catch {}
    setSiteAccessReady(true);
  }, []);
  function unlockSite() {
    try { localStorage.setItem("reelroom_site_access_expires", String(Date.now() + 24 * 60 * 60 * 1000)); } catch {}
    setSiteAccess(true);
  }
  const [movies, setMovies] = useState<Movie[]>([]);
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("All");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "title">("newest");
  const [selected, setSelected] = useState<Movie | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [year, setYear] = useState("");
  const [category, setCategory] = useState("Drama");
  const [description, setDescription] = useState("");
  const [poster, setPoster] = useState("");
  const [imdbUrl, setImdbUrl] = useState("");
  const [imdbLoading, setImdbLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [customIds, setCustomIds] = useState<string[]>([]);
  const [authOpen, setAuthOpen] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [authDestination, setAuthDestination] = useState<"manage" | "add">("manage");
  const [saving, setSaving] = useState(false);

  useLayoutEffect(() => {
    const root = homeMotionRef.current;
    if (!root || isManageRoute || isCatalogueRoute) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
        intro.fromTo(".topbar", { autoAlpha: 0, y: -18 }, { autoAlpha: 1, y: 0, duration: .65 })
          .fromTo(".home-eyebrow", { autoAlpha: 0, x: -18 }, { autoAlpha: 1, x: 0, duration: .55 }, "-=.25")
          .fromTo(".home-landing h1", { autoAlpha: 0, y: 42, rotateX: -9, transformOrigin: "50% 100%" }, { autoAlpha: 1, y: 0, rotateX: 0, duration: 1.05, ease: "power4.out" }, "-=.2")
          .fromTo(".home-landing-copy > p", { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: .7 }, "-=.55")
          .fromTo(".home-landing .hero-buttons > *", { autoAlpha: 0, y: 18, scale: .96 }, { autoAlpha: 1, y: 0, scale: 1, duration: .55, stagger: .12, ease: "back.out(1.4)" }, "-=.35")
          .fromTo(".home-landing-foot", { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .55 }, "-=.2")
          .fromTo(".home-visual-frame", { autoAlpha: 0, x: 55, rotateY: -20, rotateZ: 5, scale: .92 }, { autoAlpha: 1, x: 0, rotateY: -8, rotateZ: 2, scale: 1, duration: 1.25, ease: "power3.out" }, "-=1.05")
          .fromTo(".home-visual-index", { autoAlpha: 0, x: 14 }, { autoAlpha: 1, x: 0, duration: .5 }, "-=.55")
          .fromTo(".footer", { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: .55 }, "-=.25");
        gsap.to(".home-visual-frame", { y: -10, duration: 3.4, ease: "sine.inOut", repeat: -1, yoyo: true, delay: 1.35 });
        gsap.to(".home-visual-glass", { scale: 1.075, rotate: 7, duration: 4.2, ease: "sine.inOut", repeat: -1, yoyo: true, transformOrigin: "50% 50%" });
        gsap.to(".home-red-glow", { x: -28, y: 18, scale: 1.12, opacity: .78, duration: 5.5, ease: "sine.inOut", repeat: -1, yoyo: true });
        gsap.to(".home-light-beam", { x: -22, opacity: .72, duration: 4.5, ease: "sine.inOut", repeat: -1, yoyo: true });
      }, root);
      return () => ctx.revert();
    });
    return () => media.revert();
  }, [isManageRoute, isCatalogueRoute, siteAccessReady, siteAccess]);

  useEffect(() => {
    if (!authOpen || authDestination !== "manage") return;
    const modal = document.querySelector(".admin-layout .upload-modal");
    const backdrop = document.querySelector(".admin-layout .modal-backdrop");
    if (!modal || !backdrop) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: .24, ease: "power2.out" });
      gsap.fromTo(modal, { opacity: 0, y: 30, scale: .94, rotateX: -8, transformOrigin: "50% 0%" }, { opacity: 1, y: 0, scale: 1, rotateX: 0, duration: .7, delay: .04, ease: "power3.out" });
      gsap.fromTo(".admin-layout .upload-modal .player-top, .admin-layout .upload-modal .upload-form label, .admin-layout .upload-modal .upload-submit", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .42, stagger: .075, delay: .22, ease: "power2.out" });
      gsap.fromTo(".admin-layout .upload-form input", { borderColor: "#36373e", boxShadow: "0 0 0 rgba(213,240,120,0)" }, { borderColor: "#545b40", boxShadow: "0 0 18px rgba(213,240,120,.08)", duration: .65, delay: .5, ease: "power2.out" });
    }, modal);
    return () => ctx.revert();
  }, [authOpen, authDestination]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef(progress);
  useEffect(() => { progressRef.current = progress; }, [progress]);
  const loadLocal = useCallback(async () => {
    try {
      const localProgress = JSON.parse(localStorage.getItem(PROGRESS) || "{}");
      setProgress(localProgress && typeof localProgress === "object" ? localProgress : {});
    } catch {}
    try {
      const response = await fetch("/api/catalog", { cache: "no-store" });
      const data = await response.json();
      if (response.ok && Array.isArray(data.movies)) {
        setMovies(data.movies.filter((m: Movie) => m && m.id && safeHttpUrl(m.url)));
        setCustomIds([]);
        return;
      }
    } catch {}
    setMovies((seedMovies as Movie[]).filter(m => m && m.id && safeHttpUrl(m.url)));
  }, []);
  useEffect(() => { void loadLocal(); }, [loadLocal]);
  const genres = useMemo(() => ["All", ...Array.from(new Set(movies.map(m => m.genre || "Uncategorized"))).sort()], [movies]);
  const newestFirst = useMemo(() => [...movies].sort((a, b) => {
    const aTime = a.addedAt ? Date.parse(a.addedAt) : 0;
    const bTime = b.addedAt ? Date.parse(b.addedAt) : 0;
    return (Number.isFinite(bTime) ? bTime : 0) - (Number.isFinite(aTime) ? aTime : 0);
  }), [movies]);
  const sortedMovies = useMemo(() => {
    if (sortBy === "oldest") return [...newestFirst].reverse();
    if (sortBy === "title") return [...newestFirst].sort((a, b) => a.title.localeCompare(b.title));
    return newestFirst;
  }, [newestFirst, sortBy]);
  const filtered = useMemo(() => sortedMovies.filter(m => (genre === "All" || (m.genre || "Uncategorized") === genre) && (m.title + " " + m.year + " " + m.genre + " " + m.description).toLowerCase().includes(query.toLowerCase())), [sortedMovies, query, genre]);
  const newReleases = newestFirst.slice(0, 12);
  const resume = movies.filter(m => (progress[m.id] || 0) > 0.01 && (progress[m.id] || 0) < 0.98);
  function saveProgress(id: string, value: number) {
    setProgress(prev => { const next = { ...prev, [id]: value }; try { localStorage.setItem(PROGRESS, JSON.stringify(next)); } catch {} return next; });
  }
  function watch(movie: Movie) { setSelected(movie); setNotice(""); }
  useEffect(() => {
    if (!selected || !videoRef.current || isEmbedMovie(selected)) return;
    const movie = selected;
    const video = videoRef.current;
    const isTeraBox = movie.sourceType === "terabox" || !!movie.surl || !!getTeraBoxShareId(movie.url);
    let cancelled = false;
    let hls: import("hls.js").default | null = null;
    const onLoaded = () => {
      const p = progressRef.current[movie.id];
      if (p && p > 0.01 && p < 0.98 && video.duration && Number.isFinite(video.duration)) video.currentTime = p * video.duration;
    };
    const attachStream = async (streamUrl: string) => {
      if (cancelled) return;
      if (/\.m3u8(?:$|\?)/i.test(streamUrl)) {
        const { default: Hls } = await import("hls.js");
        if (cancelled) return;
        if (Hls.isSupported()) {
          hls = new Hls({ enableWorker: true });
          hls.loadSource(streamUrl);
          hls.attachMedia(video);
          hls.on(Hls.Events.ERROR, (_event, data) => {
            if (!data.fatal || cancelled) return;
            setNotice("The stream could not be loaded. The extracted link may have expired; close and reopen the title to try again.");
            hls?.destroy();
            hls = null;
          });
        } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
          video.src = streamUrl;
          video.load();
        } else {
          setNotice("This browser cannot play HLS streams. Try opening Reelroom in Safari or use a direct MP4 stream.");
        }
      } else {
        video.src = streamUrl;
        video.load();
      }
    };
    const onVideoError = () => {
      if (cancelled) return;
      if (isTeraBox) {
        setNotice("The extracted stream could not be played. It may have expired or be blocked by the provider; reopen the title to extract a fresh link.");
      } else {
        const code = video.error?.code;
        const detail = code === 2 ? "network error" : code === 3 ? "decode error" : code === 4 ? "unsupported source or playlist" : "unknown media error";
        setNotice(`Video playback failed (${detail}${code ? `, code ${code}` : ""}). Use a direct, browser-playable video URL.`);
      }
    };
    video.addEventListener("loadedmetadata", onLoaded);
    video.addEventListener("error", onVideoError);
    async function startPlayback() {
      if (isTeraBox) {
        setNotice("Extracting playable stream from TeraBox…");
        try {
          const response = await fetch("/api/terabox", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: movie.url }),
          });
          const data = await response.json();
          if (!response.ok || data?.status !== "success") {
            throw new Error(data?.message || "TeraBox extraction failed. Check the share link and API configuration.");
          }
          const files = Array.isArray(data.list) ? data.list : [];
          const file = files.find((item: any) => item && item.type === "video" && (item.stream_url || item.fast_stream_url));
          if (!file) throw new Error("No playable video was returned for this share link.");
          const streams = file.fast_stream_url && typeof file.fast_stream_url === "object" ? file.fast_stream_url : {};
          const streamUrl = file.stream_url || streams["480p"] || streams["360p"] || file.normal_dlink;
          if (!streamUrl || !safeHttpUrl(streamUrl)) throw new Error("The provider did not return a valid playable stream URL.");
          if (cancelled) return;
          setNotice("");
          await attachStream(streamUrl);
        } catch (error) {
          if (!cancelled) setNotice(error instanceof Error ? error.message : "TeraBox extraction failed. Please try again.");
        }
        return;
      }
      video.src = movie.url;
      video.load();
    }
    void startPlayback();
    return () => {
      cancelled = true;
      hls?.destroy();
      video.removeEventListener("loadedmetadata", onLoaded);
      video.removeEventListener("error", onVideoError);
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [selected]);
  function requestAdmin(destination: "manage" | "add") {
    setAuthDestination(destination);
    setAuthOpen(true);
    setAdminPassword("");
  }
  async function authenticateAdmin(e: React.FormEvent) {
    e.preventDefault();
    setNotice("");
    const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: adminPassword }) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) { setNotice(data.message || "Admin sign-in failed."); return; }
    setAuthOpen(false);
    setAdminPassword("");
    if (authDestination === "manage") setManageOpen(true);
    else setAdminOpen(true);
  }
  async function publishMovies(nextMovies: Movie[]) {
    setSaving(true);
    try {
      const response = await fetch("/api/catalog", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ movies: nextMovies }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Could not publish catalogue changes.");
      setMovies(data.movies);
      setCustomIds([]);
      return true;
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not publish catalogue changes.");
      return false;
    } finally { setSaving(false); }
  }
  async function fetchImdbDetails() {
    setNotice("");
    setImdbLoading(true);
    try {
      const response = await fetch("/api/imdb", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: imdbUrl.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Could not fetch IMDb details.");
      if (data.title) setTitle(data.title);
      if (data.year) setYear(data.year);
      if (data.poster) setPoster(data.poster);
      setNotice(data.poster
        ? "IMDb title, year and poster loaded. Review them, keep your video URL, then save."
        : "IMDb title and year loaded, but no poster was available. You can upload artwork manually.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not fetch IMDb details.");
    } finally {
      setImdbLoading(false);
    }
  }
  async function addMovie(e: React.FormEvent) {
    e.preventDefault();
    const cleanUrl = url.trim();
    if (!title.trim() || !safeHttpUrl(cleanUrl)) { setNotice("Enter a movie title and a valid HTTP(S) movie page, video URL, or TeraBox share URL."); return; }
    if (poster.trim() && !safeHttpUrl(poster.trim()) && !poster.startsWith("data:image/") && !poster.startsWith("/uploads/")) { setNotice("Choose a valid image file for poster artwork."); return; }
    const surl = getTeraBoxShareId(cleanUrl);
    const looksLikeTeraBox = /terabox|terashare|terafileshare|freeterabox|1024tera/i.test(cleanUrl);
    let isExternalEmbed = false;
    try { const host = new URL(cleanUrl).hostname.toLowerCase(); isExternalEmbed = host === "play4u.org" || host.endsWith(".play4u.org"); } catch {}
    if (looksLikeTeraBox && !surl) { setNotice("Could not find a TeraBox share ID. Use a link such as https://terabox.com/s/SHARE_ID."); return; }
    const id = editingId || crypto.randomUUID();
    const movie: Movie = { id, title: title.trim().slice(0, 120), url: cleanUrl, ...(surl ? { sourceType: "terabox" as const, surl } : isExternalEmbed ? { sourceType: "embed" as const } : {}), year: year.trim().slice(0, 4), genre: category, description: description.trim().slice(0, 500), poster: poster.trim(), addedAt: movies.find(m => m.id === id)?.addedAt || new Date().toISOString() };
    const updated = [...movies.filter(m => m.id !== id), movie];
    if (!await publishMovies(updated)) return;
    setTitle(""); setUrl(""); setYear(""); setDescription(""); setPoster(""); setEditingId(null);
    setNotice("Title published for every visitor. Vercel will redeploy automatically.");
    setAdminOpen(false); if (!isManageRoute) setManageOpen(false);
  }
  function editMovie(movie: Movie) {
    setEditingId(movie.id); setTitle(movie.title); setUrl(movie.url); setYear(movie.year || ""); setCategory(movie.genre || "Drama"); setDescription(movie.description || ""); setPoster(movie.poster || ""); setImdbUrl(""); setNotice(""); setAdminOpen(true);
  }
  async function deleteMovie(movie: Movie) {
    if (!window.confirm(`Remove "${movie.title}" from the public catalogue? This change will be committed to GitHub.`)) return;
    if (await publishMovies(movies.filter(m => m.id !== movie.id))) setNotice("Title removed from the public catalogue. Vercel will redeploy automatically.");
  }
  if (!siteAccessReady || !siteAccess) return <OtpGate onVerified={unlockSite} />;
  if (isManageRoute) return <main className="admin-layout">
    <aside className="admin-sidebar">
      <a className="admin-brand" href="/"><span className="admin-brand-mark">R</span><span>ReelRoom<small>STUDIO</small></span></a>
      <div className="admin-side-label">WORKSPACE</div>
      <a className="admin-side-link active" href="/manage"><Icon name="layout-dashboard" size={18}/> Overview</a>
      <a className="admin-side-link" href="/manage#catalogue"><Icon name="clapperboard" size={18}/> Catalogue <span>{movies.length}</span></a>
      <button className="admin-side-link" onClick={() => requestAdmin("add")}><Icon name="plus-circle" size={18}/> Add a title</button>
      <div className="admin-sidebar-bottom"><div className="admin-status-dot"/><div><strong>Catalogue connected</strong><small>GitHub · Vercel</small></div></div>
      <a className="admin-side-back" href="/">← Back to ReelRoom</a>
    </aside>
    <section className="admin-main">
      <header className="admin-header"><div><span className="admin-breadcrumb">WORKSPACE <span>/</span> CATALOGUE</span><h1>Content manager</h1></div><div className="admin-header-actions"><span className="admin-live"><i/> LIVE CATALOGUE</span><a className="admin-view-site" href="/">View website <Icon name="external" size={14}/></a><button className="admin-add-button" onClick={() => requestAdmin("add")}><Icon name="plus" size={17}/> Add title</button></div></header>
      <div className="admin-intro"><div><h2>Your library, in one place.</h2><p>Manage movie details, posters and streaming sources.</p></div><div className="admin-intro-mark"><Icon name="film" size={28}/></div></div>
      {notice && <div className="notice" role="status">{notice}</div>}
      {!manageOpen && <div className="admin-login-card"><span className="section-kicker">RESTRICTED ACCESS</span><h2>Sign in to manage ReelRoom</h2><p>Only administrators can edit the public catalogue.</p><button className="primary-cta" onClick={() => requestAdmin("manage")}>Admin sign in</button></div>}
      {manageOpen && <>
        <div className="admin-stats">
          <div className="admin-stat-card"><span className="admin-stat-icon"><Icon name="clapperboard" size={18}/></span><div><small>TOTAL TITLES</small><strong>{movies.length}</strong><span>In your catalogue</span></div></div>
          <div className="admin-stat-card"><span className="admin-stat-icon red"><Icon name="image" size={18}/></span><div><small>WITH ARTWORK</small><strong>{movies.filter(m => !!m.poster).length}</strong><span>Poster images saved</span></div></div>
          <div className="admin-stat-card"><span className="admin-stat-icon green"><Icon name="check-circle" size={18}/></span><div><small>VIDEO SOURCES</small><strong>{new Set(movies.map(m => m.sourceType || "direct")).size}</strong><span>Connected formats</span></div></div>
        </div>
        <div className="admin-catalogue" id="catalogue">
          <div className="admin-catalogue-head"><div><h2>All titles <span>{movies.length}</span></h2><p>Make changes to your public library.</p></div><label className="admin-search"><Icon name="search" size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search titles…"/></label></div>
          <div className="admin-table-head"><span>TITLE</span><span>TYPE</span><span>YEAR / GENRE</span><span>STATUS</span><span>ACTIONS</span></div>
          <div className="admin-catalogue-list">{newestFirst.filter(m => (m.title+" "+m.year+" "+m.genre).toLowerCase().includes(query.toLowerCase())).map(m => <article className="admin-catalogue-row" key={m.id}>
            <div className="admin-title-cell"><div className="admin-poster">{m.poster && (safeHttpUrl(m.poster) || m.poster.startsWith("data:image/") || m.poster.startsWith("/uploads/")) ? <img src={m.poster} alt=""/> : <Icon name="film" size={22}/>}</div><div className="admin-title-text"><strong>{m.title}</strong><small>{m.description || m.url}</small></div></div>
            <div className="admin-type-cell"><span className="admin-type-pill">{m.sourceType === "embed" ? "Embedded" : m.sourceType === "terabox" ? "TeraBox" : "Direct link"}</span></div>
            <div className="admin-year-cell"><strong>{m.year || "—"}</strong><small>{m.genre || "Uncategorized"}</small></div>
            <div><span className="admin-published"><i/> Published</span></div>
            <div className="admin-row-actions"><button onClick={() => editMovie(m)} aria-label={"Edit "+m.title} title="Edit title"><Icon name="pencil" size={16}/> Edit</button><button className="admin-remove-action" onClick={() => deleteMovie(m)} aria-label={"Remove "+m.title} title="Remove title"><Icon name="trash-2" size={16}/></button></div>
          </article>)}
          {movies.filter(m => (m.title+" "+m.year+" "+m.genre).toLowerCase().includes(query.toLowerCase())).length===0 && <div className="admin-empty"><Icon name="search" size={26}/><strong>No titles found</strong><span>Try a different search term.</span></div>}
          </div>
          <div className="admin-catalogue-footer">Showing {movies.filter(m => (m.title+" "+m.year+" "+m.genre).toLowerCase().includes(query.toLowerCase())).length} of {movies.length} titles <span>Changes are saved to GitHub when you publish.</span></div>
        </div>
      </>}
      <footer className="admin-footer"><span>REELROOM STUDIO</span><span>Content management · Private workspace</span></footer>
    </section>
    {authOpen && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setAuthOpen(false); }}><section className="upload-modal" role="dialog" aria-modal="true" aria-label="Administrator sign in" onMouseDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}><div className="player-top"><div><span className="section-kicker">RESTRICTED ACCESS</span><h2>Admin sign in</h2></div><button className="icon-button" onClick={() => setAuthOpen(false)} aria-label="Close sign in"><Icon name="close"/></button></div><form className="upload-form" onSubmit={authenticateAdmin}><label>Admin password<input type="password" value={adminPassword} onChange={e => setAdminPassword(e.target.value)} required autoComplete="current-password" placeholder="Enter admin password"/></label><button className="primary-cta upload-submit" type="submit">Sign in securely</button></form></section></div>}
    {adminOpen && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setAdminOpen(false); }}><section className="upload-modal" role="dialog" aria-modal="true" aria-label={editingId ? "Edit title" : "Add title"} onMouseDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}><div className="player-top"><div><span className="section-kicker">REELROOM STUDIO</span><h2>{editingId ? "Edit title" : "Add a movie link"}</h2></div><button className="icon-button" onClick={() => { setAdminOpen(false); setEditingId(null); }} aria-label="Close form"><Icon name="close"/></button></div><form onSubmit={addMovie} className="upload-form"><label>IMDb link <span className="optional">(fetch title, year and poster)</span><input type="url" value={imdbUrl} onChange={e => setImdbUrl(e.target.value)} placeholder="https://www.imdb.com/title/tt0133093/"/></label><button className="secondary-cta" type="button" onClick={fetchImdbDetails} disabled={imdbLoading || !imdbUrl.trim()}>{imdbLoading ? "Fetching…" : "Fetch IMDb details"}</button><label>Movie title<input value={title} onChange={e => setTitle(e.target.value)} required maxLength={120}/></label><label>Video URL or TeraBox link<input type="url" value={url} onChange={e => setUrl(e.target.value)} required/></label><div className="form-two"><label>Year<input value={year} onChange={e => setYear(e.target.value)} maxLength={4}/></label><label>Genre<select value={category} onChange={e => setCategory(e.target.value)}>{["Drama","Action","Comedy","Documentary","Animation","Thriller","Sci-Fi","Romance","Family","Other"].map(g => <option key={g}>{g}</option>)}</select></label></div><label>Description<textarea value={description} onChange={e => setDescription(e.target.value)} rows={3}/></label><label>Poster URL<input type="url" value={safeHttpUrl(poster) ? poster : ""} onChange={e => setPoster(e.target.value.trim())}/></label><label>Upload poster (max 20 MB)<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e => { const file = e.currentTarget.files?.[0]; if (!file) return; if (!file.type.startsWith("image/") || file.size > 20 * 1024 * 1024) { setNotice("Choose an image no larger than 20 MB."); return; } const reader = new FileReader(); reader.onload = () => { if (typeof reader.result === "string") setPoster(reader.result); }; reader.readAsDataURL(file); }}/>{poster && <img src={poster} alt="Poster preview" style={{display:"block",width:90,aspectRatio:"2 / 3",objectFit:"cover",marginTop:8}} onError={e => {e.currentTarget.style.display="none";}}/>}</label><button className="primary-cta upload-submit" type="submit" disabled={saving}>{saving ? "Publishing…" : editingId ? "Save changes" : "Publish title"}</button></form></section></div>}
  </main>;

  if (!isCatalogueRoute) return <main className="app-shell home-page" ref={homeMotionRef}>
    <header className="topbar">
      <a className="brand" href="/" aria-label="ReelRoom home"><span className="brand-mark"><Icon name="film" size={22}/></span><span>ReelRoom<span className="brand-dot">.</span></span></a>
      <nav className="desktop-nav"><a className="nav-active" href="/">Home</a><a href="/catalogue">Catalogue</a><a className="manage-nav-link" href="/manage">Manage</a></nav>
      <div className="top-actions"><a className="catalogue-nav-cta" href="/catalogue"><Icon name="play" size={15}/> Browse catalogue</a></div>
    </header>
    <section className="home-landing">
      <div className="home-landing-backdrop" aria-hidden="true"><span className="home-red-glow"/><span className="home-light-beam"/></div>
      <div className="home-landing-copy">
        <span className="home-eyebrow"><i/> YOUR PRIVATE CINEMA</span>
        <h1>Less scrolling.<br/><em>More watching.</em></h1>
        <p>Find your next favourite, settle in, and let the story take over. Your ReelRoom catalogue is just one click away.</p>
        <div className="hero-buttons"><a className="primary-cta" href="/catalogue"><Icon name="play" size={17}/> Browse catalogue</a><a className="secondary-cta" href="/catalogue#continue">Continue watching <span aria-hidden="true">→</span></a></div>
        <div className="home-landing-foot"><span>REELROOM</span><span>YOUR NEXT MOVIE NIGHT STARTS HERE</span></div>
      </div>
      <div className="home-visual" aria-hidden="true"><div className="home-visual-frame"><div className="home-visual-glass"/><div className="home-visual-mark">R<span>.</span></div><div className="home-visual-caption">PRESS PLAY ON SOMETHING GOOD</div></div><span className="home-visual-index">01 / RR</span></div>
    </section>
    <section className="content-section home-new-releases netflix-row-section"><div className="section-heading"><div><h2>All New Releases <span className="heading-chevron">›</span></h2><span className="section-kicker">THE LATEST ADDITIONS TO REELROOM</span></div><a className="new-releases-link" href="/catalogue">View all <span aria-hidden="true">→</span></a></div><div className="movie-row">{newReleases.map((m, i) => <MovieCard key={m.id} movie={m} index={i} progress={progress[m.id] || 0} onClick={() => watch(m)}/>)}</div></section>
    <footer className="footer"><a className="brand footer-brand" href="/"><span className="brand-mark"><Icon name="film" size={18}/></span><span>ReelRoom<span className="brand-dot">.</span></span></a><span>GOOD STORIES DESERVE THE BIG SCREEN.</span><div className="footer-links"><a href="/dmca">DMCA Policy</a><a href="/catalogue">Browse catalogue</a></div></footer>
    <div className="mobile-bottom-nav home-mobile-nav"><a className="bottom-active" href="/"><Icon name="film" size={19}/><span>Home</span></a><a href="/catalogue"><Icon name="search" size={19}/><span>Catalogue</span></a><a href="/manage"><Icon name="settings" size={19}/><span>Manage</span></a></div>
  </main>;

  return <main className="app-shell">
    <header className="topbar">
      <a className="brand" href="/" aria-label="ReelRoom home"><span className="brand-mark"><Icon name="film" size={22}/></span><span>ReelRoom<span className="brand-dot">.</span></span></a>
      <nav className="desktop-nav"><a href="/">Home</a><a className="nav-active" href="/catalogue">Catalogue</a><a href="#continue">Continue watching</a><a href="#library">My List</a><a className="manage-nav-link" href="/manage">Manage</a></nav>
      <div className="top-actions"><label className="searchbox"><Icon name="search" size={18}/><input aria-label="Search movies" placeholder="Search titles…" value={query} onChange={e => setQuery(e.target.value)}/><kbd>⌘ K</kbd></label><button className="avatar-button" aria-label="Add movie link" onClick={() => setAdminOpen(true)}>+</button></div>
    </header>
    <section className="catalogue-intro">
      <div><span className="catalogue-eyebrow"><i/> THE REELROOM LIBRARY</span><h1>Find your <em>next story.</em></h1><p>Browse the collection, search by title, or narrow it down by genre.</p></div>
      <div className="catalogue-intro-mark" aria-hidden="true"><Icon name="film" size={48}/><span>RR / PLAY</span></div>
    </section>
    {notice && <div className="notice" role="status">{notice}</div>}
    {manageOpen && <section className="manage-page content-section"><div className="section-heading"><div><h2>Manage titles</h2><span className="section-kicker">EDIT TITLES, POSTERS AND DETAILS</span></div><button className="secondary-cta" onClick={() => setManageOpen(false)}>Back to ReelRoom</button></div><div className="manage-list">{newestFirst.map(m => <article className="manage-item" key={m.id}><div className="manage-thumb">{m.poster && (safeHttpUrl(m.poster) || m.poster.startsWith("data:image/") || m.poster.startsWith("/uploads/")) ? <img src={m.poster} alt="" /> : <div className="manage-thumb-placeholder"><Icon name="film" size={24}/></div>}</div><div className="manage-item-info"><strong>{m.title}</strong><span>{m.year || "Year not set"} · {m.genre || "Uncategorized"}</span><small>{customIds.includes(m.id) ? "Custom title" : "Public catalogue title"}</small></div><button className="secondary-cta manage-edit" onClick={() => editMovie(m)}>Edit artwork / details</button><button className="manage-delete" onClick={() => deleteMovie(m)} aria-label={"Remove " + m.title}>Remove</button></article>)}</div><p className="privacy-note">Changes are committed to GitHub and published for every visitor. Vercel redeploys from the commit.</p></section>}
    {resume.length > 0 && <section className="content-section netflix-row-section" id="continue"><div className="section-heading"><div><h2>Continue watching <span className="heading-chevron">›</span></h2><span className="section-kicker">PICK UP WHERE YOU LEFT OFF</span></div><span className="section-count">{resume.length} IN PROGRESS</span></div><div className="movie-row">{resume.map((m, i) => <MovieCard key={m.id} movie={m} index={i} progress={progress[m.id] || 0} onClick={() => watch(m)}/>)}</div></section>}
    <section className="content-section library-section netflix-row-section catalogue-section" id="library"><div className="section-heading"><div><h2>{query ? "Search results" : "Popular on ReelRoom"} <span className="heading-chevron">›</span></h2><span className="section-kicker">{query ? `MATCHES FOR “${query}”` : "HANDPICKED FOR YOUR NEXT MOVIE NIGHT"}</span></div><span className="section-count">{filtered.length} TITLES</span></div>
      <div className="filter-row"><div className="mobile-search"><Icon name="search" size={18}/><input placeholder="Search your library" value={query} onChange={e => setQuery(e.target.value)}/></div><label className="catalogue-sort">Sort by<select aria-label="Sort catalogue" value={sortBy} onChange={e => setSortBy(e.target.value as "newest" | "oldest" | "title")}><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="title">Title A–Z</option></select></label><div className="genre-tabs" role="group" aria-label="Filter by genre">{genres.map(g => <button key={g} className={genre === g ? "genre-tab selected" : "genre-tab"} onClick={() => setGenre(g)}>{g}</button>)}</div></div>
      {filtered.length ? <div className="movie-grid">{filtered.map((m, i) => <MovieCard key={m.id} movie={m} index={i} progress={progress[m.id] || 0} onClick={() => watch(m)}/>)}</div> : <div className="empty-state netflix-empty"><div className="empty-icon"><Icon name="film" size={30}/></div><h3>{movies.length ? "No matching titles" : "Your screen is ready for a story"}</h3><p>{movies.length ? "Try another title or choose a different genre." : "Your movie rows will appear here when you add titles or import your catalogue."}</p>{!movies.length && <button className="primary-cta" onClick={() => requestAdmin("add")}><Icon name="plus" size={17}/> Add your first movie</button>}</div>}
    </section>
    <footer className="footer"><a className="brand footer-brand" href="#"><span className="brand-mark"><Icon name="film" size={18}/></span><span>ReelRoom<span className="brand-dot">.</span></span></a><span>GOOD STORIES DESERVE THE BIG SCREEN.</span><div className="footer-links"><a href="/dmca">DMCA Policy</a><button onClick={() => requestAdmin("add")}>Add video link</button></div></footer>
    <div className="mobile-bottom-nav" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}><a href="/"><Icon name="film" size={19}/><span>Home</span></a><a className="bottom-active" href="/catalogue"><Icon name="search" size={19}/><span>Catalogue</span></a><a href="/manage"><Icon name="settings" size={19}/><span>Manage</span></a></div>
    {selected && <div className="modal-backdrop" role="presentation" onClick={() => setSelected(null)}><section className="player-modal" role="dialog" aria-modal="true" aria-label={selected.title} onClick={e => e.stopPropagation()}><div className="player-top"><div><span className="section-kicker">NOW PLAYING</span><h2>{selected.title}</h2></div><button className="icon-button" onClick={() => setSelected(null)} aria-label="Close player"><Icon name="close"/></button></div>{isEmbedMovie(selected) ? <iframe className="video-player" src={getEmbedUrl(selected)} title={`${selected.title} player`} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="no-referrer" /> : <video ref={videoRef} className="video-player" controls playsInline preload="metadata" onTimeUpdate={e => { const v = e.currentTarget; if (v.duration && Number.isFinite(v.duration)) saveProgress(selected.id, v.currentTime / v.duration); }} onEnded={() => saveProgress(selected.id, 1)} onError={() => { if (selected.sourceType !== "terabox") setNotice("Playback failed. Use a direct, browser-playable video URL or add a TeraBox share link."); }}/ >}{notice && <div className="notice player-notice" role="alert">{notice}</div>}<div className="player-details"><span>{selected.year || "YEAR N/A"} · {selected.genre || "FILM"}</span><p>{selected.description || "Enjoy the movie."}</p></div></section></div>}
    {authOpen && <div className="modal-backdrop" role="presentation" onClick={() => setAuthOpen(false)}><section className="upload-modal" role="dialog" aria-modal="true" aria-label="Administrator sign in" onClick={e => e.stopPropagation()}><div className="player-top"><div><span className="section-kicker">RESTRICTED ACCESS</span><h2>Admin sign in</h2></div><button className="icon-button" onClick={() => setAuthOpen(false)} aria-label="Close sign in"><Icon name="close"/></button></div><p className="modal-intro">Sign in to publish catalogue changes to GitHub. The public can browse titles but cannot edit them.</p><form className="upload-form" onSubmit={authenticateAdmin}>{notice && <div className="notice" role="alert">{notice}</div>}<label>Admin password<input type="password" value={adminPassword} onChange={e => setAdminPassword(e.target.value)} required autoComplete="current-password" placeholder="Enter admin password"/></label><button className="primary-cta upload-submit" type="submit">Sign in securely</button></form><p className="privacy-note">Admin access must be configured in Vercel Environment Variables before signing in.</p></section></div>}
    {adminOpen && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) { setAdminOpen(false); if (editingId) setManageOpen(true); } }}><section className="upload-modal" role="dialog" aria-modal="true" aria-label={editingId ? "Edit title and artwork" : "Add a movie link"} onMouseDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}><div className="player-top"><div><span className="section-kicker">THE LIBRARY KEEPS GROWING</span><h2>{editingId ? "Edit title" : "Add a movie link"}</h2></div><button className="icon-button" onClick={() => { setAdminOpen(false); if (editingId) setManageOpen(true); else setEditingId(null); }} aria-label="Close form"><Icon name="close"/></button></div><p className="modal-intro">{editingId ? "Update the title, poster artwork, and catalogue details." : "Add a title to your public ReelRoom catalogue. Streaming support can be connected later when you choose a provider."}</p><form onSubmit={addMovie} className="upload-form"><label>IMDb link <span className="optional">(optional · fetch title, year and poster)</span><input type="url" value={imdbUrl} onChange={e => setImdbUrl(e.target.value)} placeholder="https://www.imdb.com/title/tt0133093/" autoCapitalize="none" autoCorrect="off"/></label><button className="secondary-cta" type="button" onClick={fetchImdbDetails} disabled={imdbLoading || !imdbUrl.trim()}>{imdbLoading ? "Fetching IMDb details…" : "Fetch IMDb details"}</button><label>Movie title<input value={title} onChange={e => setTitle(e.target.value)} required maxLength={120} placeholder="Give this story a name"/></label><label>Video URL or TeraBox share link<input type="url" value={url} onChange={e => setUrl(e.target.value)} required placeholder="Play4u page, TeraBox share link, or direct video URL" autoCapitalize="none" autoCorrect="off"/></label><div className="form-two"><label>Release year<input value={year} onChange={e => setYear(e.target.value)} inputMode="numeric" maxLength={4} placeholder="2026"/></label><label>Genre<select value={category} onChange={e => setCategory(e.target.value)}>{["Drama","Action","Comedy","Documentary","Animation","Thriller","Sci-Fi","Romance","Family","Other"].map(g => <option key={g}>{g}</option>)}</select></label></div><label>Description<textarea value={description} onChange={e => setDescription(e.target.value)} maxLength={500} rows={3} placeholder="A short synopsis (optional)"/></label><label>Poster image URL <span className="optional">(optional · paste a public JPG, PNG or WEBP URL)</span><input type="url" value={safeHttpUrl(poster) ? poster : ""} onChange={e => setPoster(e.target.value.trim())} placeholder="https://example.com/poster.jpg" autoCapitalize="none" autoCorrect="off"/></label><label>Upload poster artwork <span className="optional">(optional · JPG, PNG, WEBP or GIF · max 20 MB)</span><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e => { const file = e.currentTarget.files?.[0]; if (!file) return; if (!file.type.startsWith("image/")) { setNotice("Please choose an image file."); e.currentTarget.value = ""; return; } if (file.size > 20 * 1024 * 1024) { setNotice("Artwork must be 1 MB or smaller. Resize the image and try again."); e.currentTarget.value = ""; return; } const reader = new FileReader(); reader.onload = () => { if (typeof reader.result === "string") { setPoster(reader.result); setNotice("Artwork selected. Save changes to publish it."); } }; reader.onerror = () => setNotice("Could not read that image. Try another file."); reader.readAsDataURL(file); }}/>{poster && <span className="optional">Artwork is set. Save changes to keep it with this title.</span>}{poster && <img src={poster} alt="Poster preview" style={{ display: "block", width: 100, aspectRatio: "2 / 3", objectFit: "cover", borderRadius: 6, marginTop: 8, background: "#222" }} onError={e => { e.currentTarget.style.display = "none"; }}/>}</label><button className="primary-cta upload-submit" type="submit" disabled={saving}><Icon name="plus" size={17}/> {saving ? "Publishing…" : editingId ? "Save changes" : "Publish to everyone"}</button></form><p className="privacy-note">Catalogue changes are committed to GitHub and published for every visitor. Keep your admin password private.</p></section></div>}
  </main>;
}
function MovieCard({ movie, index, progress, onClick }: { movie: Movie; index: number; progress: number; onClick: () => void }) {
  return <button className="movie-card" onClick={onClick}><div className={`poster ${gradients[index % gradients.length]}`}>{movie.poster && (safeHttpUrl(movie.poster) || movie.poster.startsWith("data:image/") || movie.poster.startsWith("/uploads/")) ? <img src={movie.poster} alt="" loading="lazy"/> : <div className="poster-art"><span className="poster-orb"/><span className="poster-lines"/><span className="poster-stamp">RR</span></div>}<span className="poster-topline">REELROOM <span>№ {String(index + 1).padStart(2, "0")}</span></span><span className="poster-play"><Icon name="play" size={21}/></span>{progress > 0.01 && progress < 1 && <span className="progress-track"><i style={{ width: `${Math.min(100, progress * 100)}%` }}/></span>}</div><div className="movie-meta"><div className="movie-title">{movie.title}</div><div className="movie-subtitle">{movie.year || "FEATURE"} <span>·</span> {movie.genre || "FILM"}</div></div></button>;
}