import { useState, useEffect, useCallback } from "react";
const BASE=import.meta.env?.VITE_API_URL||"http://localhost:8000/api/v1";
async function api(method,path,opts={}){const token=localStorage.getItem("uis_token");const url=new URL(BASE+path);if(opts.params)Object.entries(opts.params).forEach(([k,v])=>v!=null&&url.searchParams.set(k,String(v)));const headers=token?{Authorization:`Bearer ${token}`}:{};if(opts.json)headers["Content-Type"]="application/json";const res=await fetch(url.toString(),{method,headers,body:opts.file||(opts.json?JSON.stringify(opts.json):undefined)});if(!res.ok){const e=await res.json().catch(()=>({}));throw new Error(e.detail||`HTTP ${res.status}`);}if(res.status===204)return null;return res.json();}

/* ── MOCK DATA ── */
const MOCK_TRANSFER=[
  {id:1,exam_no:"2026000001",name:"김서연",dept:"간호학과",adm_type:"수시2차모집",pass_status:"PASS",student_id:"20260001",reg_status:"최종등록",export_status:"완료",exported_at:"2026-03-05 14:22"},
  {id:2,exam_no:"2026000002",name:"이준호",dept:"의학과(의예과)",adm_type:"수시2차모집",pass_status:"PASS",student_id:"20260002",reg_status:"최종등록",export_status:"완료",exported_at:"2026-03-05 14:22"},
  {id:3,exam_no:"2026000003",name:"박지민",dept:"AI·소프트웨어",adm_type:"수시2차모집",pass_status:"PASS",student_id:"20260003",reg_status:"최종등록",export_status:"완료",exported_at:"2026-03-05 14:23"},
  {id:4,exam_no:"2026000004",name:"최유진",dept:"경영학과",adm_type:"수시2차모집",pass_status:"PASS",student_id:"20260004",reg_status:"최종등록",export_status:"대기",exported_at:null},
  {id:5,exam_no:"2026000005",name:"정민준",dept:"간호학과",adm_type:"수시2차모집",pass_status:"PASS",student_id:"20260005",reg_status:"최종등록",export_status:"대기",exported_at:null},
  {id:6,exam_no:"2026000006",name:"한소희",dept:"AI·소프트웨어",adm_type:"수시2차모집",pass_status:"PASS",student_id:"20260006",reg_status:"최종등록",export_status:"오류",exported_at:null},
  {id:7,exam_no:"2026000008",name:"윤나은",dept:"의학과(의예과)",adm_type:"수시2차모집",pass_status:"PASS",student_id:"20260007",reg_status:"최종등록",export_status:"완료",exported_at:"2026-03-05 14:24"},
  {id:8,exam_no:"2026000012",name:"장수빈",dept:"의학과(의예과)",adm_type:"수시2차모집",pass_status:"PASS",student_id:"20260008",reg_status:"최종등록",export_status:"완료",exported_at:"2026-03-05 14:24"},
];
const MOCK_CHECK=[
  {id:1,upload_type:"Excel이관",filename:"2026_수시2차_학적이관_전체.xlsx",total_count:8,ok_count:7,status:"DONE",uploaded_at:"2026-03-05 14:25:00"},
  {id:2,upload_type:"Excel이관",filename:"2026_수시2차_학적이관_재이관.xlsx",total_count:1,ok_count:1,status:"DONE",uploaded_at:"2026-03-06 09:12:00"},
  {id:3,upload_type:"API전송",filename:"(직접전송)",total_count:8,ok_count:8,status:"DONE",uploaded_at:"2026-03-07 11:00:00"},
];

function useLoad(fn,deps=[]){const[data,setData]=useState(null);const[loading,setLoading]=useState(false);const[error,setError]=useState(null);const run=useCallback(async()=>{setLoading(true);setError(null);try{setData(await fn());}catch(e){setError(e.message);}finally{setLoading(false);}},deps);useEffect(()=>{run();},[run]);return{data,loading,error,refetch:run,setData};}
const T={bg:"#f8fafc",white:"#fff",border:"#e2e8f0",borderM:"#cbd5e1",text:"#0f172a",textSub:"#475569",textMuted:"#94a3b8",blue:"#2563eb",blueL:"#eff6ff",blueBorder:"#bfdbfe",green:"#16a34a",greenL:"#f0fdf4",red:"#dc2626",redL:"#fef2f2",yellow:"#d97706",yelL:"#fffbeb",thBg:"#f1f5f9",rowSel:"#eff6ff"};
function Badge({children,v="default"}){const s={default:{bg:"#f1f5f9",c:T.textSub},blue:{bg:T.blueL,c:T.blue},green:{bg:T.greenL,c:T.green},red:{bg:T.redL,c:T.red},yellow:{bg:T.yelL,c:T.yellow}}[v]||{bg:"#f1f5f9",c:T.textSub};return<span style={{display:"inline-flex",alignItems:"center",padding:"2px 9px",borderRadius:20,fontSize:11,fontWeight:600,background:s.bg,color:s.c,whiteSpace:"nowrap"}}>{children}</span>;}
function Btn({children,onClick,vnt="ghost",size="sm",disabled,icon,ld}){const s={primary:{bg:T.blue,c:"#fff",b:"#1d4ed8",h:"#1d4ed8"},ghost:{bg:T.white,c:T.textSub,b:T.border,h:T.bg},success:{bg:T.greenL,c:T.green,b:"#bbf7d0",h:"#dcfce7"},danger:{bg:T.redL,c:T.red,b:"#fecaca",h:"#fee2e2"}}[vnt]||{bg:T.white,c:T.textSub,b:T.border,h:T.bg};const[h,setH]=useState(false);const ss=size==="md"?{ht:36,px:"0 18px",fs:13}:{ht:30,px:"0 12px",fs:12};return<button onClick={onClick} disabled={disabled||ld} onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)} style={{height:ss.ht,padding:ss.px,fontSize:ss.fs,fontWeight:600,background:h&&!ld?s.h:s.bg,color:s.c,border:`1px solid ${s.b}`,borderRadius:7,cursor:(disabled||ld)?"not-allowed":"pointer",opacity:(disabled||ld)?.55:1,display:"inline-flex",alignItems:"center",justifyContent:"center",gap:5,transition:"all 0.12s",whiteSpace:"nowrap",fontFamily:"inherit"}}>{ld&&<svg width="13" height="13" viewBox="0 0 24 24" style={{animation:"spin 0.8s linear infinite"}}><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="40 20" strokeLinecap="round"/></svg>}{icon&&!ld&&<span>{icon}</span>}{children}</button>;}
function ST({children,code,actions}){return<div style={{display:"flex",alignItems:"center",gap:8,marginBottom:16,paddingBottom:12,borderBottom:`1px solid ${T.border}`}}><div style={{width:3,height:18,background:T.blue,borderRadius:2}}/><h2 style={{fontSize:15,fontWeight:700,color:T.text}}>{children}</h2>{code&&<span style={{fontSize:11,color:T.textMuted,fontFamily:"monospace",background:T.bg,padding:"1px 6px",borderRadius:4,border:`1px solid ${T.border}`}}>{code}</span>}{actions&&<div style={{marginLeft:"auto",display:"flex",gap:6}}>{actions}</div>}</div>;}
function KPI({label,value,color,icon,sub}){return<div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"12px 16px"}}><div style={{fontSize:10,color:T.textMuted,fontWeight:700,marginBottom:4,textTransform:"uppercase"}}>{icon} {label}</div><div style={{fontSize:22,fontWeight:900,color:color||T.text}}>{value}</div>{sub&&<div style={{fontSize:11,color:T.textMuted,marginTop:2}}>{sub}</div>}</div>;}
function Spin(){return<div style={{textAlign:"center",padding:"32px"}}><svg width="24" height="24" viewBox="0 0 24 24" style={{animation:"spin 0.8s linear infinite"}}><circle cx="12" cy="12" r="10" fill="none" stroke={T.blue} strokeWidth="2.5" strokeDasharray="40 20" strokeLinecap="round"/></svg></div>;}
function Grid({cols,rows,mh=280}){return<div style={{border:`1px solid ${T.border}`,borderRadius:8,overflow:"hidden"}}><div style={{overflowX:"auto",maxHeight:mh}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}><thead><tr>{cols.map((c,i)=><th key={i} style={{padding:"8px 10px",background:T.thBg,borderBottom:`1px solid ${T.borderM}`,color:T.textSub,fontWeight:600,fontSize:10,textAlign:c.align||"center",whiteSpace:"nowrap",width:c.w,position:"sticky",top:0,zIndex:1,textTransform:"uppercase"}}>{c.label}</th>)}</tr></thead><tbody>{rows.length===0?<tr><td colSpan={cols.length} style={{padding:"24px",textAlign:"center",color:T.textMuted}}>📋 데이터가 없습니다</td></tr>:rows.map((row,ri)=><tr key={ri} style={{background:ri%2===0?T.white:"#f8fafc",borderBottom:`1px solid ${T.border}`}}>{cols.map((c,ci)=><td key={ci} style={{padding:"7px 10px",textAlign:c.align||"center",fontSize:12}}>{c.render?c.render(row):row[c.key]}</td>)}</tr>)}</tbody></table></div>{rows.length>0&&<div style={{padding:"5px 12px",background:T.bg,borderTop:`1px solid ${T.border}`,fontSize:11,color:T.textMuted}}>총 <strong style={{color:T.text}}>{rows.length}</strong>건</div>}</div>;}

export function ScreenHakjukExport({ planId=1, schoolCode="DEFAULT" }) {
  const [config, setConfig] = useState({ format:"excel", dept:"", include_pii:false });
  const [executing, setExecuting] = useState(false);
  const [result, setResult] = useState(null);

  const { data: stats, loading: statsLoading } = useLoad(
    () => api("GET", `/transfer/stats/${planId}`),
    [planId]
  );
  const { data: preview, loading: previewLoading, refetch: loadPreview } = useLoad(
    () => api("GET", `/transfer/preview/${planId}`, { params: { dept: config.dept || undefined } }),
    [planId, config.dept]
  );
  const previewRows = (preview?.items && preview.items.length > 0) ? preview.items : MOCK_TRANSFER;

  const execute = async () => {
    if (!confirm(`${previewRows.length}명의 학적을 이관하시겠습니까?`)) return;
    setExecuting(true); setResult(null);
    try {
      const res = await api("POST", "/transfer/execute", { json: {
        plan_id: planId, format: config.format,
        dept: config.dept || null, include_pii: config.include_pii,
        school_code: schoolCode,
      }});
      if (config.format === "api") {
        setResult(res);
      } else {
        setResult({ success: true, message: `학적이관 파일 다운로드 완료 (${previewRows.length}명)` });
      }
    } catch(e) { setResult({ success: false, message: "오류: " + e.message }); }
    finally { setExecuting(false); }
  };

  const cols = [
    { key:"exam_no",    label:"수험번호", w:110, align:"left" },
    { key:"name",       label:"성명",     w:70 },
    { key:"college",    label:"단과대학", w:110, align:"left" },
    { key:"department", label:"모집단위", w:140, align:"left" },
    { key:"student_id", label:"학번",     w:100, render:r => r.student_id
        ? <strong style={{fontFamily:"monospace",color:T.blue}}>{r.student_id}</strong>
        : <span style={{color:T.red,fontSize:11}}>⚠ 미부여</span> },
    { key:"reg_status", label:"등록상태", w:80, render:r => <Badge v="green">{r.reg_status}</Badge> },
    { key:"fee_amount", label:"납부금액", w:110, render:r => r.fee_amount
        ? <span style={{fontFamily:"monospace",fontSize:11}}>{Number(r.fee_amount).toLocaleString()}원</span>
        : <span style={{color:T.textMuted}}>—</span> },
  ];

  return (
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <ST code="ishk100100CR" actions={
        <div style={{display:"flex",gap:6}}>
          <Btn icon="🔍" onClick={loadPreview} ld={previewLoading}>대상 조회</Btn>
          <Btn icon="📤" vnt="primary" size="md" onClick={execute} ld={executing}
            disabled={previewRows.length===0}>학적이관 실행</Btn>
        </div>
      }>학적이관</ST>

      {(() => {
        const s = stats || { total_final: MOCK_TRANSFER.length, with_student_id: MOCK_TRANSFER.filter(r=>r.student_id).length, pending: MOCK_TRANSFER.filter(r=>!r.student_id).length };
        return (
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,marginBottom:14}}>
            <KPI label="최종등록 완료" value={(s.total_final||0).toLocaleString()} color={T.green} icon="✅"/>
            <KPI label="학번 부여됨" value={(s.with_student_id||0).toLocaleString()} color={T.blue} icon="🎓"/>
            <KPI label="학번 미부여" value={(s.pending||0)} color={(s.pending||0)>0?T.red:T.textMuted} icon="⚠"
              sub={(s.pending||0)>0?"학번부여 메뉴에서 먼저 부여하세요":"모두 부여 완료"}/>
          </div>
        );
      })()}

      <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"16px 20px",marginBottom:14}}>
        <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:12}}>이관 설정</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:14}}>
          <div>
            <label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:4,textTransform:"uppercase"}}>파일 형식</label>
            <select value={config.format} onChange={e=>setConfig({...config,format:e.target.value})}
              style={{width:"100%",height:32,padding:"0 8px",fontSize:12,borderRadius:6,border:`1px solid ${T.border}`,outline:"none"}}>
              <option value="excel">Excel (.xlsx)</option>
              <option value="csv">CSV (EUC-KR)</option>
              <option value="api">학사시스템 API 직접 전송</option>
            </select>
          </div>
          <div>
            <label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:4,textTransform:"uppercase"}}>모집단위 필터</label>
            <input value={config.dept} onChange={e=>setConfig({...config,dept:e.target.value})}
              placeholder="전체 (빈칸)" style={{width:"100%",height:32,padding:"0 10px",fontSize:12,borderRadius:6,border:`1px solid ${T.border}`,outline:"none"}}/>
          </div>
          <div>
            <label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:4,textTransform:"uppercase"}}>주민번호 포함 (SUPER_ADMIN)</label>
            <label style={{display:"flex",alignItems:"center",gap:6,height:32,fontSize:12,cursor:"pointer"}}>
              <input type="checkbox" checked={config.include_pii} onChange={e=>setConfig({...config,include_pii:e.target.checked})} style={{accentColor:T.blue}}/>
              주민번호 포함 (암호화 복호화)
            </label>
          </div>
        </div>
      </div>

      {result && (
        <div style={{padding:"10px 16px",background:result.success!==false?T.greenL:T.redL,border:`1px solid ${result.success!==false?"#bbf7d0":"#fecaca"}`,borderRadius:8,fontSize:12,color:result.success!==false?T.green:T.red,marginBottom:14,fontWeight:600}}>
          {result.success!==false?"✅":"❌"} {result.message || (result.transferred ? `이관 완료: ${result.transferred}명 / 오류: ${result.errors?.length||0}건` : "")}
        </div>
      )}

      <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:8}}>
        이관 대상 미리보기 <span style={{fontSize:11,color:T.textMuted,fontWeight:400}}>({previewRows.length.toLocaleString()}명)</span>
      </div>
      {previewLoading ? <Spin/> : <Grid cols={cols} rows={previewRows} mh={360}/>}
    </div>
  );
}

export function ScreenHakjukCheck({ planId=1 }) {
  const { data: history, loading, refetch } = useLoad(
    () => api("GET", `/transfer/history/${planId}`),
    [planId]
  );
  const rows = (Array.isArray(history) && history.length > 0) ? history : MOCK_CHECK;

  const histCols = [
    { key:"upload_type", label:"이관 유형", w:100, render:r=><Badge v="blue">{r.upload_type}</Badge> },
    { key:"filename",    label:"파일명",   w:200, align:"left" },
    { key:"total_count", label:"전체",     w:60 },
    { key:"ok_count",    label:"성공",     w:60, render:r=><strong style={{color:T.green}}>{r.ok_count}</strong> },
    { key:"status",      label:"상태",     w:80, render:r=><Badge v={r.status==="DONE"?"green":"red"}>{r.status}</Badge> },
    { key:"uploaded_at", label:"이관일시", w:150, align:"left", render:r=><span style={{fontSize:11}}>{r.uploaded_at?.slice(0,16)}</span> },
  ];

  return (
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <ST code="ishk100200CR" actions={<Btn icon="🔍" onClick={refetch} ld={loading}>조회</Btn>}>이관 결과 확인</ST>
      {rows.length === 0 && !loading ? (
        <div style={{textAlign:"center",padding:"40px",color:T.textMuted}}>
          <div style={{fontSize:32,marginBottom:8}}>📭</div>
          <div style={{fontSize:13}}>학적이관 이력이 없습니다</div>
          <div style={{fontSize:11,marginTop:4}}>학적이관 메뉴에서 이관을 실행하면 이력이 표시됩니다</div>
        </div>
      ) : loading ? <Spin/> : <Grid cols={histCols} rows={rows} mh={400}/>}
    </div>
  );
}

export default function TransferModule({ planId, schoolCode }) {
  const [page, setPage] = useState("export");
  const P = [{id:"export",l:"학적이관"},{id:"check",l:"이관결과확인"}];
  return (
    <div style={{fontFamily:"'Noto Sans KR',-apple-system,sans-serif",background:T.bg,minHeight:"100vh",padding:"20px 24px"}}>
      <style>{`@keyframes fadeSlide{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}} @keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <div style={{display:"flex",gap:2,borderBottom:`1px solid ${T.border}`,marginBottom:20}}>
        {P.map(p=><button key={p.id} onClick={()=>setPage(p.id)} style={{padding:"9px 20px",fontSize:12,fontWeight:page===p.id?700:400,background:"transparent",border:"none",borderBottom:`2px solid ${page===p.id?T.blue:"transparent"}`,color:page===p.id?T.blue:T.textSub,cursor:"pointer",marginBottom:-1}}>{p.l}</button>)}
      </div>
      {page==="export" && <ScreenHakjukExport planId={planId} schoolCode={schoolCode}/>}
      {page==="check"  && <ScreenHakjukCheck  planId={planId}/>}
    </div>
  );
}
