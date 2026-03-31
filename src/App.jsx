import { useState, useEffect } from "react";

// ── PROMPTS ───────────────────────────────────────────────────────────────────

const TRENDS_PROMPT = `Generate 10 topics trending on Nigerian Twitter today. Mix: politics, football, celebrity, global news, local drama.
Respond ONLY with a JSON array of strings. No markdown, no explanation.`;

const PROMPTS = {
  original: (topics, style) => `You are a Nigerian guy tweeting from his phone. No strategy. Just vibes and mild rage.

Trending: ${topics.join(", ")}

Write 5 original tweets. Rules:
- lowercase mostly. CAPS only when genuinely screaming
- no punctuation unless it adds meaning
- incomplete thoughts are fine. trail off sometimes
- Nigerian slang naturally — "omo", "abeg", "this country", "na wa" — don't force it every line
- say "Tinubu" not "the government". specific always beats vague
- make the reader feel personally called out without naming them
- natural grammar mistakes ok
- one emoji max, used wrong, or none at all
- under 230 chars
- NO question marks at the end. don't beg for replies. the post earns them
- style: ${style === "Rage bait" ? "say the uncomfortable truth confidently and slightly wrong" : style === "Absurdist" ? "logic makes no sense but you fully believe it" : style === "Reply magnet" ? "personal, specific, makes verified people feel something" : "mix of all three, follow the energy"}

Respond ONLY with JSON array of 5 strings.`,

  quote: (tweet, topics) => `You are a Nigerian guy who just saw this tweet and has one thing to say about it.

Tweet: "${tweet}"
Trending context: ${topics.join(", ")}

Write 5 Quote Tweet one-liners. Rules:
- one line only. max 180 chars
- no "this" or "exactly" or "thread" — those are boring
- flip the original tweet, add context, expose irony, or just say what everyone is thinking
- lowercase, raw, real
- makes the original tweet's audience want to see who you are
- NO emojis. NO question marks fishing for replies

Respond ONLY with JSON array of 5 strings.`,

  reply: (topics) => `You are a Nigerian guy writing tweets designed to make verified accounts and big pages respond.

Trending: ${topics.join(", ")}

Write 5 reply-magnet tweets. Rules:
- make a specific claim about something verifiable — sports, money, culture, human behavior
- slightly wrong or controversial enough that experts feel compelled to correct you
- confident tone, no hedging
- sounds like a real observation not a trap
- lowercase, conversational, under 220 chars
- do NOT end with "agree?" or "thoughts?" — the post does the work

Respond ONLY with JSON array of 5 strings.`,

  sub: (topics) => `You are a Nigerian creator hinting at exclusive content to make people want to subscribe to you.

Trending: ${topics.join(", ")}

Write 5 subscription teaser tweets. Rules:
- hint that you know something or have access to something others don't
- make the free timeline feel like they're missing out
- NOT "subscribe for more" — that's desperate
- sounds like you almost didn't post this
- casual, like you're talking to yourself
- reference trending topics to stay timely
- under 220 chars, lowercase

Respond ONLY with JSON array of 5 strings.`,
};

// ── API ───────────────────────────────────────────────────────────────────────

async function callClaude(prompt) {
  const res = await fetch("/api/claude", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  const data = await res.json();
  const text = data.content?.map((i) => i.text || "").join("") || "";
  return JSON.parse(text.replace(/```json|```/g, "").trim());
}

// ── CONSTANTS ─────────────────────────────────────────────────────────────────

const MODES = [
  { id: "original", label: "Original", icon: "⚡", desc: "Raw post from scratch" },
  { id: "quote", label: "Quote Ammo", icon: "↩", desc: "Hijack trending tweets" },
  { id: "reply", label: "Reply Magnet", icon: "🎯", desc: "Bait verified accounts" },
  { id: "sub", label: "Sub Teaser", icon: "🔒", desc: "Build subscription hunger" },
];

const STYLES = ["Rage bait", "Absurdist", "Reply magnet", "Mixed"];

const STYLE_COLOR = {
  "Rage bait": "#FF2D55",
  Absurdist: "#FF9F0A",
  "Reply magnet": "#0A84FF",
  Mixed: "#BF5AF2",
};

const TRACK_LABELS = ["💀 flopped", "👀 decent", "🔥 went off", "💰 paid"];

// ── STORAGE ───────────────────────────────────────────────────────────────────

function getLog() {
  try { return JSON.parse(localStorage.getItem("wiz_log") || "[]"); } catch { return []; }
}
function saveLog(log) {
  try { localStorage.setItem("wiz_log", JSON.stringify(log.slice(-50))); } catch {}
}

// ── MAIN ──────────────────────────────────────────────────────────────────────

export default function WizdivineSystem() {
  const [mode, setMode] = useState("original");
  const [topics, setTopics] = useState([]);
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [style, setStyle] = useState("Mixed");
  const [quoteTweet, setQuoteTweet] = useState("");
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [copied, setCopied] = useState(null);
  const [error, setError] = useState("");
  const [log, setLog] = useState(getLog());
  const [view, setView] = useState("generate");
  const [customTopic, setCustomTopic] = useState("");

  useEffect(() => { loadTopics(); }, []);

  async function loadTopics() {
    setLoadingTopics(true);
    try {
      const result = await callClaude(TRENDS_PROMPT);
      setTopics(result);
      setSelectedTopics(result.slice(0, 5));
    } catch { setError("couldn't load trends"); }
    setLoadingTopics(false);
  }

  async function generate() {
    if (selectedTopics.length === 0) return;
    setLoading(true); setError(""); setPosts([]);
    try {
      let prompt;
      if (mode === "original") prompt = PROMPTS.original(selectedTopics, style);
      else if (mode === "quote") prompt = PROMPTS.quote(quoteTweet || "any trending tweet", selectedTopics);
      else if (mode === "reply") prompt = PROMPTS.reply(selectedTopics);
      else prompt = PROMPTS.sub(selectedTopics);
      const result = await callClaude(prompt);
      setPosts(result);
    } catch { setError("generation failed. try again."); }
    setLoading(false);
  }

  async function copyPost(text, idx) {
    await navigator.clipboard.writeText(text);
    setCopied(idx);
    setTimeout(() => setCopied(null), 2000);
  }

  function trackPost(text, rating) {
    const entry = { text, rating, mode, style, date: new Date().toLocaleDateString(), ts: Date.now() };
    const newLog = [entry, ...log];
    setLog(newLog);
    saveLog(newLog);
  }

  function toggleTopic(t) {
    setSelectedTopics(p => p.includes(t) ? p.filter(x => x !== t) : [...p, t]);
  }

  function addCustom() {
    if (!customTopic.trim()) return;
    const t = customTopic.trim();
    if (!topics.includes(t)) setTopics(p => [...p, t]);
    if (!selectedTopics.includes(t)) setSelectedTopics(p => [...p, t]);
    setCustomTopic("");
  }

  const trackStats = TRACK_LABELS.map((lbl, i) => ({
    label: lbl, count: log.filter(e => e.rating === i).length
  }));

  return (
    <div style={{
      minHeight: "100vh", background: "#080808", color: "#e8e8e8",
      fontFamily: "'IBM Plex Mono', 'Courier New', monospace", position: "relative",
    }}>
      <div style={{
        position: "fixed", inset: 0, opacity: 0.04, pointerEvents: "none",
        backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
        backgroundSize: "40px 40px",
      }} />

      <div style={{ position: "relative", zIndex: 1, maxWidth: 700, margin: "0 auto", padding: "32px 16px 80px" }}>

        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div>
              <div style={{ fontSize: 9, letterSpacing: 6, color: "#333", marginBottom: 6, textTransform: "uppercase" }}>
                wizdivine / x payout system
              </div>
              <div style={{ fontSize: "clamp(24px,6vw,42px)", fontWeight: 900, letterSpacing: -1, lineHeight: 1 }}>
                POST<span style={{ color: "#FF2D55" }}>.</span>EARN<span style={{ color: "#FF9F0A" }}>.</span>WIN
              </div>
            </div>
            <div style={{ display: "flex", gap: 4 }}>
              {["generate", "tracker"].map(v => (
                <button key={v} onClick={() => setView(v)} style={{
                  background: view === v ? "#FF2D55" : "transparent",
                  border: `1px solid ${view === v ? "#FF2D55" : "#222"}`,
                  color: view === v ? "#fff" : "#444",
                  padding: "6px 14px", fontSize: 10, fontFamily: "inherit",
                  letterSpacing: 2, textTransform: "uppercase", cursor: "pointer", borderRadius: 2,
                }}>{v}</button>
              ))}
            </div>
          </div>
        </div>

        {view === "generate" && (
          <div>
            {/* Mode selector */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 24 }}>
              {MODES.map(m => (
                <button key={m.id} onClick={() => { setMode(m.id); setPosts([]); }} style={{
                  background: mode === m.id ? "#111" : "transparent",
                  border: `1px solid ${mode === m.id ? "#FF2D55" : "#1a1a1a"}`,
                  borderLeft: mode === m.id ? "3px solid #FF2D55" : "3px solid transparent",
                  padding: "12px 14px", textAlign: "left", cursor: "pointer", borderRadius: 2,
                }}>
                  <div style={{ fontSize: 16, marginBottom: 4 }}>{m.icon}</div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: mode === m.id ? "#fff" : "#555", fontFamily: "inherit" }}>{m.label}</div>
                  <div style={{ fontSize: 10, color: "#333", fontFamily: "inherit" }}>{m.desc}</div>
                </button>
              ))}
            </div>

            {/* Trends */}
            <div style={{ marginBottom: 20 }}>
              <div style={labelStyle}>
                trending fuel
                <button onClick={loadTopics} style={{ background: "none", border: "none", color: "#333", cursor: "pointer", fontSize: 10, fontFamily: "inherit", letterSpacing: 2, marginLeft: 12 }}>
                  {loadingTopics ? "loading..." : "↺ refresh"}
                </button>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
                {topics.map(t => (
                  <button key={t} onClick={() => toggleTopic(t)} style={{
                    padding: "4px 12px", fontSize: 11, borderRadius: 2, fontFamily: "inherit",
                    border: `1px solid ${selectedTopics.includes(t) ? "#FF9F0A" : "#1a1a1a"}`,
                    background: selectedTopics.includes(t) ? "rgba(255,159,10,0.1)" : "transparent",
                    color: selectedTopics.includes(t) ? "#FF9F0A" : "#444",
                    cursor: "pointer", textTransform: "uppercase", letterSpacing: 1,
                  }}>{t}</button>
                ))}
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <input value={customTopic} onChange={e => setCustomTopic(e.target.value)} onKeyDown={e => e.key === "Enter" && addCustom()} placeholder="add custom topic..." style={inputStyle} />
                <button onClick={addCustom} style={smallBtnStyle}>+ add</button>
              </div>
            </div>

            {mode === "quote" && (
              <div style={{ marginBottom: 20 }}>
                <div style={labelStyle}>paste the tweet you're quoting</div>
                <textarea value={quoteTweet} onChange={e => setQuoteTweet(e.target.value)} placeholder="paste tweet text here..." rows={3} style={{ ...inputStyle, width: "100%", resize: "vertical", lineHeight: 1.5 }} />
              </div>
            )}

            {mode === "original" && (
              <div style={{ marginBottom: 20 }}>
                <div style={labelStyle}>style</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {STYLES.map(s => (
                    <button key={s} onClick={() => setStyle(s)} style={{
                      padding: "6px 16px", fontSize: 11, borderRadius: 2, fontFamily: "inherit",
                      border: `1px solid ${style === s ? STYLE_COLOR[s] : "#1a1a1a"}`,
                      background: style === s ? `${STYLE_COLOR[s]}18` : "transparent",
                      color: style === s ? STYLE_COLOR[s] : "#444",
                      cursor: "pointer", letterSpacing: 1,
                    }}>{s}</button>
                  ))}
                </div>
              </div>
            )}

            <button onClick={generate} disabled={loading || selectedTopics.length === 0} style={{
              width: "100%", padding: "14px", fontSize: 13, fontFamily: "inherit",
              fontWeight: 700, letterSpacing: 3, textTransform: "uppercase",
              background: loading ? "#111" : "#FF2D55", border: "none",
              color: loading ? "#333" : "#fff", cursor: loading ? "not-allowed" : "pointer",
              borderRadius: 2, marginBottom: 24,
            }}>
              {loading ? "cooking..." : `generate ${MODES.find(m => m.id === mode)?.label}`}
            </button>

            {posts.length > 0 && !loading && (
              <div>
                <div style={labelStyle}>pick your weapon</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {posts.map((post, idx) => (
                    <div key={idx} style={{
                      background: "#0d0d0d",
                      border: `1px solid ${copied === idx ? "#30D158" : "#161616"}`,
                      borderLeft: `3px solid ${copied === idx ? "#30D158" : "#FF2D55"}`,
                      borderRadius: 2, overflow: "hidden",
                    }}>
                      <div onClick={() => copyPost(post, idx)} style={{
                        padding: "14px 16px", fontSize: 14, lineHeight: 1.65,
                        color: copied === idx ? "#30D158" : "#d0d0d0", cursor: "pointer",
                      }}>{post}</div>
                      <div style={{ borderTop: "1px solid #111", padding: "8px 12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ display: "flex", gap: 4 }}>
                          {TRACK_LABELS.map((lbl, i) => (
                            <button key={i} onClick={() => trackPost(post, i)} style={{
                              background: "none", border: "1px solid #1a1a1a", color: "#333",
                              fontSize: 10, padding: "3px 8px", cursor: "pointer",
                              fontFamily: "inherit", borderRadius: 2,
                            }} title={lbl}>{lbl.split(" ")[0]}</button>
                          ))}
                        </div>
                        <div style={{ fontSize: 10, color: copied === idx ? "#30D158" : "#333", letterSpacing: 1 }}>
                          {copied === idx ? "✓ copied" : `${post.length}c · tap to copy`}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <button onClick={generate} style={{
                  width: "100%", marginTop: 12, padding: "10px", fontSize: 11, fontFamily: "inherit",
                  letterSpacing: 2, background: "transparent", border: "1px solid #1a1a1a",
                  color: "#444", cursor: "pointer", borderRadius: 2,
                }}>↺ regenerate</button>
              </div>
            )}

            {error && (
              <div style={{ background: "rgba(255,45,85,0.08)", border: "1px solid #FF2D55", padding: "10px 14px", fontSize: 12, color: "#FF2D55", borderRadius: 2, marginTop: 12 }}>{error}</div>
            )}
          </div>
        )}

        {view === "tracker" && (
          <div>
            <div style={labelStyle}>performance log</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginBottom: 24 }}>
              {trackStats.map(({ label: lbl, count }) => (
                <div key={lbl} style={{ background: "#0d0d0d", border: "1px solid #161616", padding: "14px 10px", borderRadius: 2, textAlign: "center" }}>
                  <div style={{ fontSize: 22, fontWeight: 900, marginBottom: 4 }}>{count}</div>
                  <div style={{ fontSize: 9, color: "#333", letterSpacing: 1 }}>{lbl}</div>
                </div>
              ))}
            </div>

            {log.length === 0 ? (
              <div style={{ color: "#333", fontSize: 12, textAlign: "center", padding: "40px 0" }}>no posts tracked yet.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {log.map((entry, idx) => (
                  <div key={idx} style={{
                    background: "#0d0d0d", border: "1px solid #161616",
                    borderLeft: `3px solid ${["#333","#FF9F0A","#FF2D55","#30D158"][entry.rating]}`,
                    padding: "12px 14px", borderRadius: 2,
                  }}>
                    <div style={{ fontSize: 13, color: "#ccc", lineHeight: 1.5, marginBottom: 8 }}>{entry.text}</div>
                    <div style={{ display: "flex", gap: 12, fontSize: 10, color: "#333" }}>
                      <span>{TRACK_LABELS[entry.rating]}</span>
                      <span>{entry.mode}</span>
                      <span>{entry.date}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {log.length > 0 && (
              <button onClick={() => { setLog([]); saveLog([]); }} style={{ marginTop: 16, padding: "8px 16px", fontSize: 10, fontFamily: "inherit", letterSpacing: 2, background: "transparent", border: "1px solid #1a1a1a", color: "#333", cursor: "pointer", borderRadius: 2 }}>clear log</button>
            )}
          </div>
        )}

        {/* Pro tip bar */}
        <div style={{
          position: "fixed", bottom: 0, left: 0, right: 0,
          background: "#050505", borderTop: "1px solid #111",
          padding: "10px 20px", display: "flex", gap: 20,
          justifyContent: "center", flexWrap: "wrap", zIndex: 10,
        }}>
          {[
            { icon: "⚡", tip: "no beg replies" },
            { icon: "↩", tip: "QT trending" },
            { icon: "📊", tip: "track verified impressions" },
            { icon: "🔒", tip: "tease subscriptions" },
          ].map(({ icon, tip }) => (
            <div key={tip} style={{ fontSize: 10, color: "#333", letterSpacing: 1, display: "flex", gap: 6, alignItems: "center" }}>
              <span>{icon}</span><span style={{ textTransform: "uppercase" }}>{tip}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const labelStyle = { fontSize: 9, letterSpacing: 4, color: "#333", textTransform: "uppercase", marginBottom: 10, display: "flex", alignItems: "center" };
const inputStyle = { flex: 1, background: "#0d0d0d", border: "1px solid #1a1a1a", color: "#e8e8e8", padding: "8px 12px", fontSize: 12, fontFamily: "'IBM Plex Mono', 'Courier New', monospace", outline: "none", borderRadius: 2, boxSizing: "border-box" };
const smallBtnStyle = { background: "#111", border: "1px solid #222", color: "#555", padding: "8px 14px", fontSize: 11, fontFamily: "'IBM Plex Mono', 'Courier New', monospace", cursor: "pointer", letterSpacing: 1, borderRadius: 2, whiteSpace: "nowrap" };
