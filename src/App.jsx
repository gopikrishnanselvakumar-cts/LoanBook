import { useState, useEffect, useMemo, useCallback } from 'react'
import { supabase } from './supabaseClient'
import { useLoans, usePayments } from './useDatabase'

/* ──────── CONSTANTS ──────── */
const C = {
  pri: "#6C5CE7", priL: "#A29BFE", priD: "#4834D4", priUL: "#E8E4FF",
  acc: "#00CEC9", accD: "#00A8A5", accL: "#E0FBF9",
  warm: "#FD79A8", warmD: "#E84393", warmL: "#FFF0F6",
  org: "#FDCB6E", orgD: "#E17A15", orgL: "#FFF8E7",
  grn: "#00B894", grnD: "#00856B", grnL: "#E6F9F3",
  red: "#FF6B6B", redD: "#E24444", redL: "#FFF0F0",
  bg: "#F5F3FF", card: "#FFFFFF", text: "#1A1A2E", tm: "#636E72", tl: "#B2BEC3", bdr: "#E8E5F5",
}

const cur = (n) => "₹" + Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 })
const curD = (n) => "₹" + Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fmtD = (d) => d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : ""
const daysBtw = (a, b) => Math.max(0, Math.floor((new Date(b) - new Date(a)) / 864e5))
const today = () => new Date().toISOString().split("T")[0]
const CATEGORIES = ["Personal", "Business", "Agriculture", "Education", "Emergency", "Other"]
const INT_TYPES = [{ v: "monthly", l: "Monthly" }, { v: "daily", l: "Daily" }, { v: "yearly", l: "Yearly" }]

function calcInt(p, r, start, type, end) {
  const d = daysBtw(start, end || today())
  const rv = r / 100
  if (type === "daily") return p * rv * d
  if (type === "monthly") return p * rv * (d / 30.44)
  return p * rv * (d / 365.25)
}

/* ──────── MICRO COMPONENTS ──────── */
const Badge = ({ bg, color, children }) => (
  <span style={{ background: bg, color, padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, letterSpacing: 0.4, whiteSpace: "nowrap" }}>{children}</span>
)

const StatusBadge = ({ s }) => {
  const m = { active: [C.accL, C.accD, "Active"], partial: [C.orgL, C.orgD, "Partial"], closed: [C.priUL, C.priD, "Closed"], overdue: [C.redL, C.redD, "Overdue"] }
  const [bg, c, t] = m[s] || m.active
  return <Badge bg={bg} color={c}>{t}</Badge>
}

const Avatar = ({ name, size = 42 }) => {
  const colors = ["#6C5CE7,#A29BFE", "#00CEC9,#00B894", "#FD79A8,#E84393", "#FDCB6E,#F0932B", "#74B9FF,#0984E3", "#55EFC4,#00B894"]
  const i = (name || "?").charCodeAt(0) % colors.length
  const [a, b] = colors[i].split(",")
  return (
    <div style={{ width: size, height: size, minWidth: size, borderRadius: size * 0.3, background: `linear-gradient(135deg, ${a}, ${b})`, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 800, fontSize: size * 0.4 }}>
      {(name || "?").charAt(0).toUpperCase()}
    </div>
  )
}

const Stat = ({ icon, label, value, sub, accent }) => (
  <div style={{ background: C.card, borderRadius: 16, padding: "18px 20px", border: `1px solid ${C.bdr}`, flex: "1 1 180px", minWidth: 160, position: "relative", overflow: "hidden" }}>
    <div style={{ position: "absolute", top: -15, right: -15, width: 55, height: 55, borderRadius: "50%", background: (accent || C.pri) + "12" }} />
    <div style={{ fontSize: 22, marginBottom: 6 }}>{icon}</div>
    <div style={{ fontSize: 12, color: C.tm, fontWeight: 600, letterSpacing: 0.4, marginBottom: 2 }}>{label}</div>
    <div style={{ fontSize: 20, fontWeight: 800, color: C.text, letterSpacing: -0.5 }}>{value}</div>
    {sub && <div style={{ fontSize: 11, color: C.tm, marginTop: 2 }}>{sub}</div>}
  </div>
)

const Btn = ({ children, onClick, v = "pri", s = {}, disabled, full }) => {
  const vars = {
    pri: { bg: `linear-gradient(135deg, ${C.pri}, ${C.priD})`, c: "#fff" },
    acc: { bg: `linear-gradient(135deg, ${C.acc}, ${C.accD})`, c: "#fff" },
    red: { bg: `linear-gradient(135deg, ${C.red}, ${C.redD})`, c: "#fff" },
    ghost: { bg: "transparent", c: C.pri, border: `1.5px solid ${C.bdr}` },
    soft: { bg: C.priUL, c: C.priD },
  }
  const st = vars[v] || vars.pri
  return (
    <button onClick={onClick} disabled={disabled} style={{
      background: st.bg, color: st.c, border: st.border || "none",
      padding: "11px 22px", borderRadius: 12, fontSize: 14, fontWeight: 700,
      cursor: disabled ? "not-allowed" : "pointer", fontFamily: "inherit",
      transition: "all 0.15s", opacity: disabled ? 0.5 : 1,
      width: full ? "100%" : "auto", letterSpacing: 0.2, ...s
    }}>{children}</button>
  )
}

const Input = ({ label, type = "text", value, onChange, placeholder, opts, step, min, textarea }) => {
  const base = { width: "100%", padding: "11px 14px", borderRadius: 10, fontSize: 14, border: `1.5px solid ${C.bdr}`, outline: "none", fontFamily: "inherit", boxSizing: "border-box", background: "#FAFAFF", resize: textarea ? "vertical" : undefined, minHeight: textarea ? 70 : undefined }
  return (
    <div style={{ marginBottom: 14 }}>
      {label && <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: C.tm, marginBottom: 5, letterSpacing: 0.5, textTransform: "uppercase" }}>{label}</label>}
      {opts ? (
        <select value={value} onChange={e => onChange(e.target.value)} style={{ ...base, cursor: "pointer" }}>
          {opts.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
        </select>
      ) : textarea ? (
        <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={base} />
      ) : (
        <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} step={step} min={min} style={base} />
      )}
    </div>
  )
}

const Modal = ({ open, onClose, title, children }) => {
  if (!open) return null
  return (
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(26,26,46,0.45)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 }} onClick={onClose}>
      <div style={{ background: C.card, borderRadius: 20, padding: "24px 28px", maxWidth: 480, width: "100%", maxHeight: "88vh", overflowY: "auto", boxShadow: "0 24px 80px rgba(108,92,231,0.18)" }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: C.text }}>{title}</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: C.tm }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}

const ProgressBar = ({ pct, h = 8 }) => (
  <div style={{ background: C.priUL, borderRadius: h, height: h, overflow: "hidden" }}>
    <div style={{ height: "100%", width: `${Math.min(100, Math.round(pct))}%`, background: `linear-gradient(90deg, ${C.pri}, ${C.acc})`, borderRadius: h, transition: "width 0.6s ease" }} />
  </div>
)

const Donut = ({ segments, size = 120, thickness = 14 }) => {
  const r = (size - thickness) / 2
  const circ = 2 * Math.PI * r
  const total = segments.reduce((s, seg) => s + seg.v, 0) || 1
  let offset = 0
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={C.bdr} strokeWidth={thickness} />
      {segments.filter(s => s.v > 0).map((seg, i) => {
        const len = (seg.v / total) * circ
        const dash = `${len} ${circ - len}`
        const o = offset
        offset += len
        return <circle key={i} cx={size/2} cy={size/2} r={r} fill="none" stroke={seg.c} strokeWidth={thickness} strokeDasharray={dash} strokeDashoffset={-o} strokeLinecap="round" transform={`rotate(-90 ${size/2} ${size/2})`} />
      })}
    </svg>
  )
}

/* ══════════════════════ MAIN APP ══════════════════════ */
export default function LoanBookPro({ session }) {
  const userId = session.user.id
  const userEmail = session.user.email
  const { loans, loading: loansLoading, addLoan, updateLoan, deleteLoan } = useLoans(userId)
  const { payments, loading: paymentsLoading, addPayment, deletePayment } = usePayments(userId)

  const [view, setView] = useState("dashboard")
  const [selLoan, setSelLoan] = useState(null)
  const [search, setSearch] = useState("")
  const [filterSt, setFilterSt] = useState("all")
  const [filterCat, setFilterCat] = useState("all")
  const [sortBy, setSortBy] = useState("date_desc")
  const [showAdd, setShowAdd] = useState(false)
  const [showPay, setShowPay] = useState(null)
  const [editLoan, setEditLoan] = useState(null)
  const [confirmDel, setConfirmDel] = useState(null)
  const [toast, setToast] = useState(null)
  const [saving, setSaving] = useState(false)
  const [now, setNow] = useState(new Date())

  const blankForm = { name: "", phone: "", address: "", date: today(), amount: "", rate: "", interestType: "monthly", category: "Personal", notes: "", dueDate: "" }
  const [form, setForm] = useState(blankForm)
  const [payForm, setPayForm] = useState({ amount: "", date: today(), note: "" })

  const showToast = (msg, type = "success") => { setToast({ msg, type }); setTimeout(() => setToast(null), 2500) }

  useEffect(() => { const i = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(i) }, [])

  function loanDetail(loan) {
    const pr = Number(loan.amount)
    const int = calcInt(pr, Number(loan.rate), loan.date, loan.interestType)
    const due = pr + int
    const pl = (payments[loan.id] || [])
    const paid = pl.reduce((s, p) => s + Number(p.amount), 0)
    const rem = Math.max(0, due - paid)
    const isOverdue = loan.dueDate && new Date(loan.dueDate) < new Date() && rem > 0
    const st = rem <= 0 ? "closed" : isOverdue ? "overdue" : paid > 0 ? "partial" : "active"
    const pct = due > 0 ? Math.min(100, (paid / due) * 100) : 0
    const daysActive = daysBtw(loan.date, today())
    return { pr, int, due, paid, rem, st, pct, pl, isOverdue, daysActive }
  }

  const stats = useMemo(() => {
    let lent = 0, interest = 0, collected = 0, active = 0, overdue = 0, closedCount = 0
    const catMap = {}
    loans.forEach(l => {
      const d = loanDetail(l)
      lent += d.pr; interest += d.int; collected += d.paid
      if (d.st === "overdue") overdue++
      if (d.st !== "closed") active++; else closedCount++
      catMap[l.category || "Other"] = (catMap[l.category || "Other"] || 0) + d.pr
    })
    const avgRate = loans.length > 0 ? (loans.reduce((s, l) => s + Number(l.rate), 0) / loans.length) : 0
    return { lent, interest, collected, outstanding: lent + interest - collected, active, overdue, closedCount, catMap, avgRate, total: loans.length }
  }, [loans, payments, now])

  const filtered = useMemo(() => {
    let arr = loans.filter(l => {
      const q = search.toLowerCase()
      const matchS = l.name.toLowerCase().includes(q) || (l.phone || "").includes(q)
      const st = loanDetail(l).st
      return (filterSt === "all" || st === filterSt) && (filterCat === "all" || l.category === filterCat) && matchS
    })
    arr.sort((a, b) => {
      if (sortBy === "date_desc") return new Date(b.date) - new Date(a.date)
      if (sortBy === "date_asc") return new Date(a.date) - new Date(b.date)
      if (sortBy === "amount_desc") return Number(b.amount) - Number(a.amount)
      if (sortBy === "amount_asc") return Number(a.amount) - Number(b.amount)
      if (sortBy === "name") return a.name.localeCompare(b.name)
      return 0
    })
    return arr
  }, [loans, search, filterSt, filterCat, sortBy, payments, now])

  async function handleAddLoan() {
    if (!form.name || !form.amount || !form.rate) return
    setSaving(true)
    const result = await addLoan(form)
    setSaving(false)
    if (result) { setForm(blankForm); setShowAdd(false); showToast(`Loan for ${form.name} added!`) }
  }

  async function handleEditLoan() {
    if (!form.name || !form.amount || !form.rate || !editLoan) return
    setSaving(true)
    const ok = await updateLoan(editLoan.id, form)
    setSaving(false)
    if (ok) { setEditLoan(null); setForm(blankForm); setSelLoan(null); showToast("Loan updated!") }
  }

  async function handleAddPayment() {
    if (!payForm.amount || !showPay) return
    setSaving(true)
    const ok = await addPayment(showPay, payForm)
    setSaving(false)
    if (ok) { setPayForm({ amount: "", date: today(), note: "" }); setShowPay(null); showToast("Payment recorded!") }
  }

  async function handleDeleteLoan(lid) {
    setSaving(true)
    const ok = await deleteLoan(lid)
    setSaving(false)
    if (ok) { if (selLoan?.id === lid) setSelLoan(null); setConfirmDel(null); showToast("Loan deleted", "red") }
  }

  async function handleDeletePayment(pid) {
    const ok = await deletePayment(pid)
    if (ok) showToast("Payment removed", "red")
  }

  function exportCSV() {
    const header = "Name,Phone,Category,Date,Due Date,Amount,Rate,Type,Interest,Paid,Remaining,Status\n"
    const rows = loans.map(l => {
      const d = loanDetail(l)
      return [l.name, l.phone, l.category, l.date, l.dueDate || "", l.amount, l.rate + "% " + l.interestType, "", Math.round(d.int), Math.round(d.paid), Math.round(d.rem), d.st].join(",")
    }).join("\n")
    const blob = new Blob([header + rows], { type: "text/csv" })
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob)
    a.download = `loanbook_export_${today()}.csv`; a.click()
    showToast("CSV exported!")
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
  }

  const loading = loansLoading || paymentsLoading

  const navItems = [
    { id: "dashboard", icon: "📊", label: "Dashboard" },
    { id: "loans", icon: "📋", label: "Loans" },
    { id: "analytics", icon: "📈", label: "Analytics" },
  ]

  if (loading) return (
    <div style={{ fontFamily: "'Nunito', sans-serif", display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: C.bg }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>💰</div>
        <div style={{ color: C.tm, fontSize: 15, fontWeight: 600 }}>Loading your loans...</div>
      </div>
    </div>
  )

  return (
    <div style={{ fontFamily: "'Nunito', 'Segoe UI', sans-serif", background: C.bg, minHeight: "100vh", color: C.text }}>
      {/* Toast */}
      {toast && (
        <div style={{ position: "fixed", top: 20, right: 20, zIndex: 2000, background: toast.type === "red" ? C.red : C.grn, color: "#fff", padding: "12px 20px", borderRadius: 12, fontWeight: 700, fontSize: 13, boxShadow: "0 8px 30px rgba(0,0,0,0.15)" }}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ background: `linear-gradient(135deg, ${C.pri} 0%, ${C.priD} 40%, ${C.warm} 100%)`, padding: "18px 20px", color: "#fff" }}>
        <div style={{ maxWidth: 960, margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900, display: "flex", alignItems: "center", gap: 8 }}>
              💰 LoanBook <span style={{ fontSize: 11, background: "rgba(255,255,255,0.25)", padding: "2px 8px", borderRadius: 6, fontWeight: 700 }}>PRO</span>
            </h1>
            <p style={{ margin: "3px 0 0", fontSize: 12, opacity: 0.85 }}>{userEmail}</p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Btn onClick={exportCSV} v="ghost" s={{ background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.3)", color: "#fff", padding: "8px 14px", fontSize: 12 }}>📥 Export</Btn>
            <Btn onClick={() => { setForm(blankForm); setShowAdd(true) }} s={{ background: "rgba(255,255,255,0.25)", padding: "8px 16px", fontSize: 12 }}>+ New Loan</Btn>
            <Btn onClick={handleSignOut} v="ghost" s={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)", color: "#fff", padding: "8px 14px", fontSize: 12 }}>Logout</Btn>
          </div>
        </div>
      </div>

      {/* Nav */}
      <div style={{ maxWidth: 960, margin: "0 auto", padding: "0 20px" }}>
        <div style={{ display: "flex", gap: 3, marginTop: 14, background: C.card, borderRadius: 12, padding: 3, border: `1px solid ${C.bdr}`, overflowX: "auto" }}>
          {navItems.map(t => (
            <button key={t.id} onClick={() => { setView(t.id); setSelLoan(null) }} style={{
              flex: "1 0 auto", padding: "9px 14px", borderRadius: 9, border: "none",
              background: (!selLoan && view === t.id) ? C.pri : "transparent",
              color: (!selLoan && view === t.id) ? "#fff" : C.tm,
              fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit"
            }}>{t.icon} {t.label}</button>
          ))}
        </div>
      </div>

      <div style={{ maxWidth: 960, margin: "0 auto", padding: "16px 20px 40px" }}>

        {/* ═══ DASHBOARD ═══ */}
        {view === "dashboard" && !selLoan && (
          <>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 20 }}>
              <Stat icon="💸" label="Total Lent" value={cur(stats.lent)} sub={`${stats.total} loans`} accent={C.pri} />
              <Stat icon="📈" label="Interest Earned" value={cur(stats.interest)} sub={`Avg ${stats.avgRate.toFixed(1)}%`} accent={C.acc} />
              <Stat icon="✅" label="Collected" value={cur(stats.collected)} sub={`${stats.closedCount} closed`} accent={C.grn} />
              <Stat icon="🔥" label="Outstanding" value={cur(stats.outstanding)} sub={`${stats.active} active`} accent={C.warm} />
            </div>

            {/* Collection vs Outstanding donut */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
              <div style={{ background: C.card, borderRadius: 16, border: `1px solid ${C.bdr}`, padding: 20 }}>
                <h3 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 800 }}>Portfolio breakdown</h3>
                {Object.keys(stats.catMap).length === 0 ? <div style={{ textAlign: "center", padding: 20, color: C.tm, fontSize: 13 }}>No data yet</div> : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {Object.entries(stats.catMap).sort((a, b) => b[1] - a[1]).map(([cat, val]) => (
                      <div key={cat}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                          <span style={{ fontWeight: 700, color: C.tm }}>{cat}</span>
                          <span style={{ fontWeight: 800 }}>{cur(val)}</span>
                        </div>
                        <ProgressBar pct={(val / stats.lent) * 100} h={6} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div style={{ background: C.card, borderRadius: 16, border: `1px solid ${C.bdr}`, padding: 20 }}>
                <h3 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 800 }}>Collection overview</h3>
                <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
                  <Donut segments={[{ v: stats.collected, c: C.grn }, { v: stats.outstanding, c: C.warm }]} size={90} thickness={10} />
                </div>
                <div style={{ display: "flex", justifyContent: "center", gap: 16, fontSize: 12 }}>
                  <span><span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: C.grn, marginRight: 4 }} />Collected</span>
                  <span><span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: C.warm, marginRight: 4 }} />Outstanding</span>
                </div>
              </div>
            </div>

            {/* Recent loans */}
            <div style={{ background: C.card, borderRadius: 16, border: `1px solid ${C.bdr}`, padding: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800 }}>Recent loans</h3>
                <button onClick={() => setView("loans")} style={{ background: "none", border: "none", color: C.pri, fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>View all →</button>
              </div>
              {loans.length === 0 ? (
                <div style={{ textAlign: "center", padding: "40px 20px", color: C.tm }}>
                  <div style={{ fontSize: 48, marginBottom: 12 }}>📭</div>
                  <p style={{ fontSize: 15 }}>No loans yet. Add your first loan!</p>
                </div>
              ) : loans.slice(0, 5).map(l => { const d = loanDetail(l); return (
                <div key={l.id} onClick={() => setSelLoan(l)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 14px", borderRadius: 12, border: `1px solid ${C.bdr}`, cursor: "pointer", marginBottom: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <Avatar name={l.name} size={38} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{l.name}</div>
                      <div style={{ fontSize: 11, color: C.tm }}>{fmtD(l.date)} · {l.rate}% {l.interestType}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 800, fontSize: 14, color: C.priD }}>{cur(d.rem)}</div>
                    <StatusBadge s={d.st} />
                  </div>
                </div>
              ) })}
            </div>
          </>
        )}

        {/* ═══ LOANS LIST ═══ */}
        {view === "loans" && !selLoan && (
          <>
            <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
              <input type="text" placeholder="🔍 Search..." value={search} onChange={e => setSearch(e.target.value)}
                style={{ flex: "1 1 200px", padding: "10px 14px", borderRadius: 10, border: `1.5px solid ${C.bdr}`, fontSize: 14, fontFamily: "inherit", outline: "none", background: C.card }} />
              <select value={filterSt} onChange={e => setFilterSt(e.target.value)} style={{ padding: "10px 12px", borderRadius: 10, border: `1.5px solid ${C.bdr}`, fontSize: 13, fontFamily: "inherit", background: C.card, fontWeight: 600 }}>
                <option value="all">All Status</option>
                <option value="active">Active</option><option value="partial">Partial</option>
                <option value="overdue">Overdue</option><option value="closed">Closed</option>
              </select>
              <select value={filterCat} onChange={e => setFilterCat(e.target.value)} style={{ padding: "10px 12px", borderRadius: 10, border: `1.5px solid ${C.bdr}`, fontSize: 13, fontFamily: "inherit", background: C.card, fontWeight: 600 }}>
                <option value="all">All Categories</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ padding: "10px 12px", borderRadius: 10, border: `1.5px solid ${C.bdr}`, fontSize: 13, fontFamily: "inherit", background: C.card, fontWeight: 600 }}>
                <option value="date_desc">Newest</option><option value="date_asc">Oldest</option>
                <option value="amount_desc">Highest</option><option value="amount_asc">Lowest</option>
                <option value="name">Name</option>
              </select>
            </div>

            {filtered.length === 0 ? <div style={{ textAlign: "center", padding: 60, color: C.tm, fontSize: 15 }}>No loans found</div> : filtered.map(l => { const d = loanDetail(l); return (
              <div key={l.id} onClick={() => setSelLoan(l)} style={{ background: C.card, borderRadius: 14, border: `1px solid ${d.isOverdue ? "#FFCCCC" : C.bdr}`, padding: "16px 18px", cursor: "pointer", marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <Avatar name={l.name} size={42} />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 15 }}>{l.name}</div>
                      <div style={{ fontSize: 11, color: C.tm }}>{l.phone || ""} · {fmtD(l.date)}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}><Badge bg={C.priUL} color={C.priD}>{l.category}</Badge><StatusBadge s={d.st} /></div>
                </div>
                <div style={{ display: "flex", gap: 16, marginBottom: 10, flexWrap: "wrap" }}>
                  <div><span style={{ fontSize: 11, color: C.tm }}>Principal</span><div style={{ fontWeight: 800, fontSize: 14 }}>{cur(d.pr)}</div></div>
                  <div><span style={{ fontSize: 11, color: C.tm }}>Interest</span><div style={{ fontWeight: 800, fontSize: 14, color: C.accD }}>{cur(d.int)}</div></div>
                  <div><span style={{ fontSize: 11, color: C.tm }}>Remaining</span><div style={{ fontWeight: 800, fontSize: 14, color: d.isOverdue ? C.redD : C.warmD }}>{cur(d.rem)}</div></div>
                </div>
                <ProgressBar pct={d.pct} h={6} />
                <div style={{ textAlign: "right", fontSize: 11, color: C.tm, marginTop: 3 }}>{Math.round(d.pct)}% collected</div>
              </div>
            ) })}
          </>
        )}

        {/* ═══ ANALYTICS ═══ */}
        {view === "analytics" && !selLoan && (
          <>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
              <Stat icon="📊" label="Avg Rate" value={`${stats.avgRate.toFixed(1)}%`} accent={C.acc} />
              <Stat icon="💰" label="Profit" value={cur(stats.interest)} accent={C.grn} />
              <Stat icon="📋" label="Active / Total" value={`${stats.active} / ${stats.total}`} accent={C.pri} />
              <Stat icon="⚠️" label="Overdue" value={stats.overdue.toString()} accent={C.red} />
            </div>
            <div style={{ background: C.card, borderRadius: 16, border: `1px solid ${C.bdr}`, padding: 20 }}>
              <h3 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 800 }}>Top borrowers</h3>
              {[...loans].sort((a, b) => Number(b.amount) - Number(a.amount)).slice(0, 5).map((l, i) => { const d = loanDetail(l); return (
                <div key={l.id} onClick={() => setSelLoan(l)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10, background: "#FAFAFF", cursor: "pointer", border: `1px solid ${C.bdr}`, marginBottom: 8 }}>
                  <div style={{ width: 24, height: 24, borderRadius: 8, background: i < 3 ? C.orgL : C.priUL, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, color: i < 3 ? C.orgD : C.priD }}>{i + 1}</div>
                  <Avatar name={l.name} size={32} />
                  <div style={{ flex: 1, fontWeight: 700, fontSize: 13 }}>{l.name}</div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 800, fontSize: 13 }}>{cur(d.pr)}</div>
                    <div style={{ fontSize: 11, color: C.tm }}>Owes {cur(d.rem)}</div>
                  </div>
                </div>
              ) })}
            </div>
          </>
        )}

        {/* ═══ LOAN DETAIL ═══ */}
        {selLoan && (() => {
          const d = loanDetail(selLoan)
          return (
            <div>
              <button onClick={() => setSelLoan(null)} style={{ background: "none", border: "none", color: C.pri, fontSize: 13, fontWeight: 700, cursor: "pointer", marginBottom: 14, fontFamily: "inherit", padding: 0 }}>← Back</button>
              <div style={{ background: C.card, borderRadius: 18, border: `1px solid ${C.bdr}`, padding: 22, marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18, flexWrap: "wrap", gap: 10 }}>
                  <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    <Avatar name={selLoan.name} size={50} />
                    <div>
                      <h2 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>{selLoan.name}</h2>
                      <div style={{ fontSize: 12, color: C.tm }}>{selLoan.phone || "No phone"}{selLoan.address ? ` · ${selLoan.address}` : ""}</div>
                      <div style={{ display: "flex", gap: 6, marginTop: 4 }}><Badge bg={C.priUL} color={C.priD}>{selLoan.category}</Badge><StatusBadge s={d.st} /></div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <Btn v="soft" onClick={() => { setForm({ name: selLoan.name, phone: selLoan.phone, address: selLoan.address || "", date: selLoan.date, amount: String(selLoan.amount), rate: String(selLoan.rate), interestType: selLoan.interestType, category: selLoan.category, notes: selLoan.notes, dueDate: selLoan.dueDate || "" }); setEditLoan(selLoan) }} s={{ padding: "7px 12px", fontSize: 12 }}>✏️ Edit</Btn>
                    <Btn v="red" onClick={() => setConfirmDel(selLoan.id)} s={{ padding: "7px 12px", fontSize: 12 }}>🗑️</Btn>
                  </div>
                </div>

                {selLoan.notes && <div style={{ background: C.orgL, borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 12, color: C.orgD, fontWeight: 600 }}>📝 {selLoan.notes}</div>}

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 8, marginBottom: 16 }}>
                  {[["Principal", cur(d.pr), C.priUL, C.priD], [`Interest (${selLoan.rate}% ${selLoan.interestType})`, cur(d.int), C.accL, C.accD], ["Remaining", cur(d.rem), C.warmL, C.warmD], ["Paid", cur(d.paid), C.grnL, C.grnD]].map(([l, val, bg, c]) => (
                    <div key={l} style={{ background: bg, borderRadius: 10, padding: "10px 12px" }}>
                      <div style={{ fontSize: 10, color: c, fontWeight: 700 }}>{l}</div>
                      <div style={{ fontSize: 17, fontWeight: 800, color: c }}>{val}</div>
                    </div>
                  ))}
                </div>

                <div style={{ marginBottom: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: C.tm }}>Collection progress</span>
                    <span style={{ fontSize: 12, fontWeight: 800, color: C.pri }}>{Math.round(d.pct)}%</span>
                  </div>
                  <ProgressBar pct={d.pct} h={10} />
                </div>

                <Btn full onClick={() => { setPayForm({ amount: "", date: today(), note: "" }); setShowPay(selLoan.id) }} v="acc">+ Record payment</Btn>
              </div>

              {/* Payment history */}
              <div style={{ background: C.card, borderRadius: 18, border: `1px solid ${C.bdr}`, padding: 22 }}>
                <h3 style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 800 }}>Payment history ({d.pl.length})</h3>
                {d.pl.length === 0 ? <div style={{ textAlign: "center", padding: 30, color: C.tm }}>No payments yet</div> : (
                  [...d.pl].reverse().map((p, i) => {
                    const runningTotal = d.pl.slice(0, d.pl.length - i).reduce((s, x) => s + Number(x.amount), 0)
                    return (
                      <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "11px 14px", borderRadius: 10, background: "#F8FFF8", border: "1px solid #E8F5E9", marginBottom: 8 }}>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 14, color: C.grnD }}>{cur(p.amount)}</div>
                          <div style={{ fontSize: 11, color: C.tm }}>{fmtD(p.date)}{p.note ? ` · ${p.note}` : ""}</div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ fontSize: 11, color: C.tm }}>Total: {cur(runningTotal)}</span>
                          <button onClick={() => handleDeletePayment(p.id)} style={{ background: C.redL, border: "none", borderRadius: 6, width: 28, height: 28, cursor: "pointer", fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center" }}>🗑️</button>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )
        })()}
      </div>

      {/* ═══ MODALS ═══ */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add new loan">
        <Input label="Borrower name" value={form.name} onChange={v => setForm({ ...form, name: v })} placeholder="Full name" />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <Input label="Phone" value={form.phone} onChange={v => setForm({ ...form, phone: v })} placeholder="Optional" />
          <Input label="Category" value={form.category} onChange={v => setForm({ ...form, category: v })} opts={CATEGORIES.map(c => ({ v: c, l: c }))} />
        </div>
        <Input label="Address" value={form.address} onChange={v => setForm({ ...form, address: v })} placeholder="Optional" />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <Input label="Loan date" type="date" value={form.date} onChange={v => setForm({ ...form, date: v })} />
          <Input label="Due date" type="date" value={form.dueDate} onChange={v => setForm({ ...form, dueDate: v })} />
        </div>
        <Input label="Amount (₹)" type="number" value={form.amount} onChange={v => setForm({ ...form, amount: v })} placeholder="e.g. 50000" min="0" />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <Input label="Interest rate (%)" type="number" value={form.rate} onChange={v => setForm({ ...form, rate: v })} step="0.1" min="0" />
          <Input label="Type" value={form.interestType} onChange={v => setForm({ ...form, interestType: v })} opts={INT_TYPES} />
        </div>
        <Input label="Notes" value={form.notes} onChange={v => setForm({ ...form, notes: v })} textarea />
        <Btn full onClick={handleAddLoan} disabled={!form.name || !form.amount || !form.rate || saving}>{saving ? "Saving..." : "Add loan"}</Btn>
      </Modal>

      <Modal open={!!editLoan} onClose={() => setEditLoan(null)} title="Edit loan">
        <Input label="Name" value={form.name} onChange={v => setForm({ ...form, name: v })} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <Input label="Phone" value={form.phone} onChange={v => setForm({ ...form, phone: v })} />
          <Input label="Category" value={form.category} onChange={v => setForm({ ...form, category: v })} opts={CATEGORIES.map(c => ({ v: c, l: c }))} />
        </div>
        <Input label="Address" value={form.address} onChange={v => setForm({ ...form, address: v })} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <Input label="Loan date" type="date" value={form.date} onChange={v => setForm({ ...form, date: v })} />
          <Input label="Due date" type="date" value={form.dueDate} onChange={v => setForm({ ...form, dueDate: v })} />
        </div>
        <Input label="Amount (₹)" type="number" value={form.amount} onChange={v => setForm({ ...form, amount: v })} min="0" />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <Input label="Rate (%)" type="number" value={form.rate} onChange={v => setForm({ ...form, rate: v })} step="0.1" />
          <Input label="Type" value={form.interestType} onChange={v => setForm({ ...form, interestType: v })} opts={INT_TYPES} />
        </div>
        <Input label="Notes" value={form.notes} onChange={v => setForm({ ...form, notes: v })} textarea />
        <Btn full onClick={handleEditLoan} disabled={!form.name || !form.amount || !form.rate || saving}>{saving ? "Saving..." : "Save changes"}</Btn>
      </Modal>

      <Modal open={!!showPay} onClose={() => setShowPay(null)} title="Record payment">
        <Input label="Amount (₹)" type="number" value={payForm.amount} onChange={v => setPayForm({ ...payForm, amount: v })} placeholder="e.g. 5000" min="0" />
        <Input label="Date" type="date" value={payForm.date} onChange={v => setPayForm({ ...payForm, date: v })} />
        <Input label="Note" value={payForm.note} onChange={v => setPayForm({ ...payForm, note: v })} placeholder="Optional" />
        <Btn full v="acc" onClick={handleAddPayment} disabled={!payForm.amount || saving}>{saving ? "Saving..." : "Record payment"}</Btn>
      </Modal>

      {confirmDel && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(26,26,46,0.5)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1100, padding: 16 }}>
          <div style={{ background: C.card, borderRadius: 20, padding: "28px 32px", maxWidth: 360, width: "100%", textAlign: "center" }}>
            <div style={{ fontSize: 40, marginBottom: 10 }}>⚠️</div>
            <h3 style={{ margin: "0 0 8px", fontSize: 17, fontWeight: 800 }}>Delete this loan?</h3>
            <p style={{ margin: "0 0 20px", fontSize: 13, color: C.tm }}>This will permanently remove this loan and all payment records.</p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
              <Btn v="ghost" onClick={() => setConfirmDel(null)}>Cancel</Btn>
              <Btn v="red" onClick={() => handleDeleteLoan(confirmDel)} disabled={saving}>{saving ? "..." : "Delete"}</Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
