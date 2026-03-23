import { useState, useEffect, useCallback, useRef } from "react";
const BASE=import.meta.env?.VITE_API_URL||"http://localhost:8000/api/v1";
async function api(method,path,opts={}){const token=localStorage.getItem("uis_token");const url=new URL(BASE+path);if(opts.params)Object.entries(opts.params).forEach(([k,v])=>v!=null&&url.searchParams.set(k,String(v)));const headers=token?{Authorization:`Bearer ${token}`}:{};if(opts.json)headers["Content-Type"]="application/json";const res=await fetch(url.toString(),{method,headers,body:opts.file||(opts.json?JSON.stringify(opts.json):undefined)});if(!res.ok){const e=await res.json().catch(()=>({}));throw new Error(e.detail||`HTTP ${res.status}`);}if(res.status===204)return null;return res.json();}
function useLoad(fn,deps=[]){const[data,setData]=useState(null);const[loading,setLoading]=useState(false);const[error,setError]=useState(null);const run=useCallback(async()=>{setLoading(true);setError(null);try{setData(await fn());}catch(e){setError(e.message);}finally{setLoading(false);}},deps);useEffect(()=>{run();},[run]);return{data,loading,error,refetch:run,setData};}
/* ════════════════════════════════════════════════════════════
   등록금 책정 + 장학금 관리 모듈
   ─ 등록금 책정: 모집단위별 / 전형별 등록금 설정
   ─ 예치금 관리: 금액 설정 및 차감
   ─ 장학금 관리: 국가장학금 / 교내장학금 / 외부장학금
   ─ 실납부액 산정: 등록금 − 예치금 − 장학금 합계
   ─ 데이터 업로드 방식 (엑셀 업로드 → 누적)
   ════════════════════════════════════════════════════════════ */

const T = {
  bg:"#f8fafc", white:"#ffffff", border:"#e2e8f0", borderM:"#cbd5e1",
  text:"#0f172a", textSub:"#475569", textMuted:"#94a3b8",
  blue:"#2563eb", blueL:"#eff6ff", blueBorder:"#bfdbfe",
  green:"#16a34a", greenL:"#f0fdf4",
  red:"#dc2626", redL:"#fef2f2",
  yellow:"#d97706", yelL:"#fffbeb",
  orange:"#ea580c", orgL:"#fff7ed",
  purple:"#7c3aed", purL:"#f5f3ff",
  teal:"#0d9488", tealL:"#f0fdfa",
  thBg:"#f1f5f9", rowSel:"#eff6ff", rowSelBord:"#bfdbfe",
};

/* ── 공용 컴포넌트 ── */
function Badge({ children, variant="default" }) {
  const v={default:{bg:"#f1f5f9",color:T.textSub},blue:{bg:T.blueL,color:T.blue},green:{bg:T.greenL,color:T.green},red:{bg:T.redL,color:T.red},yellow:{bg:T.yelL,color:T.yellow},orange:{bg:T.orgL,color:T.orange},purple:{bg:T.purL,color:T.purple},teal:{bg:T.tealL,color:T.teal}}[variant]||{bg:"#f1f5f9",color:T.textSub};
  return <span style={{display:"inline-flex",alignItems:"center",padding:"2px 9px",borderRadius:20,fontSize:11,fontWeight:600,background:v.bg,color:v.color,whiteSpace:"nowrap"}}>{children}</span>;
}
function Btn({ children, onClick, variant="ghost", size="sm", disabled, icon, full }) {
  const v={primary:{bg:T.blue,color:"#fff",border:"#1d4ed8",hov:"#1d4ed8"},ghost:{bg:T.white,color:T.textSub,border:T.border,hov:T.bg},success:{bg:T.greenL,color:T.green,border:"#bbf7d0",hov:"#dcfce7"},danger:{bg:T.redL,color:T.red,border:"#fecaca",hov:"#fee2e2"},teal:{bg:T.tealL,color:T.teal,border:"#99f6e4",hov:"#ccfbf1"}}[variant]||{bg:T.white,color:T.textSub,border:T.border,hov:T.bg};
  const [h,setH]=useState(false);
  const ss=size==="md"?{ht:34,px:"0 16px",fs:13}:{ht:30,px:"0 12px",fs:12};
  return <button onClick={onClick} disabled={disabled} onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)} style={{width:full?"100%":undefined,height:ss.ht,padding:ss.px,fontSize:ss.fs,fontWeight:600,background:h?v.hov:v.bg,color:v.color,border:`1px solid ${v.border}`,borderRadius:7,cursor:disabled?"not-allowed":"pointer",opacity:disabled?.5:1,display:"inline-flex",alignItems:"center",justifyContent:"center",gap:5,transition:"all 0.12s",whiteSpace:"nowrap",fontFamily:"inherit"}}>{icon&&<span>{icon}</span>}{children}</button>;
}
function Input({ value, onChange, placeholder, width, type="text", disabled, small, right }) {
  const [f,setF]=useState(false);
  return (
    <div style={{position:"relative",display:"inline-flex",alignItems:"center",width:width||"100%"}}>
      <input type={type} value={value??""} onChange={onChange} placeholder={placeholder} disabled={disabled}
        onFocus={()=>setF(true)} onBlur={()=>setF(false)}
        style={{width:"100%",height:small?28:32,padding:right?`0 28px 0 10px`:"0 10px",fontSize:12,borderRadius:6,border:`1px solid ${f?T.blue:T.border}`,background:disabled?T.bg:T.white,color:T.text,outline:"none",fontFamily:"inherit",boxShadow:f?`0 0 0 3px ${T.blueL}`:"none",transition:"border-color 0.12s"}}/>
      {right&&<span style={{position:"absolute",right:8,fontSize:12,color:T.textMuted,pointerEvents:"none"}}>{right}</span>}
    </div>
  );
}
function Select({ value, onChange, options, width, disabled, small }) {
  const [f,setF]=useState(false);
  return <select value={value??""} onChange={onChange} disabled={disabled} onFocus={()=>setF(true)} onBlur={()=>setF(false)} style={{width:width||"100%",height:small?28:32,padding:"0 8px",fontSize:12,borderRadius:6,border:`1px solid ${f?T.blue:T.border}`,background:disabled?T.bg:T.white,color:T.text,outline:"none",cursor:"pointer",fontFamily:"inherit",boxShadow:f?`0 0 0 3px ${T.blueL}`:"none"}}>{options.map(o=><option key={o.v??o} value={o.v??o}>{o.l??o}</option>)}</select>;
}
function SectionTitle({ children, code, actions }) {
  return <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:16,paddingBottom:12,borderBottom:`1px solid ${T.border}`}}><div style={{width:3,height:18,background:T.blue,borderRadius:2}}/><h2 style={{fontSize:15,fontWeight:700,color:T.text}}>{children}</h2>{code&&<span style={{fontSize:11,color:T.textMuted,fontFamily:"monospace",background:T.bg,padding:"1px 6px",borderRadius:4,border:`1px solid ${T.border}`}}>{code}</span>}{actions&&<div style={{marginLeft:"auto",display:"flex",gap:6}}>{actions}</div>}</div>;
}
function InfoBox({ children, variant="info" }) {
  const v={info:{bg:T.blueL,border:T.blueBorder,color:T.blue},warn:{bg:T.yelL,border:"#fde68a",color:T.yellow},success:{bg:T.greenL,border:"#bbf7d0",color:T.green},danger:{bg:T.redL,border:"#fecaca",color:T.red}}[variant];
  return <div style={{padding:"10px 14px",background:v.bg,border:`1px solid ${v.border}`,borderRadius:8,fontSize:12,color:v.color,marginBottom:14,lineHeight:1.8}}>{children}</div>;
}
function DataGrid({ cols, rows, selRow, onSelect, maxHeight=280, footer }) {
  return <div style={{border:`1px solid ${T.border}`,borderRadius:8,overflow:"hidden"}}><div style={{overflowX:"auto",maxHeight}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}><thead><tr>{cols.map((c,i)=><th key={i} style={{padding:"8px 10px",background:T.thBg,borderBottom:`1px solid ${T.borderM}`,color:T.textSub,fontWeight:600,fontSize:10,textAlign:c.align||"center",whiteSpace:"nowrap",width:c.w,position:"sticky",top:0,zIndex:1,textTransform:"uppercase",letterSpacing:"0.04em"}}>{c.label}</th>)}</tr></thead><tbody>{rows.length===0?<tr><td colSpan={cols.length} style={{padding:"28px",textAlign:"center",color:T.textMuted}}><div style={{fontSize:22,marginBottom:6}}>📋</div>데이터가 없습니다</td></tr>:rows.map((row,ri)=><tr key={ri} onClick={()=>onSelect?.(row,ri)} style={{background:selRow===ri?T.rowSel:ri%2===0?T.white:"#f8fafc",borderBottom:`1px solid ${selRow===ri?T.rowSelBord:T.border}`,cursor:onSelect?"pointer":"default"}} onMouseEnter={e=>{if(selRow!==ri)e.currentTarget.style.background="#f0f4ff";}} onMouseLeave={e=>{e.currentTarget.style.background=selRow===ri?T.rowSel:ri%2===0?T.white:"#f8fafc";}}>{cols.map((c,ci)=><td key={ci} style={{padding:"7px 10px",textAlign:c.align||"center",fontSize:12,color:T.text}}>{c.render?c.render(row,ri):row[c.key]}</td>)}</tr>)}</tbody></table></div>{footer&&<div style={{padding:"8px 12px",background:T.bg,borderTop:`1px solid ${T.border}`,fontSize:11}}>{footer}</div>}{!footer&&rows.length>0&&<div style={{padding:"5px 12px",background:T.bg,borderTop:`1px solid ${T.border}`,fontSize:11,color:T.textMuted}}>총 <strong style={{color:T.text}}>{rows.length}</strong>건</div>}</div>;
}
const won = (n) => n != null ? n.toLocaleString() + "원" : "—";
const wonS = (n, color) => n != null ? <span style={{fontFamily:"monospace",fontWeight:700,color:color||T.text}}>{n.toLocaleString()}</span> : <span style={{color:T.textMuted}}>—</span>;

/* ════════════════════════════════════════════════════════════
   1. 등록금 책정 (모집단위별)
   ════════════════════════════════════════════════════════════ */

// 기본 등록금 항목 구조
const FEE_ITEMS = ["입학금","수업료","기성회비"];

const INIT_TUITION = [
  {id:1, college:"의과대학",    dept:"의학과(의예과)", year:1, tuition:5380000, admission:500000, misc:200000, total:6080000, deposit:300000, active:"Y"},
  {id:2, college:"헬스케어융합",dept:"간호학과",        year:1, tuition:4049000, admission:500000, misc:180000, total:4729000, deposit:200000, active:"Y"},
  {id:3, college:"헬스케어융합",dept:"임상병리학과",    year:1, tuition:3820000, admission:500000, misc:150000, total:4470000, deposit:200000, active:"Y"},
  {id:4, college:"헬스케어융합",dept:"치위생학과",      year:1, tuition:3820000, admission:500000, misc:150000, total:4470000, deposit:200000, active:"Y"},
  {id:5, college:"사범대학",    dept:"국어교육과",      year:1, tuition:3397000, admission:500000, misc:120000, total:4017000, deposit:200000, active:"Y"},
  {id:6, college:"사범대학",    dept:"체육교육과",      year:1, tuition:3820000, admission:500000, misc:150000, total:4470000, deposit:200000, active:"Y"},
  {id:7, college:"트리니티",    dept:"경찰학부",        year:1, tuition:3397000, admission:500000, misc:120000, total:4017000, deposit:200000, active:"Y"},
  {id:8, college:"트리니티",    dept:"AI·소프트웨어융합",year:1,tuition:4438000, admission:500000, misc:170000, total:5108000, deposit:200000, active:"Y"},
  {id:9, college:"트리니티",    dept:"자율전공학부",    year:1, tuition:3200000, admission:500000, misc:120000, total:3820000, deposit:200000, active:"Y"},
];

export function ScreenTuitionSetup() {
  const [rows, setRows] = useState(INIT_TUITION);
  const [selRow, setSelRow] = useState(null);
  const [form, setForm] = useState({});
  const [filter, setFilter] = useState({ college:"전체" });
  const [saved, setSaved] = useState(false);

  const colleges = ["전체", ...new Set(INIT_TUITION.map(r=>r.college))];
  const filtered = filter.college==="전체" ? rows : rows.filter(r=>r.college===filter.college);

  const recalcTotal = (f) => ({
    ...f,
    total: (Number(f.tuition)||0) + (Number(f.admission)||0) + (Number(f.misc)||0)
  });

  const handleSave = () => {
    setRows(p=>p.map(r=>r.id===form.id?form:r));
    setSaved(true); setTimeout(()=>setSaved(false),2000);
  };

  const handleCopyPrev = () => {
    // 전년도 금액 복사 (실제로는 API 호출)
    alert("전년도(2025) 등록금 기준으로 복사되었습니다. 금액을 수정 후 저장하세요.");
  };

  const totalSum = filtered.reduce((a,r)=>a+r.total,0);

  const cols = [
    {key:"id",      label:"No",      w:44},
    {key:"college", label:"단과대학", w:110, align:"left"},
    {key:"dept",    label:"모집단위", w:150, align:"left", render:r=><span style={{fontWeight:500}}>{r.dept}</span>},
    {key:"year",    label:"학년",    w:44},
    {key:"admission",label:"입학금",  w:90,  render:r=>wonS(r.admission)},
    {key:"tuition", label:"수업료",  w:100,  render:r=>wonS(r.tuition)},
    {key:"misc",    label:"기성회비", w:90,  render:r=>wonS(r.misc)},
    {key:"total",   label:"등록금 합계", w:110, render:r=><strong style={{color:T.blue}}>{r.total.toLocaleString()}원</strong>},
    {key:"deposit", label:"예치금",  w:90,  render:r=>wonS(r.deposit, T.purple)},
    {key:"active",  label:"사용",    w:54,  render:r=><Badge variant={r.active==="Y"?"green":"red"}>{r.active==="Y"?"Y":"N"}</Badge>},
  ];

  return (
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="istn100100CR" actions={
        <div style={{display:"flex",gap:6}}>
          <Btn icon="📋" onClick={handleCopyPrev}>전년도 복사</Btn>
          <Btn icon="💾" variant="primary" onClick={handleSave} disabled={!form.id}>저장</Btn>
          <Btn icon="📊" variant="success">엑셀</Btn>
        </div>
      }>등록금 책정 관리</SectionTitle>

      {saved && <InfoBox variant="success">✓ 저장되었습니다.</InfoBox>}

      <div style={{display:"flex",gap:10,marginBottom:14,alignItems:"center",padding:"10px 14px",background:T.white,border:`1px solid ${T.border}`,borderRadius:8}}>
        <span style={{fontSize:11,fontWeight:600,color:T.textSub}}>단과대학</span>
        <Select value={filter.college} onChange={e=>setFilter({...filter,college:e.target.value})} options={colleges} width={160} small/>
        <div style={{marginLeft:"auto",display:"flex",gap:16,fontSize:12}}>
          <span style={{color:T.textSub}}>표시 <strong style={{color:T.text}}>{filtered.length}</strong>개 모집단위</span>
          <span style={{color:T.textSub}}>평균 등록금 <strong style={{color:T.blue}}>{filtered.length?Math.round(totalSum/filtered.length).toLocaleString():0}원</strong></span>
        </div>
      </div>

      <DataGrid cols={cols} rows={filtered} selRow={selRow}
        onSelect={(row,i)=>{setSelRow(i);setForm({...row});}}
        maxHeight={280}
        footer={
          <div style={{display:"flex",gap:20,fontSize:12}}>
            <span style={{color:T.textSub}}>총 <strong style={{color:T.text}}>{filtered.length}</strong>건</span>
          </div>
        }
      />

      {/* 상세 편집 */}
      {Object.keys(form).length>0 && (
        <div style={{marginTop:14,border:`1px solid ${T.border}`,borderRadius:8,overflow:"hidden"}}>
          <div style={{padding:"10px 16px",background:T.thBg,borderBottom:`1px solid ${T.border}`,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <span style={{fontSize:12,fontWeight:700,color:T.text}}>{form.dept} — 등록금 편집</span>
            <div style={{display:"flex",gap:6}}>
              <Btn icon="💾" variant="primary" size="sm" onClick={handleSave}>저장</Btn>
            </div>
          </div>
          <div style={{padding:16,background:T.white}}>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:16,marginBottom:16}}>
              {[
                {label:"입학금",   key:"admission", color:T.textSub},
                {label:"수업료",   key:"tuition",   color:T.blue},
                {label:"기성회비", key:"misc",       color:T.textSub},
                {label:"예치금",   key:"deposit",   color:T.purple},
              ].map((f,i)=>(
                <div key={i}>
                  <label style={{display:"block",fontSize:11,fontWeight:600,color:T.textSub,marginBottom:4,textTransform:"uppercase",letterSpacing:"0.04em"}}>{f.label}</label>
                  <Input value={form[f.key]||0} type="number" right="원"
                    onChange={e=>{const updated=recalcTotal({...form,[f.key]:Number(e.target.value)});setForm(updated);}}/>
                </div>
              ))}
            </div>
            {/* 합계 미리보기 */}
            <div style={{background:T.blueL,border:`1px solid ${T.blueBorder}`,borderRadius:8,padding:"12px 18px",display:"flex",gap:20,alignItems:"center"}}>
              <span style={{fontSize:12,color:T.blue,fontWeight:600}}>등록금 합계</span>
              <span style={{fontSize:22,fontWeight:900,color:T.blue}}>{(form.total||0).toLocaleString()}원</span>
              <div style={{width:1,height:24,background:T.blueBorder}}/>
              <span style={{fontSize:12,color:T.textSub}}>예치금 차감 후</span>
              <span style={{fontSize:18,fontWeight:700,color:T.purple}}>{((form.total||0)-(form.deposit||0)).toLocaleString()}원</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   2. 장학금 종류 관리
   ════════════════════════════════════════════════════════════ */

const SCHOLARSHIP_TYPES = {
  국가장학금: { color: T.green,  bg: T.greenL,  desc: "한국장학재단 지원 (소득분위 기반)" },
  교내장학금: { color: T.blue,   bg: T.blueL,   desc: "교내 성적우수, 특기, 생활, 동문 등" },
  외부장학금: { color: T.purple, bg: T.purL,    desc: "지자체, 기업, 재단 등 외부 지원" },
  감면:       { color: T.teal,   bg: T.tealL,   desc: "장애인, 국가유공자, 다자녀 등 등록금 감면" },
};

const INIT_SCH_TYPES = [
  {id:1,  category:"국가장학금",name:"국가장학금 I유형",   basis:"소득분위 1~8구간",    maxAmt:5200000, scope:"전체",   active:"Y"},
  {id:2,  category:"국가장학금",name:"국가장학금 II유형",  basis:"대학자체기준",         maxAmt:2000000, scope:"전체",   active:"Y"},
  {id:3,  category:"국가장학금",name:"국가근로장학금",      basis:"소득1~8구간+근로",    maxAmt:1500000, scope:"전체",   active:"Y"},
  {id:4,  category:"국가장학금",name:"지역인재장학금",      basis:"지역인재전형 합격",   maxAmt:3500000, scope:"지역인재전형", active:"Y"},
  {id:5,  category:"교내장학금",name:"성적우수 A장학",      basis:"직전학기 4.0이상",    maxAmt:null,    scope:"수업료전액", active:"Y"},
  {id:6,  category:"교내장학금",name:"성적우수 B장학",      basis:"직전학기 3.5이상",    maxAmt:null,    scope:"수업료50%", active:"Y"},
  {id:7,  category:"교내장학금",name:"입학성적우수 장학",   basis:"수시 교과 1등급",     maxAmt:null,    scope:"입학금+수업료", active:"Y"},
  {id:8,  category:"교내장학금",name:"동문자녀 장학",       basis:"졸업생 자녀",         maxAmt:500000,  scope:"전체",   active:"Y"},
  {id:9,  category:"교내장학금",name:"다자녀 가정 장학",    basis:"셋째 이상 자녀",      maxAmt:null,    scope:"입학금면제", active:"Y"},
  {id:10, category:"외부장학금",name:"강원도 인재육성 장학",basis:"강원도 소재 고교 졸업",maxAmt:2000000, scope:"전체",   active:"Y"},
  {id:11, category:"감면",       name:"국가유공자 자녀 감면",basis:"국가유공자 자녀 증명",maxAmt:null,    scope:"등록금30%감면", active:"Y"},
  {id:12, category:"감면",       name:"장애인 감면",         basis:"장애인 복지카드",     maxAmt:null,    scope:"수업료전액", active:"Y"},
];

export function ScreenScholarshipType() {
  const [rows, setRows] = useState(INIT_SCH_TYPES);
  const [selRow, setSelRow] = useState(null);
  const [form, setForm] = useState({});
  const [filterCat, setFilterCat] = useState("전체");

  const filtered = filterCat==="전체" ? rows : rows.filter(r=>r.category===filterCat);

  const cols = [
    {key:"id",       label:"No",      w:44},
    {key:"category", label:"분류",    w:90,
      render:r=>{const m=SCHOLARSHIP_TYPES[r.category];return m?<Badge variant={r.category==="국가장학금"?"green":r.category==="교내장학금"?"blue":r.category==="외부장학금"?"purple":"teal"}>{r.category}</Badge>:r.category;}},
    {key:"name",     label:"장학금명", w:180, align:"left", render:r=><span style={{fontWeight:500}}>{r.name}</span>},
    {key:"basis",    label:"지급기준", w:180, align:"left", render:r=><span style={{fontSize:11,color:T.textSub}}>{r.basis}</span>},
    {key:"maxAmt",   label:"최대지원액", w:100, render:r=>r.maxAmt?<span style={{fontFamily:"monospace"}}>{r.maxAmt.toLocaleString()}원</span>:<span style={{color:T.textMuted,fontSize:11}}>별도산정</span>},
    {key:"scope",    label:"지원범위",  w:130, align:"left", render:r=><span style={{fontSize:11,color:T.blue}}>{r.scope}</span>},
    {key:"active",   label:"사용",     w:54,  render:r=><Badge variant={r.active==="Y"?"green":"red"}>{r.active==="Y"?"Y":"N"}</Badge>},
  ];

  return (
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="istn200100CR" actions={
        <div style={{display:"flex",gap:6}}>
          <Btn icon="+" variant="primary">신규</Btn>
          <Btn icon="💾" onClick={()=>{}} disabled={!form.id}>저장</Btn>
          <Btn icon="🗑" variant="danger" disabled={!form.id}>삭제</Btn>
        </div>
      }>장학금 종류 관리</SectionTitle>

      {/* 분류별 탭 */}
      <div style={{display:"flex",gap:6,marginBottom:12}}>
        {["전체",...Object.keys(SCHOLARSHIP_TYPES)].map(cat=>{
          const m=SCHOLARSHIP_TYPES[cat];
          const cnt = cat==="전체" ? rows.length : rows.filter(r=>r.category===cat).length;
          return (
            <button key={cat} onClick={()=>setFilterCat(cat)}
              style={{padding:"5px 14px",borderRadius:20,border:`1.5px solid ${filterCat===cat?(m?.color||T.blue):T.border}`,background:filterCat===cat?(m?.bg||T.blueL):T.white,color:filterCat===cat?(m?.color||T.blue):T.textMuted,fontSize:11,fontWeight:600,cursor:"pointer"}}>
              {cat} ({cnt})
            </button>
          );
        })}
      </div>

      <DataGrid cols={cols} rows={filtered} selRow={selRow}
        onSelect={(row,i)=>{setSelRow(i);setForm({...row});}} maxHeight={300}/>

      {Object.keys(form).length>0 && (
        <div style={{marginTop:14,border:`1px solid ${T.border}`,borderRadius:8,overflow:"hidden"}}>
          <div style={{padding:"10px 16px",background:T.thBg,borderBottom:`1px solid ${T.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span style={{fontSize:12,fontWeight:700,color:T.text}}>장학금 상세 편집</span>
            <Btn icon="💾" variant="primary" size="sm">저장</Btn>
          </div>
          <div style={{padding:16,background:T.white,display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0 32px"}}>
            {[
              {label:"장학금명",   key:"name"},
              {label:"지급기준",   key:"basis"},
              {label:"최대지원액", key:"maxAmt", type:"number"},
              {label:"지원범위",   key:"scope"},
            ].map((f,i)=>(
              <div key={i} style={{marginBottom:10}}>
                <label style={{display:"block",fontSize:11,fontWeight:600,color:T.textSub,marginBottom:4,textTransform:"uppercase",letterSpacing:"0.04em"}}>{f.label}</label>
                <Input value={form[f.key]||""} onChange={e=>setForm({...form,[f.key]:e.target.value})} type={f.type||"text"} right={f.type==="number"?"원":undefined}/>
              </div>
            ))}
            <div style={{marginBottom:10}}>
              <label style={{display:"block",fontSize:11,fontWeight:600,color:T.textSub,marginBottom:4,textTransform:"uppercase",letterSpacing:"0.04em"}}>분류</label>
              <Select value={form.category||"교내장학금"} onChange={e=>setForm({...form,category:e.target.value})} options={Object.keys(SCHOLARSHIP_TYPES)}/>
            </div>
            <div style={{marginBottom:10}}>
              <label style={{display:"block",fontSize:11,fontWeight:600,color:T.textSub,marginBottom:4,textTransform:"uppercase",letterSpacing:"0.04em"}}>사용여부</label>
              <Select value={form.active||"Y"} onChange={e=>setForm({...form,active:e.target.value})} options={[{v:"Y",l:"사용"},{v:"N",l:"미사용"}]}/>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   3. 학생별 장학금 입력 (엑셀 업로드 + 수동 입력)
   ════════════════════════════════════════════════════════════ */

const INIT_STUDENT_SCH = [
  {examNo:"2026000001",name:"김서연", dept:"간호학과",       totalFee:4729000, deposit:200000, national:2600000, school:0,      external:0,      reduce:0,      final:null, status:"산정중"},
  {examNo:"2026000002",name:"이준혁", dept:"간호학과",       totalFee:4729000, deposit:200000, national:5200000, school:0,      external:0,      reduce:0,      final:null, status:"산정중"},
  {examNo:"2026000003",name:"박지민", dept:"의학과(의예과)", totalFee:6080000, deposit:300000, national:0,       school:6080000,external:0,      reduce:0,      final:null, status:"산정중"},
  {examNo:"2026000004",name:"최수빈", dept:"경찰학부",       totalFee:4017000, deposit:200000, national:1300000, school:500000, external:2000000,reduce:0,      final:null, status:"산정중"},
  {examNo:"2026000006",name:"한소희", dept:"경찰학부",       totalFee:4017000, deposit:200000, national:0,       school:0,      external:0,      reduce:1205100,final:null, status:"산정중"},
  {examNo:"2026000010",name:"백지연", dept:"의학과(의예과)", totalFee:6080000, deposit:300000, national:5200000, school:880000, external:0,      reduce:0,      final:null, status:"산정중"},
];

export function ScreenScholarshipStudent() {
  const [rows, setRows] = useState(INIT_STUDENT_SCH.map(r=>({
    ...r,
    schTotal: r.national+r.school+r.external+r.reduce,
    final: Math.max(0, r.totalFee - r.deposit - r.national - r.school - r.external - r.reduce),
  })));
  const [selRow, setSelRow] = useState(null);
  const [form, setForm] = useState({});
  const [search, setSearch] = useState({dept:"전체",name:""});
  const [uploadPhase, setUploadPhase] = useState("idle"); // idle | done
  const fileRef = useRef();

  const depts = ["전체","간호학과","의학과(의예과)","경찰학부","AI·소프트웨어융합","자율전공학부"];

  const filtered = rows.filter(r=>{
    if(search.dept!=="전체"&&!r.dept.includes(search.dept.slice(0,4)))return false;
    if(search.name&&!r.name.includes(search.name))return false;
    return true;
  });

  const calcFinal = (f) => {
    const schTotal = (Number(f.national)||0)+(Number(f.school)||0)+(Number(f.external)||0)+(Number(f.reduce)||0);
    const final = Math.max(0, (Number(f.totalFee)||0) - (Number(f.deposit)||0) - schTotal);
    return {...f, schTotal, final};
  };

  const handleSave = () => {
    const updated = calcFinal(form);
    setRows(p=>p.map(r=>r.examNo===updated.examNo?updated:r));
    setForm(updated);
  };

  const handleCalcAll = () => {
    setRows(p=>p.map(r=>calcFinal(r)));
  };

  const summaryTotalFee    = filtered.reduce((a,r)=>a+r.totalFee,0);
  const summaryTotalSch    = filtered.reduce((a,r)=>a+r.schTotal,0);
  const summaryTotalFinal  = filtered.reduce((a,r)=>a+r.final,0);

  const cols = [
    {key:"examNo",  label:"수험번호",   w:110, align:"left"},
    {key:"name",    label:"성명",       w:70},
    {key:"dept",    label:"모집단위",   w:130, align:"left"},
    {key:"totalFee",label:"등록금",     w:100, render:r=>wonS(r.totalFee, T.text)},
    {key:"deposit", label:"예치금",     w:80,  render:r=>wonS(r.deposit, T.purple)},
    {key:"national",label:"국가장학금", w:100, render:r=>r.national?wonS(r.national,T.green):<span style={{color:T.textMuted}}>—</span>},
    {key:"school",  label:"교내장학금", w:100, render:r=>r.school?wonS(r.school,T.blue):<span style={{color:T.textMuted}}>—</span>},
    {key:"external",label:"외부장학금", w:100, render:r=>r.external?wonS(r.external,T.purple):<span style={{color:T.textMuted}}>—</span>},
    {key:"reduce",  label:"감면",       w:90,  render:r=>r.reduce?wonS(r.reduce,T.teal):<span style={{color:T.textMuted}}>—</span>},
    {key:"schTotal",label:"장학금 합계", w:110, render:r=><strong style={{color:T.orange}}>{r.schTotal.toLocaleString()}원</strong>},
    {key:"final",   label:"실납부액",   w:110,
      render:r=>{
        const isOver = r.schTotal > r.totalFee;
        return (
          <div style={{textAlign:"center"}}>
            <strong style={{color:r.final===0?T.green:T.red, fontSize:13}}>{r.final.toLocaleString()}원</strong>
            {isOver&&<div style={{fontSize:10,color:T.orange}}>⚠ 초과</div>}
          </div>
        );
      }},
    {key:"status",  label:"상태",       w:70,  render:r=><Badge variant={r.status==="확정"?"green":r.status==="산정중"?"yellow":"default"}>{r.status}</Badge>},
  ];

  return (
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="istn300100CR" actions={
        <div style={{display:"flex",gap:6}}>
          <Btn icon="⚡" variant="primary" onClick={handleCalcAll}>전체 실납부액 산정</Btn>
          <Btn icon="⬆" onClick={()=>fileRef.current.click()}>국가장학금 업로드</Btn>
          <Btn icon="💾" onClick={handleSave} disabled={!form.examNo}>저장</Btn>
          <Btn icon="📊" variant="success">엑셀 다운</Btn>
          <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" style={{display:"none"}}
            onChange={()=>setUploadPhase("done")}/>
        </div>
      }>학생별 장학금 및 실납부액 산정</SectionTitle>

      <InfoBox>
        <strong>국가장학금</strong>은 한국장학재단에서 내려주는 엑셀 파일을 업로드하면 자동 반영됩니다.
        교내장학금은 장학위원회 확정 후 엑셀 업로드 또는 수동 입력하세요.
        실납부액 = 등록금 합계 − 예치금 − 국가장학금 − 교내장학금 − 외부장학금 − 감면
      </InfoBox>

      {uploadPhase==="done"&&<InfoBox variant="success">✓ 파일 업로드 완료. 국가장학금 데이터가 반영되었습니다. 실납부액 산정 버튼을 클릭하세요.</InfoBox>}

      {/* 요약 KPI */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:14}}>
        {[
          {label:"등록금 합계",   val:summaryTotalFee,   color:T.text,   icon:"💳"},
          {label:"장학금 합계",   val:summaryTotalSch,   color:T.green,  icon:"🎓"},
          {label:"실납부액 합계", val:summaryTotalFinal,  color:T.blue,  icon:"💰"},
          {label:"장학금 수혜율", val:`${filtered.length?Math.round(filtered.filter(r=>r.schTotal>0).length/filtered.length*100):0}%`, color:T.purple, icon:"📊", raw:true},
        ].map((k,i)=>(
          <div key={i} style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"12px 14px"}}>
            <div style={{fontSize:10,color:T.textMuted,fontWeight:700,marginBottom:4,textTransform:"uppercase",display:"flex",alignItems:"center",gap:4}}>{k.icon} {k.label}</div>
            <div style={{fontSize:k.raw?22:18,fontWeight:900,color:k.color,fontFamily:k.raw?"inherit":"monospace"}}>
              {k.raw ? k.val : k.val.toLocaleString()+"원"}
            </div>
          </div>
        ))}
      </div>

      {/* 검색 */}
      <div style={{display:"flex",gap:10,marginBottom:12,alignItems:"center",padding:"8px 12px",background:T.bg,border:`1px solid ${T.border}`,borderRadius:8}}>
        <span style={{fontSize:11,fontWeight:600,color:T.textSub}}>모집단위</span>
        <Select value={search.dept} onChange={e=>setSearch({...search,dept:e.target.value})} options={depts} width={155} small/>
        <span style={{fontSize:11,fontWeight:600,color:T.textSub}}>성명</span>
        <Input value={search.name} onChange={e=>setSearch({...search,name:e.target.value})} width={90} placeholder="성명 검색" small/>
      </div>

      <DataGrid cols={cols} rows={filtered} selRow={selRow}
        onSelect={(row,i)=>{setSelRow(i);setForm({...row});}} maxHeight={280}/>

      {/* 선택 학생 편집 */}
      {Object.keys(form).length>0 && (
        <div style={{marginTop:14,border:`1px solid ${T.border}`,borderRadius:8,overflow:"hidden"}}>
          <div style={{padding:"10px 16px",background:T.thBg,borderBottom:`1px solid ${T.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span style={{fontSize:12,fontWeight:700,color:T.text}}>{form.name} ({form.examNo}) — 장학금 입력</span>
            <div style={{display:"flex",gap:6}}>
              <Btn icon="⚡" size="sm" onClick={()=>{const u=calcFinal(form);setForm(u);}}>실납부액 계산</Btn>
              <Btn icon="💾" variant="primary" size="sm" onClick={handleSave}>저장</Btn>
            </div>
          </div>
          <div style={{padding:16,background:T.white}}>
            <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:12,marginBottom:14}}>
              {[
                {label:"등록금 합계",   key:"totalFee",  color:T.text,   ro:true},
                {label:"예치금",        key:"deposit",   color:T.purple, ro:true},
                {label:"국가장학금",    key:"national",  color:T.green},
                {label:"교내장학금",    key:"school",    color:T.blue},
                {label:"외부장학금",    key:"external",  color:T.purple},
                {label:"감면",          key:"reduce",    color:T.teal},
              ].map((f,i)=>(
                <div key={i}>
                  <label style={{display:"block",fontSize:11,fontWeight:600,color:f.color||T.textSub,marginBottom:4,textTransform:"uppercase",letterSpacing:"0.04em"}}>{f.label}</label>
                  <Input value={form[f.key]||0} type="number" right="원" disabled={f.ro}
                    onChange={e=>setForm(calcFinal({...form,[f.key]:Number(e.target.value)}))}/>
                </div>
              ))}
              {/* 실납부액 */}
              <div style={{gridColumn:"span 1"}}>
                <label style={{display:"block",fontSize:11,fontWeight:600,color:T.text,marginBottom:4,textTransform:"uppercase",letterSpacing:"0.04em"}}>실납부액</label>
                <div style={{height:32,padding:"0 12px",background:form.final===0?T.greenL:T.redL,border:`1px solid ${form.final===0?"#bbf7d0":"#fecaca"}`,borderRadius:6,display:"flex",alignItems:"center",justifyContent:"flex-end"}}>
                  <strong style={{fontSize:14,color:form.final===0?T.green:T.red,fontFamily:"monospace"}}>{(form.final||0).toLocaleString()}원</strong>
                </div>
              </div>
            </div>

            {/* 장학금 구성 시각화 */}
            {form.totalFee>0&&(
              <div>
                <div style={{fontSize:11,fontWeight:600,color:T.textSub,marginBottom:6}}>장학금 구성 비율</div>
                <div style={{display:"flex",height:20,borderRadius:4,overflow:"hidden",border:`1px solid ${T.border}`}}>
                  {[
                    {key:"national",  label:"국가장학금", color:"#16a34a"},
                    {key:"school",    label:"교내장학금", color:"#2563eb"},
                    {key:"external",  label:"외부장학금", color:"#7c3aed"},
                    {key:"reduce",    label:"감면",       color:"#0d9488"},
                    {key:"deposit",   label:"예치금",     color:"#9333ea"},
                    {key:"_final",    label:"실납부액",   color:"#64748b"},
                  ].map((s,i)=>{
                    const val = s.key==="_final" ? form.final : form[s.key]||0;
                    const pct = (val/form.totalFee)*100;
                    if(pct<=0)return null;
                    return <div key={i} style={{width:`${pct}%`,background:s.color,minWidth:pct>2?undefined:0,transition:"width 0.3s"}} title={`${s.label}: ${val.toLocaleString()}원 (${pct.toFixed(1)}%)`}/>;
                  })}
                </div>
                <div style={{display:"flex",gap:8,marginTop:6,flexWrap:"wrap"}}>
                  {[
                    {label:"국가장학금",val:form.national,color:"#16a34a"},
                    {label:"교내장학금",val:form.school,  color:"#2563eb"},
                    {label:"외부장학금",val:form.external,color:"#7c3aed"},
                    {label:"감면",      val:form.reduce,  color:"#0d9488"},
                    {label:"실납부액",  val:form.final,   color:"#64748b"},
                  ].filter(s=>s.val>0).map((s,i)=>(
                    <div key={i} style={{display:"flex",alignItems:"center",gap:4,fontSize:11}}>
                      <div style={{width:8,height:8,borderRadius:2,background:s.color}}/>
                      <span style={{color:T.textSub}}>{s.label}</span>
                      <strong style={{color:s.color}}>{s.val.toLocaleString()}원</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   4. 장학금 현황 통계
   ════════════════════════════════════════════════════════════ */
export function ScreenScholarshipStats({ planId=1 }) {
  const { data: apiStats, loading: statsLoading } = useLoad(
    () => api("GET", "/scholarship/summary", { params: { plan_id: planId } }),
    [planId]
  );
  const DEPT_STATS = [
    {dept:"간호학과",       count:40, schCount:32, totalFee:189160000, totalSch:124800000, totalFinal:64360000},
    {dept:"의학과(의예과)", count:9,  schCount:7,  totalFee:54720000,  totalSch:41040000,  totalFinal:13680000},
    {dept:"경찰학부",       count:90, schCount:54, totalFee:361530000, totalSch:167940000, totalFinal:193590000},
    {dept:"AI·소프트웨어",  count:23, schCount:15, totalFee:117484000, totalSch:68900000,  totalFinal:48584000},
    {dept:"자율전공학부",   count:125,schCount:68, totalFee:477500000, totalSch:198000000, totalFinal:279500000},
  ];

  const TYPE_STATS = [
    {type:"국가장학금 I유형",  category:"국가장학금", total:87600000,  count:28},
    {type:"국가장학금 II유형", category:"국가장학금", total:24000000,  count:12},
    {type:"입학성적우수 장학", category:"교내장학금", total:54000000,  count:9},
    {type:"성적우수 A장학",    category:"교내장학금", total:38200000,  count:8},
    {type:"지역인재장학금",    category:"국가장학금", total:31500000,  count:9},
    {type:"강원도 인재육성",   category:"외부장학금", total:14000000,  count:7},
    {type:"장애인 감면",       category:"감면",       total:15000000,  count:4},
  ];

  const totalSch = DEPT_STATS.reduce((a,d)=>a+d.totalSch,0);
  const totalFee = DEPT_STATS.reduce((a,d)=>a+d.totalFee,0);
  const maxSch = Math.max(...DEPT_STATS.map(d=>d.totalSch));

  const deptCols=[
    {key:"dept",      label:"모집단위",   w:160,align:"left",render:r=><strong>{r.dept}</strong>},
    {key:"count",     label:"등록자",     w:60},
    {key:"schCount",  label:"수혜자",     w:60, render:r=><span style={{color:T.green,fontWeight:600}}>{r.schCount}</span>},
    {key:"rate",      label:"수혜율",     w:70, render:r=><strong style={{color:T.blue}}>{Math.round(r.schCount/r.count*100)}%</strong>},
    {key:"totalFee",  label:"등록금 합계",w:120,render:r=>wonS(r.totalFee)},
    {key:"totalSch",  label:"장학금 합계",w:120,render:r=><strong style={{color:T.green}}>{r.totalSch.toLocaleString()}원</strong>},
    {key:"totalFinal",label:"실납부액",   w:120,render:r=>wonS(r.totalFinal,T.blue)},
    {key:"bar",       label:"장학금 비율",w:140,
      render:r=>(
        <div style={{display:"flex",alignItems:"center",gap:6}}>
          <div style={{flex:1,height:8,background:T.bg,borderRadius:4,overflow:"hidden"}}>
            <div style={{height:"100%",width:`${(r.totalSch/r.totalFee)*100}%`,background:T.green,borderRadius:4}}/>
          </div>
          <span style={{fontSize:10,color:T.green,fontWeight:600,minWidth:30}}>{Math.round(r.totalSch/r.totalFee*100)}%</span>
        </div>
      )},
  ];

  const typeCols=[
    {key:"type",     label:"장학금명",  w:180,align:"left",render:r=><span style={{fontWeight:500}}>{r.type}</span>},
    {key:"category", label:"분류",      w:90,  render:r=><Badge variant={r.category==="국가장학금"?"green":r.category==="교내장학금"?"blue":r.category==="외부장학금"?"purple":"teal"}>{r.category}</Badge>},
    {key:"count",    label:"수혜인원",  w:70,  render:r=><strong>{r.count}</strong>},
    {key:"total",    label:"지원금액",  w:120, render:r=><strong style={{color:T.green}}>{r.total.toLocaleString()}원</strong>},
    {key:"avg",      label:"1인평균",   w:110, render:r=>wonS(Math.round(r.total/r.count))},
  ];

  return (
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="istn400100CR" actions={<Btn icon="📊" variant="success">엑셀</Btn>}>장학금 현황 통계</SectionTitle>

      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:16}}>
        {[
          {label:"장학금 총액",  val:totalSch,                              color:T.green,  icon:"🎓"},
          {label:"장학률",       val:`${Math.round(totalSch/totalFee*100)}%`,color:T.blue,  icon:"📊",raw:true},
          {label:"수혜 학생수",  val:`${DEPT_STATS.reduce((a,d)=>a+d.schCount,0)}명`,       color:T.purple,icon:"👥",raw:true},
          {label:"1인 평균",     val:Math.round(totalSch/DEPT_STATS.reduce((a,d)=>a+d.schCount,0)), color:T.orange,icon:"💰"},
        ].map((k,i)=>(
          <div key={i} style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"12px 14px"}}>
            <div style={{fontSize:10,color:T.textMuted,fontWeight:700,marginBottom:4,display:"flex",gap:4}}>{k.icon} {k.label}</div>
            <div style={{fontSize:k.raw?20:16,fontWeight:900,color:k.color,fontFamily:"monospace"}}>
              {k.raw?k.val:`${k.val.toLocaleString()}원`}
            </div>
          </div>
        ))}
      </div>

      <div style={{marginBottom:6,fontSize:12,fontWeight:700,color:T.text}}>모집단위별 현황</div>
      <DataGrid cols={deptCols} rows={DEPT_STATS} maxHeight={240}/>

      <div style={{marginTop:14,marginBottom:6,fontSize:12,fontWeight:700,color:T.text}}>장학금 종류별 현황</div>
      <DataGrid cols={typeCols} rows={TYPE_STATS.sort((a,b)=>b.total-a.total)} maxHeight={240}/>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   탭 라우터
   ════════════════════════════════════════════════════════════ */
export default function TuitionModule() {
  const [page, setPage] = useState("tuitionSetup");
  const PAGES = [
    {id:"tuitionSetup",   label:"등록금 책정"},
    {id:"schType",        label:"장학금 종류 관리"},
    {id:"schStudent",     label:"학생별 장학금 · 실납부액"},
    {id:"schStats",       label:"장학금 현황 통계"},
  ];
  return (
    <div style={{fontFamily:"'Noto Sans KR',-apple-system,sans-serif",background:T.bg,minHeight:"100vh",padding:"20px 24px"}}>
      <style>{`@keyframes fadeSlide{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}`}</style>
      <div style={{display:"flex",gap:2,borderBottom:`1px solid ${T.border}`,marginBottom:20,paddingBottom:0}}>
        {PAGES.map(p=>(
          <button key={p.id} onClick={()=>setPage(p.id)}
            style={{padding:"9px 20px",fontSize:12,fontWeight:page===p.id?700:400,background:"transparent",border:"none",borderBottom:`2px solid ${page===p.id?T.blue:"transparent"}`,color:page===p.id?T.blue:T.textSub,cursor:"pointer",transition:"all 0.12s",marginBottom:-1}}>
            {p.label}
          </button>
        ))}
      </div>
      {page==="tuitionSetup"&&<ScreenTuitionSetup/>}
      {page==="schType"     &&<ScreenScholarshipType/>}
      {page==="schStudent"  &&<ScreenScholarshipStudent/>}
      {page==="schStats"    &&<ScreenScholarshipStats/>}
    </div>
  );
}
