"use client";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  ShieldAlert,
  Zap,
  Search,
  Lock,
  GitBranch,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Check,
  Loader2,
  ChevronRight,
  Activity,
  Download,
  Globe,
} from "lucide-react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

interface VerifyResponse {
  trustScore: number;
  timestamp: string;
  nlp: {
    stressScore: number;
    traits: { urgency: number; fearMongering: number; vagueSourcing: number };
    details: string;
  };
  factCheck: {
    verificationScore: number;
    sources: { title: string; url: string; credibility: "high" | "medium" | "low" }[];
    summary: string;
  };
  merkleRoot: string;
  articleMetadata?: {
    title: string;
    url: string;
    domain: string;
    wordCount: number;
  };
}

function TrustGauge({ score, animate }: { score: number; animate: boolean }) {
  const radius = 80;
  const circumference = Math.PI * radius; // half circle
  const progress = animate ? ((100 - score) / 100) * circumference : circumference;
  const color = score >= 70 ? "#10b981" : score >= 40 ? "#f59e0b" : "#f43f5e";
  const glow = score >= 70 ? "0 0 20px #10b98160" : score >= 40 ? "0 0 20px #f59e0b60" : "0 0 20px #f43f5e60";

  return (
    <div className="relative flex flex-col items-center">
      <svg width="200" height="110" viewBox="0 0 200 110">
        {/* Background arc */}
        <path
          d="M 10 100 A 90 90 0 0 1 190 100"
          fill="none"
          stroke="#1e293b"
          strokeWidth="16"
          strokeLinecap="round"
        />
        {/* Progress arc */}
        <motion.path
          d="M 10 100 A 90 90 0 0 1 190 100"
          fill="none"
          stroke={color}
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: progress }}
          transition={{ duration: 1.5, ease: "easeInOut" }}
          style={{ filter: `drop-shadow(${glow})` }}
        />
        {/* Center text */}
        <text x="100" y="95" textAnchor="middle" fill={color} fontSize="26" fontWeight="bold" fontFamily="monospace">
          {animate ? score : "--"}
        </text>
        <text x="100" y="108" textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
          TRUST SCORE
        </text>
      </svg>
      <div className="flex justify-between w-full px-4 -mt-1">
        <span className="text-xs text-rose-500 font-mono">0 RISK</span>
        <span className="text-xs text-emerald-500 font-mono">100 SAFE</span>
      </div>
    </div>
  );
}

function MetricBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs font-mono">
        <span className="text-slate-400">{label}</span>
        <span style={{ color }}>{value}%</span>
      </div>
      <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}

function CredibilityBadge({ level }: { level: "high" | "medium" | "low" }) {
  const config = {
    high: { color: "text-emerald-400 bg-emerald-400/10 border-emerald-400/30", label: "HIGH" },
    medium: { color: "text-amber-400 bg-amber-400/10 border-amber-400/30", label: "MED" },
    low: { color: "text-rose-400 bg-rose-400/10 border-rose-400/30", label: "LOW" },
  };
  const { color, label } = config[level];
  return (
    <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${color}`}>{label}</span>
  );
}

export default function Home() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerifyResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const receiptRef = useRef<HTMLDivElement>(null);

  const handleVerify = async () => {
    if (!text.trim() || loading) return;
    setLoading(true);
    setResult(null);
    setError(null);

    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Verification failed.");
      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unknown error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const exportPDF = async () => {
    if (!receiptRef.current) return;
    setExporting(true);
    try {
      const canvas = await html2canvas(receiptRef.current, {
        scale: 2,
        backgroundColor: "#020817",
      });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`TruthChain_Audit_Receipt_${result?.merkleRoot.substring(0, 8) || "export"}.pdf`);
    } catch (err) {
      console.error("Failed to export PDF", err);
    } finally {
      setExporting(false);
    }
  };

  const copyMerkle = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.merkleRoot);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const trustColor =
    result && result.trustScore >= 70
      ? "#10b981"
      : result && result.trustScore >= 40
      ? "#f59e0b"
      : "#f43f5e";

  return (
    <main className="min-h-screen bg-[#020817] text-slate-100 font-sans antialiased">
      {/* Grid lines overlay */}
      <div
        className="fixed inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(#10b981 1px, transparent 1px), linear-gradient(90deg, #10b981 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      <div className="relative z-10 max-w-5xl mx-auto px-4 py-10">
        {/* Header */}
        <motion.header
          className="text-center mb-12"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex items-center justify-center gap-3 mb-3">
            <div className="relative">
              <ShieldCheck className="w-10 h-10 text-emerald-400" />
              <div className="absolute inset-0 blur-lg bg-emerald-400 opacity-30 rounded-full" />
            </div>
            <h1 className="text-5xl font-black tracking-tighter font-mono text-white">
              TRUTH<span className="text-emerald-400">CHAIN</span>
            </h1>
          </div>
          <p className="text-slate-500 font-mono text-sm tracking-widest uppercase">
            Cryptographic Truth Verification Engine — v1.0
          </p>
          <div className="flex items-center justify-center gap-2 mt-3">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
            <span className="text-xs text-emerald-400 font-mono">SYSTEM ONLINE</span>
          </div>
        </motion.header>

        {/* Input Panel */}
        <motion.section
          className="mb-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <div className="relative rounded-xl border border-slate-700/60 bg-slate-900/60 backdrop-blur-sm overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-2.5 border-b border-slate-700/60 bg-slate-800/40">
              <Activity className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">INPUT: CLAIM / STATEMENT</span>
            </div>
            <textarea
              ref={textareaRef}
              id="claim-input"
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder="Paste or type any claim, news excerpt, or statement to analyze…"
              rows={6}
              className="w-full bg-transparent px-5 py-4 text-slate-200 placeholder-slate-600 resize-none focus:outline-none font-mono text-sm leading-relaxed"
            />
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-700/60 bg-slate-800/40">
              <span className="text-xs font-mono text-slate-600">{text.length} chars</span>
              <motion.button
                id="verify-button"
                onClick={handleVerify}
                disabled={loading || text.trim().length < 10}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-2 px-6 py-2.5 rounded-lg font-mono text-sm font-bold
                  bg-emerald-500 text-black hover:bg-emerald-400
                  disabled:opacity-40 disabled:cursor-not-allowed
                  transition-all duration-200 shadow-[0_0_20px_#10b98140]"
              >
                {loading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> VERIFYING…</>
                ) : (
                  <><Zap className="w-4 h-4" /> VERIFY CLAIM</>
                )}
              </motion.button>
            </div>
          </div>
        </motion.section>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-6 flex items-center gap-3 p-4 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-400 font-mono text-sm"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results */}
        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="space-y-4"
            >
              {/* Export Button */}
              <div className="flex justify-end">
                <button
                  onClick={exportPDF}
                  disabled={exporting}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-xs font-bold
                    bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white
                    disabled:opacity-50 disabled:cursor-not-allowed
                    transition-all border border-slate-700 hover:border-slate-600"
                >
                  {exporting ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> GENERATING PDF...</>
                  ) : (
                    <><Download className="w-4 h-4" /> EXPORT AUDIT RECEIPT</>
                  )}
                </button>
              </div>

              <div ref={receiptRef} className="space-y-4 p-4 -m-4 bg-[#020817] rounded-xl">
                {/* Article Metadata (if applicable) */}
                {result.articleMetadata && (
                  <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 backdrop-blur-sm p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1 overflow-hidden">
                      <div className="flex items-center gap-2 mb-1 text-indigo-400">
                        <Globe className="w-4 h-4" />
                        <span className="text-xs font-mono uppercase tracking-wider">Indexed Web Article</span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-200 truncate">{result.articleMetadata.title}</h3>
                      <p className="text-xs font-mono text-slate-500 truncate mt-1">{result.articleMetadata.url}</p>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-mono text-slate-400 shrink-0">
                      <div className="flex flex-col items-end">
                        <span className="text-indigo-400 font-bold text-sm tracking-wider">{result.articleMetadata.wordCount}</span>
                        <span className="text-[10px]">WORDS</span>
                      </div>
                      <div className="flex flex-col items-end border-l border-slate-700 pl-4">
                        <span className="text-indigo-400 font-bold text-sm tracking-wider">{result.articleMetadata.domain}</span>
                        <span className="text-[10px]">SOURCE URL</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Top Row: Trust Score + NLP */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Trust Score Gauge */}
                <div className="rounded-xl border border-slate-700/60 bg-slate-900/60 backdrop-blur-sm p-6 flex flex-col items-center">
                  <div className="flex items-center gap-2 mb-4 self-start">
                    {result.trustScore >= 70 ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-rose-400" />
                    )}
                    <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">Trust Analysis</span>
                  </div>
                  <TrustGauge score={result.trustScore} animate={true} />
                  <div
                    className="mt-4 px-4 py-2 rounded-lg font-mono text-sm font-bold text-center w-full"
                    style={{
                      background: `${trustColor}18`,
                      border: `1px solid ${trustColor}40`,
                      color: trustColor,
                    }}
                  >
                    {result.trustScore >= 70 ? "✓ LIKELY CREDIBLE" : result.trustScore >= 40 ? "⚠ UNCERTAIN" : "✗ SUSPICIOUS"}
                  </div>
                </div>

                {/* NLP Stress Analysis */}
                <div className="rounded-xl border border-slate-700/60 bg-slate-900/60 backdrop-blur-sm p-6">
                  <div className="flex items-center gap-2 mb-5">
                    <Activity className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">NLP Stress Analysis</span>
                  </div>
                  <div className="mb-5">
                    <span className="text-xs font-mono text-slate-500">STRESS SCORE</span>
                    <div className="text-3xl font-black font-mono text-amber-400 mt-1">
                      {result.nlp.stressScore}<span className="text-lg text-slate-600">/100</span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <MetricBar label="URGENCY" value={result.nlp.traits.urgency} color="#f59e0b" />
                    <MetricBar label="FEAR-MONGERING" value={result.nlp.traits.fearMongering} color="#f43f5e" />
                    <MetricBar label="VAGUE SOURCING" value={result.nlp.traits.vagueSourcing} color="#a78bfa" />
                  </div>
                  <p className="mt-4 text-xs text-slate-500 font-mono leading-relaxed border-t border-slate-800 pt-3">
                    {result.nlp.details}
                  </p>
                </div>
              </div>

              {/* Fact Check Sources */}
              <div className="rounded-xl border border-slate-700/60 bg-slate-900/60 backdrop-blur-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Search className="w-4 h-4 text-sky-400" />
                    <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">Live Fact-Check — Web Cross-Reference</span>
                  </div>
                  <span className="font-mono text-sm font-bold text-sky-400">{result.factCheck.verificationScore}% Verified</span>
                </div>
                <p className="text-sm text-slate-400 font-mono mb-4 pb-4 border-b border-slate-800">
                  {result.factCheck.summary}
                </p>
                <div className="space-y-2">
                  {result.factCheck.sources.map((s, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
                      <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 text-sm font-mono text-slate-300 hover:text-white transition-colors truncate"
                      >
                        {s.title}
                      </a>
                      <CredibilityBadge level={s.credibility} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Audit Receipt – Merkle Root */}
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 backdrop-blur-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-mono text-emerald-400 uppercase tracking-wider">Cryptographic Audit Receipt</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <GitBranch className="w-3 h-3 text-slate-500" />
                    <span className="text-xs font-mono text-slate-500">SHA-256 Merkle Tree · 2 Leaves</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 mb-4 text-center">
                  <div className="p-2 rounded bg-slate-800/60">
                    <div className="text-[10px] font-mono text-slate-500 mb-1">LEAF 1</div>
                    <div className="text-[11px] font-mono text-slate-400">Hash(raw text)</div>
                  </div>
                  <div className="p-2 rounded bg-slate-800/60">
                    <div className="text-[10px] font-mono text-slate-500 mb-1">LEAF 2</div>
                    <div className="text-[11px] font-mono text-slate-400">Hash(score+time)</div>
                  </div>
                  <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/30">
                    <div className="text-[10px] font-mono text-emerald-500 mb-1">ROOT</div>
                    <div className="text-[11px] font-mono text-emerald-400">SHA-256(L1+L2)</div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-950/60 border border-slate-700/50">
                  <div className="flex-1 overflow-hidden">
                    <div className="text-[10px] font-mono text-slate-500 mb-1">TRUST TRAIL ID (Merkle Root)</div>
                    <code className="text-sm font-mono text-emerald-400 break-all leading-relaxed">
                      {result.merkleRoot}
                    </code>
                  </div>
                  <button
                    id="copy-merkle-btn"
                    onClick={copyMerkle}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors shrink-0"
                    title="Copy to clipboard"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between text-[10px] font-mono text-slate-600">
                  <span>TIMESTAMP: {result.timestamp}</span>
                  <span>ALGORITHM: SHA-256</span>
                </div>
              </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer */}
        <footer className="mt-12 text-center text-xs font-mono text-slate-700">
          TRUTHCHAIN © 2026 — Cryptographic Truth Verification Engine
        </footer>
      </div>
    </main>
  );
}
