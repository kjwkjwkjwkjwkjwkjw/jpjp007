import { useState, useRef, useMemo, useCallback, useEffect } from "react";
function useLoad(fn,deps=[]){const[data,setData]=useState(null);const[loading,setLoading]=useState(false);const[error,setError]=useState(null);const run=useCallback(async()=>{setLoading(true);setError(null);try{setData(await fn());}catch(e){setError(e.message);}finally{setLoading(false);}},deps);useEffect(()=>{run();},[run]);return{data,loading,error,refetch:run,setData};}

/* ════════════════════════════════════════════════════════════
   원서접수 데이터 관리 모듈
   ─ 입학원서로드관리: 엑셀/CSV 업로드 → 유효성 검사 → DB 저장
   ─ 입학원서수정이력: 변경 이력 추적 (감사로그)
   ─ 복수지원자명단: 동일인 중복 지원 탐지
   ─ 지원원HTML파일생성: 대입전형 제출용 HTML 생성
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
  thBg:"#f1f5f9", rowSel:"#eff6ff", rowSelBord:"#bfdbfe",
};

/* ── 공용 ── */
function Badge({ children, variant="default" }) {
  const v={default:{bg:"#f1f5f9",color:T.textSub},blue:{bg:T.blueL,color:T.blue},green:{bg:T.greenL,color:T.green},red:{bg:T.redL,color:T.red},yellow:{bg:T.yelL,color:T.yellow},orange:{bg:T.orgL,color:T.orange},purple:{bg:T.purL,color:T.purple}}[variant]||{bg:"#f1f5f9",color:T.textSub};
  return <span style={{display:"inline-flex",alignItems:"center",padding:"2px 9px",borderRadius:20,fontSize:11,fontWeight:600,background:v.bg,color:v.color,whiteSpace:"nowrap"}}>{children}</span>;
}
function Btn({ children, onClick, variant="ghost", size="sm", disabled, icon, full }) {
  const v={primary:{bg:T.blue,color:"#fff",border:"#1d4ed8",hov:"#1d4ed8"},ghost:{bg:T.white,color:T.textSub,border:T.border,hov:T.bg},success:{bg:T.greenL,color:T.green,border:"#bbf7d0",hov:"#dcfce7"},danger:{bg:T.redL,color:T.red,border:"#fecaca",hov:"#fee2e2"}}[variant]||{bg:T.white,color:T.textSub,border:T.border,hov:T.bg};
  const [h,setH]=useState(false);
  const ss=size==="md"?{ht:34,px:"0 16px",fs:13}:{ht:30,px:"0 12px",fs:12};
  return <button onClick={onClick} disabled={disabled} onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)} style={{width:full?"100%":undefined,height:ss.ht,padding:ss.px,fontSize:ss.fs,fontWeight:600,background:h?v.hov:v.bg,color:v.color,border:`1px solid ${v.border}`,borderRadius:7,cursor:disabled?"not-allowed":"pointer",opacity:disabled?.5:1,display:"inline-flex",alignItems:"center",justifyContent:"center",gap:5,transition:"all 0.12s",whiteSpace:"nowrap",fontFamily:"inherit"}}>{icon&&<span>{icon}</span>}{children}</button>;
}
function Input({ value, onChange, placeholder, width, type="text", disabled, small }) {
  const [f,setF]=useState(false);
  return <input type={type} value={value??""} onChange={onChange} placeholder={placeholder} disabled={disabled} onFocus={()=>setF(true)} onBlur={()=>setF(false)} style={{width:width||"100%",height:small?28:32,padding:"0 10px",fontSize:12,borderRadius:6,border:`1px solid ${f?T.blue:T.border}`,background:disabled?T.bg:T.white,color:T.text,outline:"none",fontFamily:"inherit",boxShadow:f?`0 0 0 3px ${T.blueL}`:"none",transition:"border-color 0.12s"}}/>;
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
  return (
    <div style={{border:`1px solid ${T.border}`,borderRadius:8,overflow:"hidden"}}>
      <div style={{overflowX:"auto",maxHeight}}>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
          <thead><tr>{cols.map((c,i)=><th key={i} style={{padding:"8px 10px",background:T.thBg,borderBottom:`1px solid ${T.borderM}`,color:T.textSub,fontWeight:600,fontSize:10,textAlign:c.align||"center",whiteSpace:"nowrap",width:c.w,position:"sticky",top:0,zIndex:1,textTransform:"uppercase",letterSpacing:"0.04em"}}>{c.label}</th>)}</tr></thead>
          <tbody>
            {rows.length===0
              ?<tr><td colSpan={cols.length} style={{padding:"28px",textAlign:"center",color:T.textMuted}}><div style={{fontSize:22,marginBottom:6}}>📋</div>데이터가 없습니다</td></tr>
              :rows.map((row,ri)=>(
                <tr key={ri} onClick={()=>onSelect?.(row,ri)}
                  style={{background:selRow===ri?T.rowSel:ri%2===0?T.white:"#f8fafc",borderBottom:`1px solid ${selRow===ri?T.rowSelBord:T.border}`,cursor:onSelect?"pointer":"default"}}
                  onMouseEnter={e=>{if(selRow!==ri)e.currentTarget.style.background="#f0f4ff";}}
                  onMouseLeave={e=>{e.currentTarget.style.background=selRow===ri?T.rowSel:ri%2===0?T.white:"#f8fafc";}}
                >
                  {cols.map((c,ci)=><td key={ci} style={{padding:"6px 10px",textAlign:c.align||"center",fontSize:12,color:T.text}}>{c.render?c.render(row,ri):row[c.key]}</td>)}
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>
      <div style={{padding:"6px 12px",background:T.bg,borderTop:`1px solid ${T.border}`,fontSize:11,color:T.textMuted,display:"flex",justifyContent:"space-between"}}>
        <span>총 <strong style={{color:T.text}}>{rows.length}</strong>건</span>
        {footer}
      </div>
    </div>
  );
}

// 파일 다운로드
function downloadFile(content, filename, type="text/csv;charset=utf-8") {
  const blob=new Blob(["\uFEFF"+content],{type});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");
  a.href=url;a.download=filename;a.click();
  URL.revokeObjectURL(url);
}

/* ════════════════════════════════════════════════════════════
   샘플 원서 데이터
   ════════════════════════════════════════════════════════════ */
const SAMPLE_APPLICANTS = [
  {no:1,examNo:"2026000001",name:"김서연",ssn:"050215",sex:"여",dept:"간호학과",      jeon:"학생부교과",sub:"일반전형",    high:"강릉여고",  grad:"졸업",  source:"업로드1",status:"정상",  errors:[]},
  {no:2,examNo:"2026000002",name:"이준혁",ssn:"050812",sex:"남",dept:"간호학과",      jeon:"학생부교과",sub:"일반전형",    high:"강릉고",    grad:"졸업",  source:"업로드1",status:"정상",  errors:[]},
  {no:3,examNo:"2026000003",name:"박지민",ssn:"060305",sex:"여",dept:"의학과(의예과)",jeon:"학생부교과",sub:"지역인재전형",high:"서울고",    grad:"졸업",  source:"업로드1",status:"경고",  errors:["지역인재: 강원도 외 고교 졸업"]},
  {no:4,examNo:"2026000004",name:"최수빈",ssn:"050920",sex:"남",dept:"경찰학부",      jeon:"학생부교과",sub:"일반전형",    high:"속초고",    grad:"졸업",  source:"업로드1",status:"정상",  errors:[]},
  {no:5,examNo:"2026000005",name:"정민준",ssn:"061105",sex:"여",dept:"AI·소프트웨어", jeon:"학생부종합",sub:"일반전형",    high:"춘천고",    grad:"재학예정",source:"업로드1",status:"정상",  errors:[]},
  {no:6,examNo:"2026000006",name:"한소희",ssn:"051203",sex:"여",dept:"간호학과",      jeon:"학생부교과",sub:"일반전형",    high:"원주여고",  grad:"졸업",  source:"업로드2",status:"오류",  errors:["수험번호 중복","주민번호 불일치"]},
  {no:7,examNo:"2026000007",name:"오태양",ssn:"050718",sex:"남",dept:"경찰학부",      jeon:"학생부교과",sub:"일반전형",    high:"춘천고",    grad:"졸업",  source:"업로드2",status:"정상",  errors:[]},
  {no:8,examNo:"2026000008",name:"윤나은",ssn:"060423",sex:"여",dept:"의학과(의예과)",jeon:"학생부교과",sub:"일반전형",    high:"강릉여고",  grad:"졸업",  source:"업로드2",status:"정상",  errors:[]},
];

/* ════════════════════════════════════════════════════════════
   1. 입학원서 로드관리
   ════════════════════════════════════════════════════════════ */
export function ScreenApplyLoad({ planId=1 }) {
  const [uploadResult, setUploadResult] = useState(null);
  const [uploading, setUploading] = useState(false);
  const handleFileUpload = async (file) => {
    setUploading(true); setUploadResult(null);
    try {
      const fd = new FormData();
      fd.append("file", file); fd.append("plan_id", planId); fd.append("overwrite", false);
      const res = await api("POST", `/admission/plans/${planId}/applicants/bulk-upload`, { file: fd });
      setUploadResult({ success: true, message: `파일 업로드 완료: ${file.name}`, file: file.name });
    } catch(e) { setUploadResult({ success: false, message: "업로드 오류: " + e.message }); }
    finally { setUploading(false); }
  };
  const [uploadLogs, setUploadLogs] = useState([
    {id:1, file:"원서접수_1차_2026수시2차.xlsx", uploadAt:"2025-09-10 09:12", count:4120, ok:4105, warn:12, err:3, by:"김지웅", status:"완료"},
    {id:2, file:"원서접수_2차_추가분.xlsx",      uploadAt:"2025-09-11 14:30", count:876,  ok:872,  warn:3,  err:1, by:"이영희", status:"완료"},
  ]);
  const [phase, setPhase] = useState("idle"); // idle | validating | done
  const [validRows, setValidRows] = useState(SAMPLE_APPLICANTS);
  const [selRow, setSelRow] = useState(null);
  const [progress, setProgress] = useState(0);
  const [filter, setFilter] = useState("전체");
  const fileRef = useRef();
  const dropRef = useRef();

  const handleFile = async (file) => {
    if(!file) return;
    setPhase("validating"); setProgress(0);
    // 유효성 검사 시뮬레이션
    for(let i=0;i<=100;i+=8){
      await new Promise(r=>setTimeout(r,60));
      setProgress(Math.min(i,100));
    }
    setProgress(100);
    setPhase("done");
    const newLog = {
      id:uploadLogs.length+1, file:file.name,
      uploadAt:new Date().toLocaleString("ko-KR"),
      count:SAMPLE_APPLICANTS.length, ok:6, warn:1, err:1,
      by:"담당자", status:"완료"
    };
    setUploadLogs(p=>[...p,newLog]);
  };

  const filtered = useMemo(()=>{
    if(filter==="전체") return validRows;
    if(filter==="정상") return validRows.filter(r=>r.status==="정상");
    if(filter==="경고") return validRows.filter(r=>r.status==="경고");
    if(filter==="오류") return validRows.filter(r=>r.status==="오류");
    return validRows;
  },[validRows,filter]);

  const counts = useMemo(()=>({
    total:validRows.length,
    ok:validRows.filter(r=>r.status==="정상").length,
    warn:validRows.filter(r=>r.status==="경고").length,
    err:validRows.filter(r=>r.status==="오류").length,
  }),[validRows]);

  // 엑셀 템플릿 다운로드
  const downloadTemplate = () => {
    const header = [
      "수험번호","성명","주민등록번호(앞6자리)","성별","출신고교","졸업구분",
      "모집단위코드","모집단위명","전형유형","세부전형","검정고시여부","수능번호","비고"
    ].join(",");
    const sample = "2026000001,홍길동,050315,남,○○고등학교,졸업,N001,간호학과,학생부교과,일반전형,N,,";
    downloadFile(header+"\n"+sample, "원서데이터_업로드양식.csv");
  };

  const logCols=[
    {key:"id",        label:"No",       w:44},
    {key:"file",      label:"파일명",   w:240, align:"left", render:r=><span style={{fontSize:11}}>{r.file}</span>},
    {key:"uploadAt",  label:"업로드일시",w:140, align:"left"},
    {key:"count",     label:"전체",     w:60},
    {key:"ok",        label:"정상",     w:60,  render:r=><span style={{color:T.green,fontWeight:600}}>{r.ok}</span>},
    {key:"warn",      label:"경고",     w:60,  render:r=>r.warn>0?<span style={{color:T.yellow,fontWeight:600}}>{r.warn}</span>:<span style={{color:T.textMuted}}>0</span>},
    {key:"err",       label:"오류",     w:60,  render:r=>r.err>0?<span style={{color:T.red,fontWeight:600}}>{r.err}</span>:<span style={{color:T.textMuted}}>0</span>},
    {key:"by",        label:"담당자",   w:72},
    {key:"status",    label:"상태",     w:70,  render:r=><Badge variant="green">{r.status}</Badge>},
  ];

  const dataCols=[
    {key:"no",     label:"No",      w:44},
    {key:"examNo", label:"수험번호", w:110, align:"left"},
    {key:"name",   label:"성명",    w:72},
    {key:"ssn",    label:"생년월일", w:72},
    {key:"sex",    label:"성별",    w:44},
    {key:"dept",   label:"모집단위", w:140, align:"left"},
    {key:"jeon",   label:"전형유형", w:90,  align:"left"},
    {key:"sub",    label:"세부전형", w:110, align:"left"},
    {key:"high",   label:"출신고교", w:90,  align:"left"},
    {key:"grad",   label:"졸업구분", w:70},
    {key:"source", label:"업로드차수",w:80},
    {key:"status", label:"검증결과", w:80,
      render:r=><Badge variant={r.status==="정상"?"green":r.status==="경고"?"yellow":"red"}>{r.status}</Badge>},
    {key:"errors", label:"오류내용", w:200, align:"left",
      render:r=>r.errors.length?<span style={{fontSize:10,color:T.red}}>{r.errors.join(" / ")}</span>:<span style={{color:T.textMuted}}>—</span>},
  ];

  return (
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="isws200100CR" actions={
        <div style={{display:"flex",gap:6}}>
          <Btn icon="📋" onClick={downloadTemplate}>양식 다운로드</Btn>
          <Btn icon="⬆" variant="primary" onClick={()=>fileRef.current.click()}>파일 업로드</Btn>
          <Btn icon="💾" variant="success" disabled={phase!=="done"}>DB 저장</Btn>
          <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" style={{display:"none"}} onChange={e=>handleFile(e.target.files[0])}/>
        </div>
      }>입학원서 로드관리</SectionTitle>

      <InfoBox>
        원서 데이터를 엑셀/CSV로 업로드하면 자동으로 유효성 검사 후 누적 저장됩니다.
        오류 항목은 수정 후 재업로드하거나 수동으로 편집하세요.
        여러 차례 업로드 시 수험번호 기준으로 중복 검사가 자동 실행됩니다.
      </InfoBox>

      {/* 드래그 앤 드롭 영역 */}
      {phase==="idle" && (
        <div
          ref={dropRef}
          onDragOver={e=>e.preventDefault()}
          onDrop={e=>{e.preventDefault();handleFile(e.dataTransfer.files[0]);}}
          onClick={()=>fileRef.current.click()}
          style={{border:`2px dashed ${T.border}`,borderRadius:12,padding:"32px",textAlign:"center",cursor:"pointer",marginBottom:14,background:T.white,transition:"all 0.2s"}}
          onMouseEnter={e=>{e.currentTarget.style.borderColor=T.blue;e.currentTarget.style.background=T.blueL;}}
          onMouseLeave={e=>{e.currentTarget.style.borderColor=T.border;e.currentTarget.style.background=T.white;}}
        >
          <div style={{fontSize:36,marginBottom:10}}>📂</div>
          <div style={{fontSize:14,fontWeight:700,color:T.text,marginBottom:6}}>원서 데이터 파일 업로드</div>
          <div style={{fontSize:12,color:T.textMuted}}>
            .xlsx / .xls / .csv 파일을 드래그하거나 클릭하여 선택<br/>
            수험번호, 성명, 모집단위, 전형유형 등 포함
          </div>
        </div>
      )}

      {/* 진행률 */}
      {phase==="validating" && (
        <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"24px",textAlign:"center",marginBottom:14}}>
          <div style={{fontSize:14,fontWeight:700,color:T.text,marginBottom:16}}>유효성 검사 중...</div>
          <div style={{height:8,background:T.bg,borderRadius:4,overflow:"hidden",maxWidth:400,margin:"0 auto 8px"}}>
            <div style={{height:"100%",width:`${progress}%`,background:T.blue,borderRadius:4,transition:"width 0.1s"}}/>
          </div>
          <div style={{fontSize:12,color:T.textMuted}}>{progress}% — 중복검사 · 모집단위 매칭 · 주민번호 형식 검증</div>
        </div>
      )}

      {/* 검증 결과 요약 */}
      {phase==="done" && (
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:14}}>
          {[
            {label:"전체",   val:counts.total, color:T.text,   bg:T.white},
            {label:"정상",   val:counts.ok,    color:T.green,  bg:T.greenL},
            {label:"경고",   val:counts.warn,  color:T.yellow, bg:T.yelL},
            {label:"오류",   val:counts.err,   color:T.red,    bg:T.redL},
          ].map((k,i)=>(
            <div key={i} style={{background:k.bg,border:`1px solid ${T.border}`,borderRadius:10,padding:"12px 16px",cursor:"pointer"}}
              onClick={()=>setFilter(k.label)}>
              <div style={{fontSize:10,color:T.textMuted,fontWeight:700,marginBottom:4,textTransform:"uppercase"}}>{k.label}</div>
              <div style={{fontSize:28,fontWeight:900,color:k.color}}>{k.val}</div>
            </div>
          ))}
        </div>
      )}

      {/* 업로드 이력 */}
      <div style={{marginBottom:14}}>
        <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:8}}>업로드 이력 (누적)</div>
        <DataGrid cols={logCols} rows={uploadLogs} maxHeight={160}/>
      </div>

      {/* 검증된 데이터 목록 */}
      {phase==="done" && (
        <div>
          <div style={{display:"flex",gap:6,marginBottom:10}}>
            {["전체","정상","경고","오류"].map(f=>(
              <button key={f} onClick={()=>setFilter(f)}
                style={{padding:"4px 12px",borderRadius:20,border:`1.5px solid ${filter===f?T.blue:T.border}`,background:filter===f?T.blue:T.white,color:filter===f?"#fff":T.textMuted,fontSize:11,fontWeight:600,cursor:"pointer"}}>
                {f} ({f==="전체"?counts.total:f==="정상"?counts.ok:f==="경고"?counts.warn:counts.err})
              </button>
            ))}
          </div>
          <DataGrid cols={dataCols} rows={filtered} selRow={selRow} onSelect={(_,i)=>setSelRow(i)} maxHeight={320}/>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   2. 입학원서 수정이력 (감사로그)
   ════════════════════════════════════════════════════════════ */
const HISTORY_LOG = [
  {id:1,  examNo:"2026000003",name:"박지민", dept:"의학과(의예과)", field:"세부전형",     before:"일반전형",     after:"지역인재전형", changedBy:"이영희", changedAt:"2025-09-12 10:22", reason:"지원 전형 오입력 수정"},
  {id:2,  examNo:"2026000006",name:"한소희", dept:"간호학과",       field:"수험번호",     before:"2026000066",   after:"2026000006",   changedBy:"김지웅",  changedAt:"2025-09-12 14:05", reason:"수험번호 오류 수정"},
  {id:3,  examNo:"2026000006",name:"한소희", dept:"간호학과",       field:"주민등록번호", before:"051203-2****", after:"051203-2****", changedBy:"김지웅",  changedAt:"2025-09-12 14:06", reason:"주민번호 재확인"},
  {id:4,  examNo:"2026000001",name:"김서연", dept:"간호학과",       field:"출신고교",     before:"강릉고",       after:"강릉여고",     changedBy:"이영희",  changedAt:"2025-09-13 09:15", reason:"학교명 오입력 수정"},
  {id:5,  examNo:"2026000005",name:"정민준", dept:"AI·소프트웨어",  field:"졸업구분",     before:"졸업",         after:"재학예정",     changedBy:"이영희",  changedAt:"2025-09-13 11:30", reason:"2026년 2월 졸업예정 확인"},
  {id:6,  examNo:"2026000008",name:"윤나은", dept:"의학과(의예과)", field:"모집단위",     before:"간호학과",     after:"의학과(의예과)",changedBy:"김지웅", changedAt:"2025-09-14 16:45", reason:"지원 모집단위 정정"},
];

export function ScreenApplyHistory({ planId=1 }) {
  const [search, setSearch] = useState({examNo:"", name:"", field:"전체"});
  const [selRow, setSelRow] = useState(null);

  const fields = ["전체",...new Set(HISTORY_LOG.map(r=>r.field))];

  const filtered = HISTORY_LOG.filter(r=>{
    if(search.examNo && !r.examNo.includes(search.examNo)) return false;
    if(search.name && !r.name.includes(search.name)) return false;
    if(search.field!=="전체" && r.field!==search.field) return false;
    return true;
  });

  const cols=[
    {key:"id",        label:"No",      w:44},
    {key:"examNo",    label:"수험번호", w:110, align:"left"},
    {key:"name",      label:"성명",    w:72},
    {key:"dept",      label:"모집단위", w:140, align:"left"},
    {key:"field",     label:"수정항목", w:100,
      render:r=><Badge variant="blue">{r.field}</Badge>},
    {key:"before",    label:"수정 전",  w:130, align:"left",
      render:r=><span style={{color:T.red,textDecoration:"line-through",fontSize:11}}>{r.before}</span>},
    {key:"after",     label:"수정 후",  w:130, align:"left",
      render:r=><span style={{color:T.green,fontWeight:600,fontSize:11}}>{r.after}</span>},
    {key:"changedBy", label:"처리자",   w:72},
    {key:"changedAt", label:"처리일시", w:140, align:"left",
      render:r=><span style={{fontSize:11,fontFamily:"monospace"}}>{r.changedAt}</span>},
    {key:"reason",    label:"사유",     w:200, align:"left",
      render:r=><span style={{fontSize:11,color:T.textSub}}>{r.reason}</span>},
  ];

  return (
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="isws300100CR" actions={
        <div style={{display:"flex",gap:6}}>
          <Btn icon="📊" variant="success">엑셀 다운로드</Btn>
        </div>
      }>입학원서 수정이력</SectionTitle>

      <InfoBox>
        원서 데이터의 모든 수정 내역이 자동으로 기록됩니다 (개인정보보호법 감사로그).
        수정 전·후 값, 처리자, 사유가 저장되며 삭제할 수 없습니다.
      </InfoBox>

      <div style={{display:"flex",gap:10,marginBottom:14,alignItems:"center",padding:"10px 14px",background:T.white,border:`1px solid ${T.border}`,borderRadius:8}}>
        <span style={{fontSize:11,fontWeight:600,color:T.textSub}}>수험번호</span>
        <Input value={search.examNo} onChange={e=>setSearch({...search,examNo:e.target.value})} width={110} placeholder="수험번호" small/>
        <span style={{fontSize:11,fontWeight:600,color:T.textSub}}>성명</span>
        <Input value={search.name} onChange={e=>setSearch({...search,name:e.target.value})} width={90} placeholder="성명" small/>
        <span style={{fontSize:11,fontWeight:600,color:T.textSub}}>수정항목</span>
        <Select value={search.field} onChange={e=>setSearch({...search,field:e.target.value})} options={fields} width={130} small/>
        <div style={{marginLeft:"auto",fontSize:11,color:T.textMuted}}>총 {HISTORY_LOG.length}건의 수정이력</div>
      </div>

      <DataGrid cols={cols} rows={filtered} selRow={selRow} onSelect={(_,i)=>setSelRow(i)} maxHeight={400}/>

      {/* 선택 행 상세 */}
      {selRow!==null && filtered[selRow] && (
        <div style={{marginTop:12,background:T.white,border:`1px solid ${T.border}`,borderRadius:8,padding:"14px 18px"}}>
          <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:10}}>수정 상세내역</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
            <div style={{background:T.redL,borderRadius:8,padding:"12px 16px"}}>
              <div style={{fontSize:10,fontWeight:700,color:T.red,marginBottom:6,textTransform:"uppercase"}}>수정 전</div>
              <div style={{fontSize:16,fontWeight:700,color:T.red}}>{filtered[selRow].before}</div>
            </div>
            <div style={{background:T.greenL,borderRadius:8,padding:"12px 16px"}}>
              <div style={{fontSize:10,fontWeight:700,color:T.green,marginBottom:6,textTransform:"uppercase"}}>수정 후</div>
              <div style={{fontSize:16,fontWeight:700,color:T.green}}>{filtered[selRow].after}</div>
            </div>
          </div>
          <div style={{marginTop:10,fontSize:12,color:T.textSub,lineHeight:1.8}}>
            처리자: <strong style={{color:T.text}}>{filtered[selRow].changedBy}</strong> &nbsp;|&nbsp;
            처리일시: <strong style={{color:T.text}}>{filtered[selRow].changedAt}</strong> &nbsp;|&nbsp;
            사유: <strong style={{color:T.text}}>{filtered[selRow].reason}</strong>
          </div>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   3. 복수지원자 명단
   ════════════════════════════════════════════════════════════ */
const DUP_DATA = [
  {
    key:"050215-김서연",
    name:"김서연", ssn:"050215", totalApply:2,
    applies:[
      {examNo:"2026000001",dept:"간호학과",       jeon:"학생부교과 일반전형", applyAt:"2025-09-10"},
      {examNo:"2026000021",dept:"임상병리학과",   jeon:"학생부교과 일반전형", applyAt:"2025-09-11"},
    ],
    dupType:"동일인 복수지원", violate:false,
  },
  {
    key:"050718-오태양",
    name:"오태양", ssn:"050718", totalApply:2,
    applies:[
      {examNo:"2026000007",dept:"경찰학부",      jeon:"학생부교과 일반전형",     applyAt:"2025-09-10"},
      {examNo:"2026000087",dept:"경찰학부",      jeon:"학생부교과 지역인재전형", applyAt:"2025-09-11"},
    ],
    dupType:"동일 모집단위 중복", violate:true,
  },
];

export function ScreenDupApply({ planId=1 }) {
  const { data: apiData, loading, refetch } = useLoad(
    () => api("GET", `/admission/plans/${planId}/applicants`, { params: { page:1, size:500 } }),
    [planId]
  );
  // 중복 지원자: 동일 수험번호가 여러 모집단위에 지원한 경우 (백엔드 지원 시 활용)
  const dupRows = [];  // 실제는 백엔드에서 중복 감지 API 추가 필요
  const [selRow, setSelRow] = useState(null);

  const topCols=[
    {key:"name",      label:"성명",      w:72},
    {key:"ssn",       label:"생년월일",  w:80},
    {key:"totalApply",label:"지원횟수",  w:72, render:r=><Badge variant={r.violate?"red":"yellow"}>{r.totalApply}회</Badge>},
    {key:"dupType",   label:"중복유형",  w:160, align:"left",
      render:r=><span style={{fontSize:11,color:r.violate?T.red:T.yellow,fontWeight:600}}>{r.dupType}</span>},
    {key:"violate",   label:"위반여부",  w:80,
      render:r=><Badge variant={r.violate?"red":"yellow"}>{r.violate?"위반":"확인필요"}</Badge>},
  ];

  return (
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="isws400100CR" actions={
        <div style={{display:"flex",gap:6}}>
          <Btn icon="🔍">중복 재탐지</Btn>
          <Btn icon="📊" variant="success">엑셀 다운로드</Btn>
          <Btn icon="📄">대입전형위반자 파일생성</Btn>
        </div>
      }>복수지원자 명단</SectionTitle>

      <InfoBox variant="warn">
        동일인이 동일 모집단위에 복수 지원하거나, 지원 금지 조건을 위반한 경우 자동 탐지됩니다.
        위반으로 확정된 경우 대입전형관리위원회에 보고해야 합니다.
      </InfoBox>

      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,marginBottom:14}}>
        {[
          {label:"복수지원자",  val:DUP_DATA.length,                          color:T.yellow},
          {label:"규정 위반",   val:DUP_DATA.filter(r=>r.violate).length,     color:T.red},
          {label:"확인 필요",   val:DUP_DATA.filter(r=>!r.violate).length,    color:T.blue},
        ].map((k,i)=>(
          <div key={i} style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"12px 16px",textAlign:"center"}}>
            <div style={{fontSize:10,color:T.textMuted,fontWeight:700,marginBottom:4,textTransform:"uppercase"}}>{k.label}</div>
            <div style={{fontSize:28,fontWeight:900,color:k.color}}>{k.val}</div>
          </div>
        ))}
      </div>

      {DUP_DATA.map((dup,i)=>(
        <div key={i} style={{background:T.white,border:`1.5px solid ${dup.violate?T.red:T.yellow}`,borderRadius:10,padding:"14px 18px",marginBottom:10}}>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:12}}>
            <div style={{width:32,height:32,borderRadius:"50%",background:dup.violate?T.redL:T.yelL,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16}}>
              {dup.violate?"🚫":"⚠"}
            </div>
            <div>
              <div style={{fontSize:13,fontWeight:700,color:T.text}}>{dup.name} ({dup.ssn}) — {dup.dupType}</div>
              <Badge variant={dup.violate?"red":"yellow"}>{dup.violate?"규정 위반":"확인 필요"}</Badge>
            </div>
            <div style={{marginLeft:"auto",display:"flex",gap:6}}>
              {dup.violate && <Btn icon="⚠" variant="danger" size="sm">위반처리</Btn>}
              <Btn size="sm">원서 확인</Btn>
            </div>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:6}}>
            {dup.applies.map((a,j)=>(
              <div key={j} style={{display:"flex",alignItems:"center",gap:12,padding:"8px 12px",background:T.bg,borderRadius:7,fontSize:12}}>
                <Badge variant="default">{j+1}차 지원</Badge>
                <span style={{fontFamily:"monospace",color:T.blue,fontWeight:600}}>{a.examNo}</span>
                <span style={{fontWeight:600,color:T.text}}>{a.dept}</span>
                <span style={{color:T.textSub}}>{a.jeon}</span>
                <span style={{marginLeft:"auto",color:T.textMuted,fontSize:11}}>{a.applyAt}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   4. 지원원 HTML 파일 생성 (대입전형 제출용)
   ════════════════════════════════════════════════════════════ */
export function ScreenApplyHTML() {
  const [config, setConfig] = useState({
    year:"2026", admType:"수시2차모집", schoolName:"○○대학교",
    schoolCode:"00000", admOfficerName:"김지웅", submitDate:"2025-10-31",
    includeFields:{examNo:true, name:true, ssn:false, dept:true, jeon:true, high:true, grad:true},
  });
  const [generated, setGenerated] = useState(false);

  const toggleField = (field) => {
    setConfig(c=>({...c,includeFields:{...c.includeFields,[field]:!c.includeFields[field]}}));
  };

  const generateHTML = () => {
    const fields = Object.entries(config.includeFields).filter(([,v])=>v).map(([k])=>k);
    const headers = {
      examNo:"수험번호", name:"성명", ssn:"주민번호", dept:"모집단위",
      jeon:"전형유형", high:"출신고교", grad:"졸업구분"
    };

    const html = `<!DOCTYPE html>
<html lang="ko">
<head><meta charset="UTF-8"><title>${config.schoolName} 지원자 명단</title>
<style>
body{font-family:'Malgun Gothic',sans-serif;font-size:11pt;margin:20mm}
h1{font-size:14pt;font-weight:bold;text-align:center;margin-bottom:4px}
.sub{text-align:center;font-size:10pt;margin-bottom:12px;color:#444}
table{width:100%;border-collapse:collapse;font-size:9pt}
th{background:#2c5f8a;color:#fff;padding:5px 8px;border:1px solid #1e4a6e;font-weight:bold}
td{padding:4px 8px;border:1px solid #ccc}
tr:nth-child(even){background:#f5f5f5}
.footer{margin-top:16px;font-size:9pt;color:#666}
@media print{body{margin:10mm}.no-print{display:none}}
</style>
</head>
<body>
<h1>${config.schoolName} 지원자 명단</h1>
<div class="sub">${config.year}학년도 ${config.admType} ｜ 학교코드: ${config.schoolCode} ｜ 제출일: ${config.submitDate}</div>
<table>
<thead><tr>${fields.map(f=>`<th>${headers[f]}</th>`).join("")}</tr></thead>
<tbody>
${SAMPLE_APPLICANTS.map(r=>`<tr>${fields.map(f=>`<td>${r[f]||""}</td>`).join("")}</tr>`).join("\n")}
</tbody>
</table>
<div class="footer">
입학처장: ${config.admOfficerName} &nbsp;|&nbsp; 총 ${SAMPLE_APPLICANTS.length}명 &nbsp;|&nbsp; 생성일시: ${new Date().toLocaleString("ko-KR")}
</div>
<button class="no-print" onclick="window.print()" style="margin-top:16px;padding:8px 20px;background:#2c5f8a;color:#fff;border:none;cursor:pointer;font-size:11pt">인쇄</button>
</body></html>`;

    const blob=new Blob([html],{type:"text/html;charset=utf-8"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");
    a.href=url;a.download=`지원자명단_${config.year}${config.admType}.html`;a.click();
    URL.revokeObjectURL(url);
    setGenerated(true);
  };

  const FIELD_LABELS = {
    examNo:"수험번호",name:"성명",ssn:"주민번호(주의)",
    dept:"모집단위",jeon:"전형유형",high:"출신고교",grad:"졸업구분"
  };

  return (
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="isws500100CR" actions={
        <div style={{display:"flex",gap:6}}>
          <Btn icon="⬇" variant="primary" onClick={generateHTML}>HTML 파일 생성 · 다운로드</Btn>
        </div>
      }>지원원 HTML 파일 생성</SectionTitle>

      <InfoBox variant="warn">
        생성된 HTML 파일은 대입전형관리위원회 제출용입니다.
        주민번호 포함 시 개인정보 처리방침에 따라 보안 관리해야 합니다.
      </InfoBox>

      {generated && <InfoBox variant="success">✓ HTML 파일이 생성되었습니다. 다운로드된 파일을 확인하세요.</InfoBox>}

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"16px 20px"}}>
          <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:12}}>파일 설정</div>
          {[
            {label:"학년도",  key:"year"},
            {label:"모집구분", key:"admType"},
            {label:"학교명",  key:"schoolName"},
            {label:"학교코드", key:"schoolCode"},
            {label:"입학처장", key:"admOfficerName"},
            {label:"제출일",  key:"submitDate"},
          ].map((f,i)=>(
            <div key={i} style={{marginBottom:10}}>
              <label style={{display:"block",fontSize:11,fontWeight:600,color:T.textSub,marginBottom:3,textTransform:"uppercase"}}>{f.label}</label>
              <Input value={config[f.key]} onChange={e=>setConfig({...config,[f.key]:e.target.value})} small/>
            </div>
          ))}
        </div>

        <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"16px 20px"}}>
          <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:12}}>포함 항목 선택</div>
          {Object.entries(FIELD_LABELS).map(([key,label])=>(
            <div key={key} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"8px 10px",background:config.includeFields[key]?T.blueL:T.bg,borderRadius:7,marginBottom:6,border:`1px solid ${config.includeFields[key]?T.blueBorder:T.border}`,cursor:"pointer"}} onClick={()=>toggleField(key)}>
              <span style={{fontSize:12,fontWeight:config.includeFields[key]?600:400,color:config.includeFields[key]?T.blue:T.textSub}}>
                {label}
                {key==="ssn"&&<span style={{fontSize:10,color:T.red,marginLeft:6}}>⚠ 개인정보</span>}
              </span>
              <div style={{width:20,height:20,borderRadius:4,background:config.includeFields[key]?T.blue:T.white,border:`1.5px solid ${config.includeFields[key]?T.blue:T.border}`,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:12,fontWeight:700}}>
                {config.includeFields[key]&&"✓"}
              </div>
            </div>
          ))}
          <div style={{marginTop:12,padding:"10px 12px",background:T.bg,borderRadius:7,fontSize:11,color:T.textSub}}>
            대상: <strong style={{color:T.text}}>{SAMPLE_APPLICANTS.length}</strong>명 ·
            포함항목: <strong style={{color:T.blue}}>{Object.values(config.includeFields).filter(Boolean).length}</strong>개
          </div>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   탭 라우터
   ════════════════════════════════════════════════════════════ */
export default function ApplyDataModule() {
  const [page, setPage] = useState("load");
  const PAGES = [
    {id:"load",    label:"입학원서 로드관리"},
    {id:"history", label:"원서 수정이력"},
    {id:"dup",     label:"복수지원자 명단"},
    {id:"html",    label:"지원원 HTML 파일생성"},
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
      {page==="load"    && <ScreenApplyLoad/>}
      {page==="history" && <ScreenApplyHistory/>}
      {page==="dup"     && <ScreenDupApply/>}
      {page==="html"    && <ScreenApplyHTML/>}
    </div>
  );
}
