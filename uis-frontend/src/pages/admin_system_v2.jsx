import { useState, useCallback, useRef, useEffect } from "react";

/* ── MOCK DATA (원서접수 / 사정) ── */
const MOCK_APPLICANTS_RAW=[
  {id:1,exam_no:"2026000001",name:"김서연",department:"간호학과",apply_status:"SUBMITTED",violence_code:"없음",absence_days:0},
  {id:2,exam_no:"2026000002",name:"이준호",department:"의학과(의예과)",apply_status:"SUBMITTED",violence_code:"없음",absence_days:0},
  {id:3,exam_no:"2026000003",name:"박지민",department:"AI·소프트웨어",apply_status:"SUBMITTED",violence_code:"없음",absence_days:2},
  {id:4,exam_no:"2026000004",name:"최유진",department:"경영학과",apply_status:"SUBMITTED",violence_code:"없음",absence_days:0},
  {id:5,exam_no:"2026000005",name:"정민준",department:"간호학과",apply_status:"SUBMITTED",violence_code:"없음",absence_days:1},
  {id:6,exam_no:"2026000006",name:"한소희",department:"AI·소프트웨어",apply_status:"SUBMITTED",violence_code:"없음",absence_days:0},
  {id:7,exam_no:"2026000007",name:"오세훈",department:"경영학과",apply_status:"SUBMITTED",violence_code:"없음",absence_days:0},
  {id:8,exam_no:"2026000008",name:"윤나은",department:"의학과(의예과)",apply_status:"SUBMITTED",violence_code:"없음",absence_days:0},
  {id:9,exam_no:"2026000009",name:"임재원",department:"간호학과",apply_status:"SUBMITTED",violence_code:"없음",absence_days:3},
  {id:10,exam_no:"2026000010",name:"강민서",department:"AI·소프트웨어",apply_status:"SUBMITTED",violence_code:"없음",absence_days:0},
  {id:11,exam_no:"2026000011",name:"신동현",department:"경영학과",apply_status:"SUBMITTED",violence_code:"없음",absence_days:1},
  {id:12,exam_no:"2026000012",name:"장수빈",department:"의학과(의예과)",apply_status:"SUBMITTED",violence_code:"없음",absence_days:0},
];
const MOCK_SAJUNG_ROWS=[
  {exam_no:"2026000001",name:"김서연",dept:"간호학과",adm_type:"수시2차모집",jeon_type:"학생부교과",avg_grade:1.82,total_score:342.5,dept_rank:1,pass_status:"PASS",reserve_no:null,final_yn:"Y"},
  {exam_no:"2026000002",name:"이준호",dept:"의학과(의예과)",adm_type:"수시2차모집",jeon_type:"학생부교과",avg_grade:1.21,total_score:398.0,dept_rank:1,pass_status:"PASS",reserve_no:null,final_yn:"Y"},
  {exam_no:"2026000003",name:"박지민",dept:"AI·소프트웨어",adm_type:"수시2차모집",jeon_type:"학생부교과",avg_grade:2.14,total_score:318.0,dept_rank:1,pass_status:"PASS",reserve_no:null,final_yn:"Y"},
  {exam_no:"2026000004",name:"최유진",dept:"경영학과",adm_type:"수시2차모집",jeon_type:"학생부교과",avg_grade:2.45,total_score:305.5,dept_rank:1,pass_status:"PASS",reserve_no:null,final_yn:"Y"},
  {exam_no:"2026000005",name:"정민준",dept:"간호학과",adm_type:"수시2차모집",jeon_type:"학생부교과",avg_grade:2.91,total_score:298.0,dept_rank:2,pass_status:"PASS",reserve_no:null,final_yn:"Y"},
  {exam_no:"2026000009",name:"임재원",dept:"간호학과",adm_type:"수시2차모집",jeon_type:"학생부교과",avg_grade:3.82,total_score:265.0,dept_rank:3,pass_status:"RESERVE",reserve_no:1,final_yn:"N"},
  {exam_no:"2026000010",name:"강민서",dept:"AI·소프트웨어",adm_type:"수시2차모집",jeon_type:"학생부교과",avg_grade:4.12,total_score:252.0,dept_rank:3,pass_status:"RESERVE",reserve_no:1,final_yn:"N"},
  {exam_no:"2026000013",name:"류현우",dept:"간호학과",adm_type:"수시2차모집",jeon_type:"학생부교과",avg_grade:5.21,total_score:198.0,dept_rank:4,pass_status:"FAIL",reserve_no:null,final_yn:"N"},
];

const BASE=import.meta.env?.VITE_API_URL||"http://localhost:8000/api/v1";
async function api(method,path,opts={}){const token=localStorage.getItem("uis_token");const url=new URL(BASE+path);if(opts.params)Object.entries(opts.params).forEach(([k,v])=>v!=null&&url.searchParams.set(k,String(v)));const headers=token?{Authorization:`Bearer ${token}`}:{};if(opts.json)headers["Content-Type"]="application/json";const res=await fetch(url.toString(),{method,headers,body:opts.json?JSON.stringify(opts.json):undefined});if(!res.ok){const e=await res.json().catch(()=>({}));throw new Error(e.detail||`HTTP ${res.status}`);}if(res.status===204)return null;return res.json();}
function useLoad(fn,deps=[]){const[data,setData]=useState(null);const[loading,setLoading]=useState(false);const[error,setError]=useState(null);const run=useCallback(async()=>{setLoading(true);setError(null);try{setData(await fn());}catch(e){setError(e.message);}finally{setLoading(false);}},deps);useEffect(()=>{run();},[run]);return{data,loading,error,refetch:run,setData};}

/* ════════════════════════════════════════════════════════════
   입학관리시스템 — 모던 리디자인
   Refined Precision: 다크 사이드바 + 클린 콘텐츠 + 정밀한 타이포
   ════════════════════════════════════════════════════════════ */

const T = {
  // 사이드바
  sideBase:   "#0f172a",
  sideSub:    "#1e293b",
  sideHov:    "#1e293b",
  sideActive: "#1d4ed8",
  sideText:   "#94a3b8",
  sideTextHi: "#f1f5f9",
  sideAccent: "#3b82f6",
  sideBorder: "#1e293b",

  // 콘텐츠
  bg:         "#f8fafc",
  white:      "#ffffff",
  border:     "#e2e8f0",
  borderM:    "#cbd5e1",
  text:       "#0f172a",
  textSub:    "#475569",
  textMuted:  "#94a3b8",

  // 액션
  blue:       "#2563eb",
  blueHov:    "#1d4ed8",
  blueLight:  "#eff6ff",
  blueBorder: "#bfdbfe",
  green:      "#16a34a",
  greenL:     "#f0fdf4",
  red:        "#dc2626",
  redL:       "#fef2f2",
  yellow:     "#d97706",
  yelL:       "#fffbeb",
  slate:      "#64748b",
  slateL:     "#f8fafc",

  // 테이블
  thBg:       "#f1f5f9",
  rowHov:     "#f8fafc",
  rowSel:     "#eff6ff",
  rowSelBord: "#bfdbfe",
};

/* ─────────────────── 기본 컴포넌트 ─────────────────── */

const css = String.raw;

function GlobalStyle() {
  return (
    <style>{css`
      @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;600;700&display=swap');
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { font-family: 'Noto Sans KR', -apple-system, sans-serif; }
      ::-webkit-scrollbar { width: 5px; height: 5px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
      ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      input, select, textarea { font-family: 'Noto Sans KR', sans-serif; }
      @keyframes fadeSlide { from { opacity:0; transform:translateY(4px); } to { opacity:1; transform:translateY(0); } }
      @keyframes shimmer { from { background-position: -200% 0; } to { background-position: 200% 0; } }
    `}</style>
  );
}

// 뱃지
function Badge({ children, variant = "default" }) {
  const variants = {
    default: { bg: T.border,   color: T.textSub },
    blue:    { bg: T.blueLight,color: T.blue    },
    green:   { bg: T.greenL,   color: T.green   },
    red:     { bg: T.redL,     color: T.red     },
    yellow:  { bg: T.yelL,     color: T.yellow  },
  };
  const v = variants[variant];
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", padding: "1px 8px",
      borderRadius: 20, fontSize: 11, fontWeight: 600,
      background: v.bg, color: v.color, whiteSpace: "nowrap",
    }}>{children}</span>
  );
}

// 버튼
function Btn({ children, onClick, variant = "ghost", size = "sm", disabled, icon }) {
  const v = {
    primary: { bg: T.blue,     color: "#fff",    border: T.blueHov,  hov: T.blueHov  },
    ghost:   { bg: T.white,    color: T.textSub, border: T.border,   hov: T.bg       },
    danger:  { bg: T.redL,     color: T.red,     border: "#fecaca",  hov: "#fee2e2"  },
    success: { bg: T.greenL,   color: T.green,   border: "#bbf7d0",  hov: "#dcfce7"  },
    subtle:  { bg: "transparent",color:T.textSub,border:"transparent",hov: T.border  },
  };
  const s = { sm: { h: 30, px: "0 12px", fs: 12 }, md: { h: 34, px: "0 16px", fs: 13 } };
  const sv = v[variant]; const ss = s[size];
  const [hov, setHov] = useState(false);
  return (
    <button onClick={onClick} disabled={disabled}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{
        height: ss.h, padding: ss.px, fontSize: ss.fs, fontWeight: 600,
        background: hov ? sv.hov : sv.bg, color: sv.color,
        border: `1px solid ${sv.border}`, borderRadius: 7,
        cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1,
        display: "inline-flex", alignItems: "center", gap: 5,
        transition: "all 0.12s", whiteSpace: "nowrap",
        fontFamily: "inherit",
      }}
    >{icon && <span style={{ fontSize: 13 }}>{icon}</span>}{children}</button>
  );
}

// 인풋
function Input({ value, onChange, placeholder, width, type = "text", disabled, small, onKeyDown }) {
  const [focused, setFocused] = useState(false);
  return (
    <input type={type} value={value ?? ""} onChange={onChange}
      placeholder={placeholder} disabled={disabled} onKeyDown={onKeyDown}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={{
        width: width || "100%", height: small ? 28 : 32,
        padding: "0 10px", fontSize: 12, borderRadius: 6,
        border: `1px solid ${focused ? T.blue : T.border}`,
        background: disabled ? T.bg : T.white, color: T.text, outline: "none",
        transition: "border-color 0.12s", fontFamily: "inherit",
        boxShadow: focused ? `0 0 0 3px ${T.blueLight}` : "none",
      }}
    />
  );
}

// 셀렉트
function Select({ value, onChange, options, width, disabled, small }) {
  const [focused, setFocused] = useState(false);
  return (
    <select value={value ?? ""} onChange={onChange} disabled={disabled}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={{
        width: width || "100%", height: small ? 28 : 32,
        padding: "0 8px", fontSize: 12, borderRadius: 6,
        border: `1px solid ${focused ? T.blue : T.border}`,
        background: disabled ? T.bg : T.white, color: T.text, outline: "none",
        cursor: "pointer", fontFamily: "inherit",
        boxShadow: focused ? `0 0 0 3px ${T.blueLight}` : "none",
        transition: "border-color 0.12s",
      }}
    >
      {options.map(o => <option key={o.v ?? o} value={o.v ?? o}>{o.l ?? o}</option>)}
    </select>
  );
}

// 폼 필드 (라벨 + 입력)
function Field({ label, required, children, horizontal }) {
  if (horizontal) return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
      <label style={{ fontSize: 12, fontWeight: 500, color: T.textSub, minWidth: 100, textAlign: "right", flexShrink: 0 }}>
        {required && <span style={{ color: T.red, marginRight: 2 }}>*</span>}{label}
      </label>
      <div style={{ flex: 1 }}>{children}</div>
    </div>
  );
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: T.textSub, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.04em" }}>
        {required && <span style={{ color: T.red, marginRight: 3 }}>*</span>}{label}
      </label>
      {children}
    </div>
  );
}

// 섹션 타이틀
function SectionTitle({ children, code, actions }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, paddingBottom: 12, borderBottom: `1px solid ${T.border}` }}>
      <div style={{ width: 3, height: 18, background: T.blue, borderRadius: 2 }}/>
      <h2 style={{ fontSize: 15, fontWeight: 700, color: T.text }}>{children}</h2>
      {code && <span style={{ fontSize: 11, color: T.textMuted, fontFamily: "monospace", background: T.bg, padding: "1px 6px", borderRadius: 4, border: `1px solid ${T.border}` }}>{code}</span>}
      {actions && <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>{actions}</div>}
    </div>
  );
}

// 검색 패널
function SearchPanel({ children }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap",
      padding: "10px 14px", background: T.bg,
      border: `1px solid ${T.border}`, borderRadius: 8,
      marginBottom: 14,
    }}>{children}</div>
  );
}

// 데이터 그리드
function DataGrid({ cols, rows, selRow, onSelect, maxHeight = 260 }) {
  return (
    <div style={{ border: `1px solid ${T.border}`, borderRadius: 8, overflow: "hidden" }}>
      <div style={{ overflowX: "auto", maxHeight }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead>
            <tr>
              {cols.map((c, i) => (
                <th key={i} style={{
                  padding: "8px 12px", background: T.thBg,
                  borderBottom: `1px solid ${T.borderM}`,
                  color: T.textSub, fontWeight: 600, fontSize: 11,
                  textAlign: c.align || "center", whiteSpace: "nowrap",
                  width: c.w, position: "sticky", top: 0, zIndex: 1,
                  textTransform: "uppercase", letterSpacing: "0.04em",
                }}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={cols.length} style={{ padding: "32px", textAlign: "center", color: T.textMuted, fontSize: 12 }}>
                  <div style={{ fontSize: 24, marginBottom: 6 }}>📋</div>
                  조회된 데이터가 없습니다
                </td>
              </tr>
            ) : rows.map((row, ri) => (
              <tr key={ri} onClick={() => onSelect?.(row, ri)}
                style={{
                  background: selRow === ri ? T.rowSel : ri % 2 === 0 ? T.white : T.slateL,
                  borderBottom: selRow === ri ? `1px solid ${T.rowSelBord}` : `1px solid ${T.border}`,
                  cursor: onSelect ? "pointer" : "default",
                  transition: "background 0.08s",
                }}
                onMouseEnter={e => { if (selRow !== ri) e.currentTarget.style.background = T.rowHov; }}
                onMouseLeave={e => { e.currentTarget.style.background = selRow === ri ? T.rowSel : ri % 2 === 0 ? T.white : T.slateL; }}
              >
                {cols.map((c, ci) => (
                  <td key={ci} style={{
                    padding: "7px 12px", color: T.text,
                    textAlign: c.align || "center", whiteSpace: c.wrap ? "normal" : "nowrap",
                    fontSize: 12,
                  }}>
                    {c.render ? c.render(row, ri) : row[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > 0 && (
        <div style={{ padding: "6px 12px", background: T.bg, borderTop: `1px solid ${T.border}`, fontSize: 11, color: T.textMuted, display: "flex", justifyContent: "space-between" }}>
          <span>총 <strong style={{ color: T.text }}>{rows.length}</strong>건</span>
          {selRow !== null && selRow !== undefined && <span>선택: {selRow + 1}행</span>}
        </div>
      )}
    </div>
  );
}

// 디테일 패널 래퍼
function DetailPanel({ title, actions, children }) {
  return (
    <div style={{ marginTop: 16, border: `1px solid ${T.border}`, borderRadius: 8, overflow: "hidden" }}>
      <div style={{ padding: "10px 16px", background: T.thBg, borderBottom: `1px solid ${T.border}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: T.text }}>{title}</span>
        <div style={{ display: "flex", gap: 6 }}>{actions}</div>
      </div>
      <div style={{ padding: 16, background: T.white }}>{children}</div>
    </div>
  );
}

/* ─────────────────── 화면 모듈 ─────────────────── */

// 1. 시스템입시학년도관리
function ScreenSysYear({ school, setSchool, year: yearProp="2026", admType: admTypeProp="수시2차모집" }) {
  const _school = school || { year: yearProp, admType: admTypeProp };
  const [form, setForm] = useState({ year: _school.year, admType: _school.admType });
  const [saved, setSaved] = useState(false);
  const admTypes = ["수시1차모집","수시2차모집","정시가군","정시나군","정시다군","추가모집","편입학(2차)","편입학(4차)"];

  return (
    <div style={{ maxWidth: 560, animation: "fadeSlide 0.2s ease" }}>
      <SectionTitle code="isgj100900CR" actions={
        <>
          <Btn icon="💾" variant="primary" onClick={() => { if(setSchool) setSchool(p=>({...p,...form})); setSaved(true); setTimeout(()=>setSaved(false),2000); }}>저장</Btn>
        </>
      }>시스템입시학년도관리</SectionTitle>

      {saved && (
        <div style={{ display:"flex", alignItems:"center", gap:8, padding:"10px 14px", background:T.greenL, border:`1px solid #bbf7d0`, borderRadius:8, marginBottom:14, fontSize:12, color:T.green, fontWeight:600 }}>
          ✓ 저장되었습니다.
        </div>
      )}

      <div style={{ background:T.white, border:`1px solid ${T.border}`, borderRadius:10, padding:"20px 24px" }}>
        <Field label="학년도" required horizontal>
          <div style={{ display:"flex", alignItems:"center", gap:6 }}>
            <Input value={form.year} onChange={e=>setForm({...form,year:e.target.value})} width={80} type="number"/>
            <span style={{ fontSize:12, color:T.textMuted }}>학년도</span>
          </div>
        </Field>
        <Field label="모집구분" required horizontal>
          <Select value={form.admType} onChange={e=>setForm({...form,admType:e.target.value})} options={admTypes} width={200}/>
        </Field>
      </div>

      <div style={{ marginTop:14, padding:"12px 16px", background:T.blueLight, border:`1px solid ${T.blueBorder}`, borderRadius:8, fontSize:12, color:T.blue, lineHeight:2 }}>
        <div style={{ fontWeight:700, marginBottom:4 }}>안내</div>
        <div>· 입학시스템 전반에 걸쳐 기본 학년도, 모집구분 값을 설정한 데이터로 기본 설정됩니다.</div>
        <div>· 설정한 값은 각종 관리 및 조회 프로그램에 설정된 기본 값으로 보여집니다.</div>
        <div>· 업무담당자별로 모집구분을 별도로 설정 저장할 수 있습니다.</div>
      </div>
    </div>
  );
}

// 2. 학교기본정보관리 (화이트레이블 핵심)
function ScreenSchoolInfo({ school, setSchool, planId }) {
  const _defSchool = { name:"", nameEn:"", logoText:"UIS", adminName:"", themeColor:"blue" };
  const [form, setForm] = useState({..._defSchool, ...(school||{})});
  const [saved, setSaved] = useState(false);
  const themes = [
    {v:"blue",  l:"블루 (기본)"},
    {v:"indigo",l:"인디고"},
    {v:"emerald",l:"에메랄드"},
    {v:"rose",  l:"로즈"},
    {v:"slate", l:"슬레이트"},
  ];

  return (
    <div style={{ maxWidth: 640, animation: "fadeSlide 0.2s ease" }}>
      <SectionTitle code="isgj100100CR" actions={
        <Btn icon="💾" variant="primary" onClick={() => { if(setSchool) setSchool(p=>({...p,...form})); setSaved(true); setTimeout(()=>setSaved(false),2000); }}>저장</Btn>
      }>학교기본정보관리</SectionTitle>

      {saved && (
        <div style={{ display:"flex", alignItems:"center", gap:8, padding:"10px 14px", background:T.greenL, border:`1px solid #bbf7d0`, borderRadius:8, marginBottom:14, fontSize:12, color:T.green, fontWeight:600 }}>
          ✓ 저장되었습니다. 상단 헤더에 즉시 반영됩니다.
        </div>
      )}

      <div style={{ background:T.white, border:`1px solid ${T.border}`, borderRadius:10, padding:"20px 24px" }}>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"0 24px" }}>
          <Field label="학교명 (국문)" required horizontal>
            <Input value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>
          </Field>
          <Field label="학교명 (영문)" required horizontal>
            <Input value={form.nameEn} onChange={e=>setForm({...form,nameEn:e.target.value})}/>
          </Field>
          <Field label="로고 텍스트" horizontal>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <Input value={form.logoText} onChange={e=>setForm({...form,logoText:e.target.value})} width={80}/>
              <div style={{ width:36, height:36, background:T.blue, borderRadius:7, display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:800, color:"#fff" }}>
                {form.logoText||"UIS"}
              </div>
              <span style={{ fontSize:11, color:T.textMuted }}>3~4자 권장</span>
            </div>
          </Field>
          <Field label="관리자명" horizontal>
            <Input value={form.adminName} onChange={e=>setForm({...form,adminName:e.target.value})}/>
          </Field>
          <Field label="컬러 테마" horizontal>
            <Select value={form.themeColor||"blue"} onChange={e=>setForm({...form,themeColor:e.target.value})} options={themes} width={180}/>
          </Field>
        </div>
      </div>

      <div style={{ marginTop:14, padding:"12px 16px", background:"#f8fafc", border:`1px solid ${T.border}`, borderRadius:8, fontSize:11, color:T.textMuted, lineHeight:1.9 }}>
        ※ 학교기본정보는 시스템 전체 헤더, 출력물, 증명서 등에 반영됩니다.<br/>
        ※ 로고 이미지 파일은 별도 업로드 기능을 통해 등록하세요. (권장: 180×40px PNG)
      </div>
    </div>
  );
}

// 3. 입학원서접수관리
function ScreenApplicants({ year, admType, planId=1 }) {
  const [search, setSearch] = useState({ year, admType, jeonType:"전체", dept:"전체", name:"", examNo:"", page:1, size:50 });
  const [selRow, setSelRow] = useState(null);
  const [detailMode, setDetailMode] = useState("view");
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [units, setUnits] = useState([]);

  const { data: apiData, loading, error, refetch } = useLoad(
    () => api("GET", `/admission/plans/${planId}/applicants`, {
      params: { page: search.page, size: search.size,
                name: search.name || undefined,
                dept: search.dept !== "전체" ? search.dept : undefined }
    }),
    [planId, JSON.stringify(search)]
  );
  const SAMPLE = (apiData?.items && apiData.items.length > 0)
    ? apiData.items.map((a,i) => ({
        no: (search.page-1)*search.size + i + 1,
        year, dept: a.department || "—",
        examNo: a.exam_no, name: a.name,
        ssn: "개인정보 암호화",
        inner: "정원내", jeon: "학생부교과", sub: "일반전형",
        status: a.apply_status === "SUBMITTED" ? "접수" : a.apply_status,
        id: a.id, violence_code: a.violence_code, absence_days: a.absence_days,
      }))
    : MOCK_APPLICANTS_RAW.map((a,i)=>({
        no:i+1, year, dept:a.department, examNo:a.exam_no, name:a.name,
        ssn:"개인정보 암호화", inner:"정원내", jeon:"학생부교과", sub:"일반전형",
        status:"접수", id:a.id, violence_code:a.violence_code, absence_days:a.absence_days,
      }));
  const totalCount = (apiData?.total > 0) ? apiData.total : MOCK_APPLICANTS_RAW.length;

  useEffect(() => {
    api("GET", `/admission/plans/${planId}/units`).then(r => setUnits(r || [])).catch(() => {});
  }, [planId]);

  const handleSave = async () => {
    setSaving(true);
    try {
      if (form.id) {
        await api("PUT", `/admission/plans/${planId}/applicants/${form.id}`, {
          json: { unit_id: form.unit_id, violence_code: Number(form.violence_code)||0, absence_days: Number(form.absence_days)||0 }
        });
      } else {
        await api("POST", `/admission/plans/${planId}/applicants`, {
          json: { exam_no: form.examNo, name: form.name, unit_id: form.unit_id, violence_code: 0, absence_days: 0, source_type: "MANUAL" }
        });
      }
      refetch(); setDetailMode("view");
    } catch(e) { alert("저장 오류: " + e.message); }
    finally { setSaving(false); }
  };
  const handleDelete = async () => {
    if (!form.id || !confirm("삭제하시겠습니까?")) return;
    try { await api("DELETE", `/admission/plans/${planId}/applicants/${form.id}`); refetch(); setForm({}); setSelRow(null); }
    catch(e) { alert("삭제 오류: " + e.message); }
  };
  const downloadExcel = () => {
    const token = localStorage.getItem("uis_token");
    window.open(`${BASE}/admission/plans/${planId}/applicants/export?token=${token}`, "_blank");
  };

  const cols = [
    { key:"no",      label:"No",       w:44 },
    { key:"year",    label:"학년도",   w:60 },
    { key:"examNo",  label:"수험번호", w:110, align:"left" },
    { key:"name",    label:"성명",     w:72 },
    { key:"ssn",     label:"주민번호", w:130, align:"left" },
    { key:"sex",     label:"성별",     w:44 },
    { key:"inner",   label:"정원구분", w:72 },
    { key:"dept",    label:"모집단위", w:130, align:"left" },
    { key:"jeon",    label:"전형유형", w:90, align:"left" },
    { key:"sub",     label:"세부전형", w:110, align:"left" },
    { key:"high",    label:"출신고교", w:90, align:"left" },
    { key:"region",  label:"지역",     w:54 },
    { key:"status",  label:"상태",     w:60,
      render: row => <Badge variant={row.status==="접수"?"blue":"green"}>{row.status}</Badge> },
  ];

  const depts = ["전체","간호학과","의학과(의예과)","경찰학부","AI·소프트웨어융합","자율전공학부"];
  const jeonTypes = ["전체","학생부교과","학생부종합","실기/실적"];
  const admTypes = ["수시2차모집","수시1차모집","정시가군","편입학(4차)"];

  return (
    <div style={{ animation:"fadeSlide 0.2s ease" }}>
      <SectionTitle code="isws100100CR" actions={
        <div style={{ display:"flex", gap:6 }}>
          <Btn icon="🔍" onClick={refetch} ld={loading}>조회</Btn>
          <Btn icon="+" variant="primary" onClick={()=>{setForm({});setDetailMode("new");setSelRow(null);}}>신규</Btn>
          <Btn icon="↺" onClick={()=>setSearch({year,admType,jeonType:"전체",dept:"전체",name:"",examNo:"",page:1,size:50})}>초기화</Btn>
          <Btn icon="📊" variant="success" onClick={downloadExcel}>엑셀 다운</Btn>
        </div>
      }>입학원서접수관리</SectionTitle>

      <SearchPanel>
        <span style={{ fontSize:11, color:T.textSub, fontWeight:600 }}>학년도</span>
        <Input value={search.year} onChange={e=>setSearch({...search,year:e.target.value})} width={64} type="number" small/>
        <span style={{ fontSize:11, color:T.textSub, fontWeight:600 }}>모집구분</span>
        <Select value={search.admType} onChange={e=>setSearch({...search,admType:e.target.value})} options={admTypes} width={140} small/>
        <span style={{ fontSize:11, color:T.textSub, fontWeight:600 }}>전형유형</span>
        <Select value={search.jeonType} onChange={e=>setSearch({...search,jeonType:e.target.value})} options={jeonTypes} width={120} small/>
        <span style={{ fontSize:11, color:T.textSub, fontWeight:600 }}>모집단위</span>
        <Select value={search.dept} onChange={e=>setSearch({...search,dept:e.target.value})} options={depts} width={160} small/>
        <div style={{ width:1, height:18, background:T.border, margin:"0 2px" }}/>
        <span style={{ fontSize:11, color:T.textSub, fontWeight:600 }}>수험번호</span>
        <Input value={search.examNo} onChange={e=>setSearch({...search,examNo:e.target.value})} width={110} placeholder="수험번호 입력" small/>
        <span style={{ fontSize:11, color:T.textSub, fontWeight:600 }}>성명</span>
        <Input value={search.name} onChange={e=>setSearch({...search,name:e.target.value})} width={90} placeholder="성명 입력" small/>
      </SearchPanel>

      {error && <div style={{padding:"8px 14px",background:"#fef2f2",border:"1px solid #fecaca",borderRadius:7,fontSize:12,color:"#dc2626",marginBottom:10}}>⚠ {error}</div>}
      <div style={{fontSize:11,color:"#94a3b8",marginBottom:6}}>총 <strong style={{color:"#0f172a"}}>{totalCount.toLocaleString()}</strong>건</div>
      <DataGrid cols={cols} rows={SAMPLE} selRow={selRow}
        onSelect={(row,i)=>{ setSelRow(i); setForm({...row}); setDetailMode("view"); }}
        loading={loading}
      />
      {totalCount > search.size && (
        <div style={{display:"flex",gap:4,justifyContent:"center",marginTop:8}}>
          {[...Array(Math.min(Math.ceil(totalCount/search.size),10))].map((_,i)=>(
            <button key={i} onClick={()=>setSearch({...search,page:i+1})} style={{width:28,height:28,borderRadius:5,border:`1px solid ${search.page===i+1?"#2563eb":"#e2e8f0"}`,background:search.page===i+1?"#2563eb":"#fff",color:search.page===i+1?"#fff":"#64748b",fontSize:11,cursor:"pointer"}}>{i+1}</button>
          ))}
        </div>
      )}

      <DetailPanel title="상세내역 — 지원자 인적사항"
        actions={
          <>
            <Btn icon="+" variant="primary" size="sm" onClick={()=>{setForm({});setDetailMode("new");setSelRow(null);}}>신규</Btn>
            <Btn icon="💾" size="sm" onClick={handleSave} ld={saving}>저장</Btn>
            <Btn icon="🗑" variant="danger" size="sm" onClick={handleDelete}>삭제</Btn>
          </>
        }
      >
        <div style={{ fontSize:11, color:T.blue, marginBottom:14, fontWeight:600 }}>
          ※ 외국고 출신자 학생은 외국고 출신자 국가를 선택하셔야 합니다.
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:"0 28px" }}>
          {/* 좌 */}
          <div>
            <Field label="수험번호" required horizontal>
              <Input value={form.examNo||""} onChange={e=>setForm({...form,examNo:e.target.value})}/>
            </Field>
            <Field label="출신고교" horizontal>
              <div style={{ display:"flex", gap:4 }}>
                <Input value={form.high||""} onChange={e=>setForm({...form,high:e.target.value})}/>
                <Btn icon="🔍" size="sm"/>
              </div>
            </Field>
            <Field label="수능번호" horizontal>
              <Input value={form.suneung||""} onChange={e=>setForm({...form,suneung:e.target.value})}/>
            </Field>
          </div>
          {/* 중 */}
          <div>
            <Field label="성명(한글)" required horizontal>
              <Input value={form.name||""} onChange={e=>setForm({...form,name:e.target.value})}/>
            </Field>
            <Field label="졸업구분" horizontal>
              <Select value={form.grad||"선택"} onChange={e=>setForm({...form,grad:e.target.value})}
                options={["선택","졸업","재학(예정)","검정고시"]}/>
            </Field>
            <Field label="검정고시 제공동의" horizontal>
              <Input value={form.gumjung||""} onChange={e=>setForm({...form,gumjung:e.target.value})}/>
            </Field>
          </div>
          {/* 우 */}
          <div>
            <Field label="주민등록번호" required horizontal>
              <div style={{ display:"flex", alignItems:"center", gap:4 }}>
                <Input value={form.ssn1||""} onChange={e=>setForm({...form,ssn1:e.target.value})} width={90}/>
                <span style={{ color:T.textMuted }}>-</span>
                <Input value={form.ssn2||""} onChange={e=>setForm({...form,ssn2:e.target.value})} type="password" width={90}/>
              </div>
            </Field>
            <Field label="졸업(예정)일자" horizontal>
              <Input value={form.gradDate||""} onChange={e=>setForm({...form,gradDate:e.target.value})} placeholder="YYYY-MM-DD"/>
            </Field>
            <Field label="외국고 출신 국가" horizontal>
              <Select value={form.foreignCountry||"선택"} onChange={e=>setForm({...form,foreignCountry:e.target.value})}
                options={["선택","해당없음","미국","중국","일본","기타"]}/>
            </Field>
          </div>
        </div>

        {/* 지원/전형 구분 */}
        <div style={{ marginTop:16, paddingTop:14, borderTop:`1px solid ${T.border}` }}>
          <div style={{ fontSize:11, fontWeight:700, color:T.textSub, marginBottom:10, textTransform:"uppercase", letterSpacing:"0.05em" }}>지원 / 전형 구분</div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:"0 28px" }}>
            <Field label="전형유형" required horizontal>
              <Select value={form.jeon||"전체"} onChange={e=>setForm({...form,jeon:e.target.value})}
                options={["전체","학생부교과","학생부종합","실기/실적"]}/>
            </Field>
            <Field label="세부전형" required horizontal>
              <Select value={form.sub||"선택"} onChange={e=>setForm({...form,sub:e.target.value})}
                options={["선택","일반전형","지역인재전형","기회균형전형","농어촌전형"]}/>
            </Field>
            <Field label="모집단위" required horizontal>
              <Select value={form.dept||"선택"} onChange={e=>setForm({...form,dept:e.target.value})} options={depts}/>
            </Field>
          </div>
        </div>
      </DetailPanel>
    </div>
  );
}

// 4. 사정대장(확정용)
function ScreenSajung({ year, admType }) {
  const [search, setSearch] = useState({ year, admType, jeon:"전체", dept:"전체", include1:true });
  const [selRow, setSelRow] = useState(null);
  const [queried, setQueried] = useState(false);

  const SAMPLE = queried ? [
    { no:1, examNo:"2026000001", name:"김서연",  dept:"간호학과",   jeon:"학생부교과", sub:"일반전형",    rank:1, score:952.5, grade:1.85, pass:"합격", status:"확정" },
    { no:2, examNo:"2026000002", name:"이준혁",  dept:"간호학과",   jeon:"학생부교과", sub:"일반전형",    rank:2, score:948.0, grade:1.92, pass:"합격", status:"확정" },
    { no:3, examNo:"2026000004", name:"최수빈",  dept:"경찰학부",   jeon:"학생부교과", sub:"일반전형",    rank:1, score:971.0, grade:1.65, pass:"합격", status:"확정" },
    { no:4, examNo:"2026000003", name:"박지민",  dept:"의학과(의예과)",jeon:"학생부교과",sub:"지역인재전형",rank:1, score:997.5, grade:1.12, pass:"합격", status:"확정" },
    { no:5, examNo:"2026000005", name:"정민준",  dept:"AI·소프트웨어",jeon:"학생부종합",sub:"일반전형",    rank:1, score:null,  grade:null, pass:"합격", status:"확정" },
  ] : [];

  const cols = [
    { key:"no",     label:"No",       w:44 },
    { key:"examNo", label:"수험번호", w:110, align:"left" },
    { key:"name",   label:"성명",     w:72 },
    { key:"dept",   label:"모집단위", w:140, align:"left" },
    { key:"jeon",   label:"전형명",   w:100, align:"left" },
    { key:"sub",    label:"세부전형", w:110, align:"left" },
    { key:"rank",   label:"순위",     w:54,
      render: row => row.rank ? <strong style={{ color:T.blue }}>{row.rank}</strong> : "-" },
    { key:"score",  label:"전형총점", w:80,
      render: row => row.score ? <strong style={{ color:T.text }}>{row.score}</strong> : <span style={{ color:T.textMuted }}>서류평가</span> },
    { key:"grade",  label:"평균등급", w:70,
      render: row => row.grade ? row.grade.toFixed(2) : "-" },
    { key:"pass",   label:"합격구분", w:72,
      render: row => <Badge variant={row.pass==="합격"?"green":"red"}>{row.pass}</Badge> },
    { key:"status", label:"처리상태", w:72,
      render: row => <Badge variant="blue">{row.status}</Badge> },
  ];

  const depts = ["전체","간호학과","의학과(의예과)","경찰학부","AI·소프트웨어융합","자율전공학부"];
  const jeonTypes = ["전체","학생부교과","학생부종합","실기/실적"];
  const admTypes = ["수시2차모집","수시1차모집","정시가군","편입학(4차)"];

  return (
    <div style={{ animation:"fadeSlide 0.2s ease" }}>
      <SectionTitle code="issj300300PR" actions={
        <div style={{ display:"flex", gap:6 }}>
          <Btn icon="🔍" variant="primary" onClick={()=>setQueried(true)}>조회</Btn>
          <Btn icon="↺" onClick={()=>{setQueried(false);setSelRow(null);}}>초기화</Btn>
          <Btn icon="🖨" disabled={!queried}>출력</Btn>
          <Btn icon="📊" variant="success" disabled={!queried}>엑셀</Btn>
        </div>
      }>사정대장 (확정용)</SectionTitle>

      <SearchPanel>
        <span style={{ fontSize:11, color:T.textSub, fontWeight:600 }}>학년도</span>
        <Input value={search.year} onChange={e=>setSearch({...search,year:e.target.value})} width={64} type="number" small/>
        <span style={{ fontSize:11, color:T.textSub, fontWeight:600 }}>모집구분</span>
        <Select value={search.admType} onChange={e=>setSearch({...search,admType:e.target.value})} options={admTypes} width={140} small/>
        <span style={{ fontSize:11, color:T.textSub, fontWeight:600 }}>전형유형</span>
        <Select value={search.jeon} onChange={e=>setSearch({...search,jeon:e.target.value})} options={jeonTypes} width={120} small/>
        <span style={{ fontSize:11, color:T.textSub, fontWeight:600 }}>모집단위</span>
        <Select value={search.dept} onChange={e=>setSearch({...search,dept:e.target.value})} options={depts} width={160} small/>
        <label style={{ display:"flex", alignItems:"center", gap:5, fontSize:11, color:T.textSub, cursor:"pointer", marginLeft:4 }}>
          <input type="checkbox" checked={search.include1} onChange={e=>setSearch({...search,include1:e.target.checked})} style={{ accentColor:T.blue }}/>
          <span>1단계불합격자 미포함</span>
        </label>
      </SearchPanel>

      <DataGrid cols={cols} rows={SAMPLE} selRow={selRow} onSelect={(_,i)=>setSelRow(i)} maxHeight={320}/>

      {!queried && (
        <div style={{ textAlign:"center", padding:"40px 0", color:T.textMuted, fontSize:13 }}>
          <div style={{ fontSize:32, marginBottom:8 }}>🔍</div>
          검색 조건을 선택하고 <strong style={{ color:T.blue }}>조회</strong> 버튼을 클릭하세요
        </div>
      )}
    </div>
  );
}

// 5. 사용자관리
function ScreenUser() {
  const [selRow, setSelRow] = useState(null);
  const [search, setSearch] = useState({ name:"", role:"전체" });
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  const { data: apiData, loading, refetch } = useLoad(() => api("GET", "/auth/users"), []);
  const ROLE_KR = { SUPER_ADMIN:"슈퍼관리자", ADMIN:"일반관리자", SCHOOL_ADMIN:"학교관리자", STAFF:"담당자" };
  const rawUsers = apiData || [];
  const users = rawUsers
    .filter(u => !search.name || u.name.includes(search.name))
    .filter(u => search.role === "전체" || (ROLE_KR[u.role]||u.role) === search.role)
    .map((u,i) => ({
      no: i+1, id: u.username, uid: u.id, name: u.name,
      role: ROLE_KR[u.role] || u.role,
      roleRaw: u.role,
      dept: "입학처",
      use: u.is_active ? "사용" : "미사용",
      login: u.created_at ? u.created_at.slice(0,10) : "-",
    }));

  const handleSave = async () => {
    setSaving(true);
    try {
      if (form.uid) {
        await api("PUT", `/auth/users/${form.uid}`, { json: {
          name: form.name, role: form.roleRaw||"STAFF",
          is_active: form.use === "사용",
          password: form.pw || undefined,
        }});
      } else {
        if (!form.id || !form.pw) { alert("아이디와 비밀번호를 입력하세요"); return; }
        await api("POST", "/auth/users", { json: {
          username: form.id, name: form.name,
          password: form.pw, role: form.roleRaw||"STAFF", is_active: true,
        }});
      }
      refetch(); setForm({});
    } catch(e) { alert("저장 오류: " + e.message); }
    finally { setSaving(false); }
  };
  const handleDelete = async () => {
    if (!form.uid || !confirm("삭제하시겠습니까?")) return;
    try { await api("DELETE", `/auth/users/${form.uid}`); refetch(); setForm({}); }
    catch(e) { alert("삭제 오류: " + e.message); }
  };

  const cols = [
    { key:"no",    label:"No",     w:44 },
    { key:"id",    label:"아이디", w:100, align:"left" },
    { key:"name",  label:"성명",   w:72 },
    { key:"role",  label:"권한",   w:100,
      render: r => <Badge variant={r.role==="슈퍼관리자"?"blue":r.role==="입학사정관"?"yellow":"default"}>{r.role}</Badge> },
    { key:"dept",  label:"부서",   w:90 },
    { key:"use",   label:"사용여부",w:70,
      render: r => <Badge variant={r.use==="사용"?"green":"red"}>{r.use}</Badge> },
    { key:"login", label:"최근접속",w:150, align:"left" },
  ];

  return (
    <div style={{ animation:"fadeSlide 0.2s ease" }}>
      <SectionTitle code="isgj100400CR" actions={
        <div style={{ display:"flex", gap:6 }}>
          <Btn icon="+" variant="primary" onClick={()=>setForm({})}>신규</Btn>
        </div>
      }>사용자관리</SectionTitle>

      <SearchPanel>
        <span style={{ fontSize:11, color:T.textSub, fontWeight:600 }}>성명</span>
        <Input value={search.name} onChange={e=>setSearch({...search,name:e.target.value})} width={100} placeholder="검색" small/>
        <span style={{ fontSize:11, color:T.textSub, fontWeight:600 }}>권한</span>
        <Select value={search.role} onChange={e=>setSearch({...search,role:e.target.value})}
          options={["전체","슈퍼관리자","일반관리자","입학사정관","조회전용"]} width={130} small/>
        <Btn icon="🔍">조회</Btn>
      </SearchPanel>

      <DataGrid cols={cols} rows={users} selRow={selRow} onSelect={(row,i)=>{ setSelRow(i); setForm({...row,pw:""}); }}/>

      {Object.keys(form).length > 0 && (
        <DetailPanel title="사용자 상세" actions={
          <>
            <Btn icon="💾" variant="primary" size="sm" onClick={handleSave} ld={saving}>저장</Btn>
            <Btn icon="🗑" variant="danger" size="sm" onClick={handleDelete}>삭제</Btn>
          </>
        }>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"0 40px", maxWidth:560 }}>
            <Field label="아이디" required horizontal><Input value={form.id||""} onChange={e=>setForm({...form,id:e.target.value})}/></Field>
            <Field label="성명" required horizontal><Input value={form.name||""} onChange={e=>setForm({...form,name:e.target.value})}/></Field>
            <Field label="비밀번호" horizontal><Input value={form.pw||""} onChange={e=>setForm({...form,pw:e.target.value})} type="password" placeholder="변경 시에만 입력"/></Field>
            <Field label="부서" horizontal><Input value={form.dept||""} onChange={e=>setForm({...form,dept:e.target.value})}/></Field>
            <Field label="권한" horizontal>
              <Select value={form.role||"일반관리자"} onChange={e=>setForm({...form,role:e.target.value})}
                options={[{v:"SUPER_ADMIN",l:"슈퍼관리자"},{v:"ADMIN",l:"일반관리자"},{v:"SCHOOL_ADMIN",l:"학교관리자"},{v:"STAFF",l:"담당자"}]} value={form.roleRaw||"STAFF"} onChange={e=>setForm({...form,roleRaw:e.target.value})}/>
            </Field>
            <Field label="사용여부" horizontal>
              <Select value={form.use||"사용"} onChange={e=>setForm({...form,use:e.target.value})} options={["사용","미사용"]}/>
            </Field>
          </div>
        </DetailPanel>
      )}
    </div>
  );
}

/* ─────────────────── 메뉴 구조 ─────────────────── */
const MENU = [
  { id:"system", label:"시스템기준관리", icon:"⚙",
    groups: [
      { label:"기초정보관리", items:[
        { id:"schoolInfo", label:"학교기본정보관리" },
        { id:"admBase",    label:"입시기준관리" },
      ]},
      { label:"입시기준관리", items:[
        { id:"sysYear",    label:"시스템입시학년도관리" },
      ]},
      { label:"프로그램관리", items:[
        { id:"program",    label:"프로그램관리" },
      ]},
      { label:"사용자관리", items:[
        { id:"user",       label:"사용자관리" },
      ]},
      { label:"부기정보관리", items:[] },
    ]},
  { id:"apply", label:"원서접수관리", icon:"📝",
    groups:[
      { label:"원서관리", items:[
        { id:"applicant",  label:"입학원서접수관리" },
        { id:"applyEdit",  label:"입학원서접수관리(편입)" },
        { id:"applyLoad",  label:"입학원서로드관리" },
        { id:"applyHist",  label:"입학원서수정이력" },
      ]},
      { label:"지원현황", items:[
        { id:"appStatus",  label:"지원현황" },
        { id:"dupApply",   label:"복수지원자명단" },
        { id:"regionList", label:"지원자연락명단" },
      ]},
      { label:"제출서류관리", items:[] },
      { label:"원서접수출력관리", items:[] },
    ]},
  { id:"score", label:"수능/학생부관리", icon:"📊",
    groups:[
      { label:"수능성적관리", items:[] },
      { label:"학생부관리",   items:[] },
    ]},
  { id:"jeonhyung", label:"전형관리", icon:"📋",
    groups:[
      { label:"전형기본설정", items:[
        { id:"jeonBase",   label:"전형기본설정" },
        { id:"deptMgmt",   label:"모집단위관리" },
        { id:"scoreCalc",  label:"점수산출설정" },
        { id:"tiebreak",   label:"동점자처리기준" },
      ]},
    ]},
  { id:"sajung", label:"사정합격관리", icon:"✅",
    groups:[
      { label:"사정처리관리", items:[] },
      { label:"합격자관리", items:[
        { id:"passNew",    label:"합격자사정자료(신입)" },
        { id:"passEdit",   label:"합격자사정자료(편입)" },
      ]},
      { label:"사정합격출력관리", items:[
        { id:"sajung",     label:"사정대장(확정용)" },
        { id:"sajungPrint",label:"사정대장(편입용)" },
        { id:"passList",   label:"합격불합격자명단" },
      ]},
    ]},
  { id:"regist", label:"등록관리", icon:"🗂",
    groups:[
      { label:"등록현황관리", items:[] },
      { label:"환불관리",     items:[] },
    ]},
  { id:"hakjuk", label:"학적이관관리", icon:"🎓", groups:[] },
  { id:"output", label:"출력통계관리", icon:"📈",
    groups:[
      { label:"통계관리", items:[] },
      { label:"출력관리", items:[] },
    ]},
];

// 테마 팔레트
const THEMES = {
  blue:    { primary:"#1e40af", accent:"#3b82f6", gradient:"linear-gradient(135deg,#1e3a5f,#1e40af)" },
  indigo:  { primary:"#312e81", accent:"#6366f1", gradient:"linear-gradient(135deg,#1e1b4b,#312e81)" },
  emerald: { primary:"#064e3b", accent:"#10b981", gradient:"linear-gradient(135deg,#022c22,#064e3b)" },
  rose:    { primary:"#881337", accent:"#f43f5e", gradient:"linear-gradient(135deg,#4c0519,#881337)" },
  slate:   { primary:"#1e293b", accent:"#64748b", gradient:"linear-gradient(135deg,#0f172a,#1e293b)" },
};

/* ─────────────────── 메인 앱 ─────────────────── */
export default function AdminSystem() {
  const [school, setSchool] = useState({
    name: "○○대학교", nameEn: "UNIVERSITY",
    logoText: "UIS", year: "2026", admType: "수시2차모집",
    adminName: "슈퍼관리자", themeColor: "blue",
  });
  const [activeTop, setActiveTop] = useState("system");
  const [openGroups, setOpenGroups] = useState({ "기초정보관리":true });
  const [tabs, setTabs]     = useState([{ id:"sysYear", label:"시스템입시학년도관리" }]);
  const [activeTab, setActiveTab] = useState("sysYear");
  const [sideCollapsed, setSideCollapsed] = useState(false);

  const theme = THEMES[school.themeColor || "blue"];
  const currentMenu = MENU.find(m => m.id === activeTop);

  const openTab = useCallback((id, label) => {
    setTabs(prev => prev.find(t => t.id === id) ? prev : [...prev, { id, label }]);
    setActiveTab(id);
  }, []);

  const closeTab = (id, e) => {
    e.stopPropagation();
    const idx = tabs.findIndex(t => t.id === id);
    const next = tabs.filter(t => t.id !== id);
    setTabs(next);
    if (activeTab === id && next.length) setActiveTab(next[Math.max(0, idx - 1)].id);
  };

  const renderScreen = (id) => {
    switch(id) {
      case "sysYear":    return <ScreenSysYear school={school} setSchool={setSchool}/>;
      case "schoolInfo": return <ScreenSchoolInfo school={school} setSchool={setSchool}/>;
      case "user":       return <ScreenUser/>;
      case "applicant":  return <ScreenApplicants year={school.year} admType={school.admType}/>;
      case "sajung":     return <ScreenSajung year={school.year} admType={school.admType}/>;
      default: return (
        <div style={{ padding:40, textAlign:"center", color:T.textMuted }}>
          <div style={{ fontSize:48, marginBottom:12 }}>🔧</div>
          <div style={{ fontSize:14, fontWeight:600 }}>개발 중인 화면</div>
          <div style={{ fontSize:12, marginTop:4 }}>{id}</div>
        </div>
      );
    }
  };

  return (
    <div style={{ fontFamily:"'Noto Sans KR',-apple-system,sans-serif", background:T.bg, height:"100vh", display:"flex", flexDirection:"column", overflow:"hidden" }}>
      <GlobalStyle/>

      {/* ══ 헤더 ══ */}
      <header style={{ background: theme.gradient, height:52, display:"flex", alignItems:"center", padding:"0 16px", flexShrink:0, boxShadow:"0 2px 12px rgba(0,0,0,0.25)", zIndex:100 }}>
        {/* 로고 */}
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:36, height:36, background:"rgba(255,255,255,0.18)", borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:800, color:"#fff", border:"1.5px solid rgba(255,255,255,0.35)", letterSpacing:"0.05em" }}>
            {school.logoText}
          </div>
          <div style={{ lineHeight:1.2 }}>
            <div style={{ fontSize:14, fontWeight:700, color:"#fff" }}>{school.name}</div>
            <div style={{ fontSize:9, color:"rgba(255,255,255,0.55)", letterSpacing:"0.12em" }}>{school.nameEn}</div>
          </div>
          <div style={{ width:1, height:24, background:"rgba(255,255,255,0.2)", margin:"0 12px" }}/>
          <span style={{ fontSize:15, fontWeight:600, color:"#fff", letterSpacing:"-0.01em" }}>입시관리시스템</span>
        </div>

        {/* 중앙 학년도 */}
        <div style={{ marginLeft:24, background:"rgba(255,255,255,0.12)", borderRadius:20, padding:"4px 14px", border:"1px solid rgba(255,255,255,0.2)" }}>
          <span style={{ fontSize:12, color:"rgba(255,255,255,0.9)", fontWeight:600 }}>
            {school.year}학년도 {school.admType}
          </span>
        </div>

        {/* 우측 */}
        <div style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:8 }}>
          <span style={{ fontSize:12, color:"rgba(255,255,255,0.7)" }}>
            <span style={{ color:"#fcd34d", fontWeight:700 }}>{school.adminName}</span> 님
          </span>
          {[
            { label:"입시관리시스템", active:true },
            { label:"대학홈페이지" },
            { label:"서비스신청" },
          ].map((b,i) => (
            <button key={i} style={{
              height:26, padding:"0 10px", fontSize:11, fontWeight:600,
              background: b.active ? "rgba(255,255,255,0.2)" : "transparent",
              border:"1px solid rgba(255,255,255,0.25)", color:"rgba(255,255,255,0.9)",
              borderRadius:5, cursor:"pointer",
            }}>{b.label}</button>
          ))}
          <div style={{ width:1, height:20, background:"rgba(255,255,255,0.2)", margin:"0 2px" }}/>
          <button style={{ height:26, padding:"0 10px", fontSize:11, background:"transparent", border:"1px solid rgba(255,255,255,0.2)", color:"rgba(255,255,255,0.7)", borderRadius:5, cursor:"pointer" }}>🔑 비밀번호변경</button>
          <button style={{ height:26, padding:"0 10px", fontSize:11, background:"transparent", border:"1px solid rgba(255,255,255,0.2)", color:"rgba(255,255,255,0.7)", borderRadius:5, cursor:"pointer" }}>로그아웃</button>
        </div>
      </header>

      {/* ══ 탑 메뉴 ══ */}
      <nav style={{ background:T.sideBase, display:"flex", alignItems:"center", height:40, padding:"0 4px", flexShrink:0, borderBottom:`1px solid rgba(255,255,255,0.06)` }}>
        {MENU.map(m => {
          const active = activeTop === m.id;
          return (
            <button key={m.id}
              onClick={() => { setActiveTop(m.id); setOpenGroups({}); }}
              style={{
                height:40, padding:"0 16px", fontSize:12, fontWeight: active ? 700 : 400,
                background: active ? "rgba(255,255,255,0.1)" : "transparent",
                borderBottom: active ? `2px solid ${theme.accent}` : "2px solid transparent",
                color: active ? "#fff" : T.sideText,
                border:"none", borderBottom: active ? `2px solid ${theme.accent}` : "2px solid transparent",
                cursor:"pointer", whiteSpace:"nowrap", display:"flex", alignItems:"center", gap:5,
                transition:"all 0.12s",
              }}
              onMouseEnter={e=>{ if(!active) e.currentTarget.style.color="#fff"; }}
              onMouseLeave={e=>{ if(!active) e.currentTarget.style.color=T.sideText; }}
            >
              <span style={{ fontSize:13 }}>{m.icon}</span>
              {m.label}
            </button>
          );
        })}
      </nav>

      {/* ══ 바디 ══ */}
      <div style={{ display:"flex", flex:1, overflow:"hidden" }}>

        {/* 좌측 사이드바 */}
        <aside style={{
          width: sideCollapsed ? 0 : 188,
          background: T.sideSub,
          flexShrink:0, overflowY:"auto", overflowX:"hidden",
          transition:"width 0.2s ease",
          borderRight:`1px solid rgba(255,255,255,0.05)`,
        }}>
          {/* 메뉴 헤더 */}
          <div style={{ padding:"10px 12px 6px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
            <span style={{ fontSize:10, fontWeight:700, color:"rgba(255,255,255,0.3)", textTransform:"uppercase", letterSpacing:"0.1em" }}>
              {currentMenu?.label}
            </span>
            <button onClick={()=>setSideCollapsed(true)} style={{ background:"none", border:"none", color:"rgba(255,255,255,0.25)", cursor:"pointer", fontSize:12 }}>✕</button>
          </div>

          {currentMenu?.groups.map((grp, gi) => (
            <div key={gi}>
              <div
                onClick={() => setOpenGroups(p => ({...p, [grp.label]: !p[grp.label]}))}
                style={{
                  padding:"7px 12px", fontSize:11, fontWeight:600,
                  color:"rgba(255,255,255,0.45)", background:"rgba(255,255,255,0.04)",
                  cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"space-between",
                  borderBottom:`1px solid rgba(255,255,255,0.04)`,
                  userSelect:"none",
                }}
              >
                <span>{grp.label}</span>
                <span style={{ fontSize:9, opacity:0.6 }}>{openGroups[grp.label] ? "▼" : "▶"}</span>
              </div>

              {openGroups[grp.label] && grp.items?.map((item, ii) => {
                const isActive = activeTab === item.id;
                return (
                  <div key={ii}
                    onClick={() => openTab(item.id, item.label)}
                    style={{
                      padding:"7px 12px 7px 20px", fontSize:11,
                      color: isActive ? "#fff" : "rgba(255,255,255,0.5)",
                      background: isActive ? theme.accent : "transparent",
                      cursor:"pointer", borderBottom:`1px solid rgba(255,255,255,0.03)`,
                      fontWeight: isActive ? 600 : 400, transition:"all 0.1s",
                    }}
                    onMouseEnter={e=>{ if(!isActive) e.currentTarget.style.background="rgba(255,255,255,0.06)"; e.currentTarget.style.color="rgba(255,255,255,0.85)"; }}
                    onMouseLeave={e=>{ if(!isActive) { e.currentTarget.style.background="transparent"; e.currentTarget.style.color="rgba(255,255,255,0.5)"; } }}
                  >
                    {item.label}
                  </div>
                );
              })}
            </div>
          ))}
        </aside>

        {/* 사이드바 토글 */}
        {sideCollapsed && (
          <button onClick={()=>setSideCollapsed(false)} style={{
            width:16, background:T.sideSub, border:"none", cursor:"pointer",
            color:"rgba(255,255,255,0.3)", fontSize:10, flexShrink:0,
            borderRight:`1px solid rgba(255,255,255,0.05)`,
          }}>▶</button>
        )}

        {/* 콘텐츠 */}
        <main style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden", background:T.bg }}>

          {/* 탭 바 */}
          <div style={{ display:"flex", alignItems:"flex-end", background:"#e8edf2", padding:"4px 8px 0", flexShrink:0, borderBottom:`1px solid ${T.borderM}`, overflowX:"auto", gap:2 }}>
            {tabs.map(tab => {
              const active = activeTab === tab.id;
              return (
                <div key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    display:"flex", alignItems:"center", gap:8,
                    padding:"6px 14px", fontSize:11, cursor:"pointer",
                    background: active ? T.white : "#dce1e7",
                    border:`1px solid ${active ? T.borderM : "transparent"}`,
                    borderBottom: active ? `1px solid ${T.white}` : "1px solid transparent",
                    borderRadius:"5px 5px 0 0", marginBottom:active ? -1 : 0,
                    color: active ? T.text : T.textMuted,
                    fontWeight: active ? 600 : 400,
                    whiteSpace:"nowrap", userSelect:"none",
                    transition:"background 0.1s",
                  }}
                >
                  <span>{tab.label}</span>
                  {tabs.length > 1 && (
                    <span onClick={e=>closeTab(tab.id,e)}
                      style={{ fontSize:12, color:T.textMuted, fontWeight:700, lineHeight:1, width:14, height:14, display:"flex", alignItems:"center", justifyContent:"center", borderRadius:3 }}
                      onMouseEnter={e=>{ e.currentTarget.style.background=T.border; e.currentTarget.style.color=T.red; }}
                      onMouseLeave={e=>{ e.currentTarget.style.background="transparent"; e.currentTarget.style.color=T.textMuted; }}
                    >×</span>
                  )}
                </div>
              );
            })}
          </div>

          {/* 화면 콘텐츠 */}
          <div style={{ flex:1, overflow:"auto", padding:"20px 24px" }}>
            {tabs.map(tab => (
              <div key={tab.id} style={{ display: activeTab===tab.id?"block":"none" }}>
                {renderScreen(tab.id)}
              </div>
            ))}
            {tabs.length === 0 && (
              <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", height:"100%", color:T.textMuted }}>
                <div style={{ fontSize:48, marginBottom:12 }}>👈</div>
                <div style={{ fontSize:14, fontWeight:600 }}>좌측 메뉴에서 화면을 선택하세요</div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Named exports — App_integrated에서 직접 사용
   ═══════════════════════════════════════════════════════════════ */
export { ScreenSysYear, ScreenSchoolInfo, ScreenApplicants, ScreenSajung, ScreenUser };
