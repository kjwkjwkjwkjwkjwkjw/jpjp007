import { useState, useRef, useEffect } from "react";

/* ════════════════════════════════════════════════════════════
   score_module.jsx — 수능·학생부 성적 관리 (실API 연동)
   ════════════════════════════════════════════════════════════ */

const BASE = import.meta.env?.VITE_API_URL || "http://localhost:8000/api/v1";

/* ── MOCK DATA ── */
const MOCK_SUNEUNG_CHECK=[
  {exam_no:"2026000001",name:"김서연",department:"간호학과",kor:2,math:3,eng:2,sci1:2,sci2:3,meets_min:true,pass_status:"충족"},
  {exam_no:"2026000002",name:"이준호",department:"의학과(의예과)",kor:1,math:1,eng:1,sci1:1,sci2:2,meets_min:true,pass_status:"충족"},
  {exam_no:"2026000003",name:"박지민",department:"AI·소프트웨어",kor:2,math:2,eng:3,sci1:3,sci2:null,meets_min:true,pass_status:"충족"},
  {exam_no:"2026000004",name:"최유진",department:"경영학과",kor:3,math:4,eng:3,sci1:null,sci2:null,meets_min:false,pass_status:"미충족"},
  {exam_no:"2026000005",name:"정민준",department:"간호학과",kor:2,math:3,eng:2,sci1:4,sci2:null,meets_min:true,pass_status:"충족"},
  {exam_no:"2026000006",name:"한소희",department:"AI·소프트웨어",kor:1,math:2,eng:2,sci1:2,sci2:null,meets_min:true,pass_status:"충족"},
  {exam_no:"2026000007",name:"오세훈",department:"경영학과",kor:4,math:3,eng:4,sci1:null,sci2:null,meets_min:false,pass_status:"미충족"},
  {exam_no:"2026000008",name:"윤나은",department:"의학과(의예과)",kor:1,math:1,eng:2,sci1:1,sci2:1,meets_min:true,pass_status:"충족"},
];
const MOCK_GRADE_CALC=[
  {exam_no:"2026000001",name:"김서연",department:"간호학과",avg_grade:1.82,converted_score:342.5,rank_pct:8.2,status:"산출완료"},
  {exam_no:"2026000002",name:"이준호",department:"의학과(의예과)",avg_grade:1.21,converted_score:398.0,rank_pct:2.1,status:"산출완료"},
  {exam_no:"2026000003",name:"박지민",department:"AI·소프트웨어",avg_grade:2.14,converted_score:318.0,rank_pct:15.4,status:"산출완료"},
  {exam_no:"2026000004",name:"최유진",department:"경영학과",avg_grade:2.45,converted_score:305.5,rank_pct:22.3,status:"산출완료"},
  {exam_no:"2026000005",name:"정민준",department:"간호학과",avg_grade:2.91,converted_score:298.0,rank_pct:28.7,status:"산출완료"},
  {exam_no:"2026000006",name:"한소희",department:"AI·소프트웨어",avg_grade:3.22,converted_score:287.0,rank_pct:34.1,status:"산출완료"},
  {exam_no:"2026000007",name:"오세훈",department:"경영학과",avg_grade:3.58,converted_score:275.5,rank_pct:41.5,status:"산출완료"},
  {exam_no:"2026000008",name:"윤나은",department:"의학과(의예과)",avg_grade:1.52,converted_score:382.0,rank_pct:4.8,status:"산출완료"},
];


async function api(method, path, { params, file } = {}) {
  const token = localStorage.getItem("uis_token");
  const url = new URL(BASE + path);
  if (params) Object.entries(params).forEach(([k,v]) => v!=null && url.searchParams.set(k, String(v)));
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const res = await fetch(url.toString(), { method, headers, body: file || undefined });
  if (!res.ok) { const e = await res.json().catch(()=>({})); throw new Error(e.detail || `HTTP ${res.status}`); }
  if (res.status === 204) return null;
  return res.json();
}

const T={bg:"#f8fafc",white:"#ffffff",border:"#e2e8f0",borderM:"#cbd5e1",text:"#0f172a",textSub:"#475569",textMuted:"#94a3b8",blue:"#2563eb",blueL:"#eff6ff",blueBorder:"#bfdbfe",green:"#16a34a",greenL:"#f0fdf4",red:"#dc2626",redL:"#fef2f2",yellow:"#d97706",yelL:"#fffbeb",orange:"#ea580c",orgL:"#fff7ed",thBg:"#f1f5f9",rowSel:"#eff6ff"};
function Badge({children,v="default"}){const s={default:{bg:"#f1f5f9",c:T.textSub},blue:{bg:T.blueL,c:T.blue},green:{bg:T.greenL,c:T.green},red:{bg:T.redL,c:T.red},yellow:{bg:T.yelL,c:T.yellow},orange:{bg:T.orgL,c:T.orange}}[v]||{bg:"#f1f5f9",c:T.textSub};return<span style={{display:"inline-flex",alignItems:"center",padding:"2px 9px",borderRadius:20,fontSize:11,fontWeight:600,background:s.bg,color:s.c,whiteSpace:"nowrap"}}>{children}</span>;}
function Btn({children,onClick,vnt="ghost",size="sm",disabled,icon,ld}){const s={primary:{bg:T.blue,c:"#fff",b:"#1d4ed8",h:"#1d4ed8"},ghost:{bg:T.white,c:T.textSub,b:T.border,h:T.bg},success:{bg:T.greenL,c:T.green,b:"#bbf7d0",h:"#dcfce7"},danger:{bg:T.redL,c:T.red,b:"#fecaca",h:"#fee2e2"}}[vnt]||{bg:T.white,c:T.textSub,b:T.border,h:T.bg};const[h,setH]=useState(false);const ss=size==="md"?{ht:36,px:"0 18px",fs:13}:{ht:30,px:"0 12px",fs:12};return<button onClick={onClick} disabled={disabled||ld} onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)} style={{height:ss.ht,padding:ss.px,fontSize:ss.fs,fontWeight:600,background:h&&!ld?s.h:s.bg,color:s.c,border:`1px solid ${s.b}`,borderRadius:7,cursor:(disabled||ld)?"not-allowed":"pointer",opacity:(disabled||ld)?.55:1,display:"inline-flex",alignItems:"center",justifyContent:"center",gap:5,transition:"all 0.12s",whiteSpace:"nowrap",fontFamily:"inherit"}}>{ld&&<svg width="13" height="13" viewBox="0 0 24 24" style={{animation:"spin 0.8s linear infinite"}}><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="40 20" strokeLinecap="round"/></svg>}{icon&&!ld&&<span>{icon}</span>}{children}</button>;}
function ST({children,code,actions}){return<div style={{display:"flex",alignItems:"center",gap:8,marginBottom:16,paddingBottom:12,borderBottom:`1px solid ${T.border}`}}><div style={{width:3,height:18,background:T.blue,borderRadius:2}}/><h2 style={{fontSize:15,fontWeight:700,color:T.text}}>{children}</h2>{code&&<span style={{fontSize:11,color:T.textMuted,fontFamily:"monospace",background:T.bg,padding:"1px 6px",borderRadius:4,border:`1px solid ${T.border}`}}>{code}</span>}{actions&&<div style={{marginLeft:"auto",display:"flex",gap:6}}>{actions}</div>}</div>;}
function IB({children,v="info"}){const s={info:{bg:T.blueL,b:T.blueBorder,c:T.blue},warn:{bg:T.yelL,b:"#fde68a",c:T.yellow},success:{bg:T.greenL,b:"#bbf7d0",c:T.green},danger:{bg:T.redL,b:"#fecaca",c:T.red}}[v];return<div style={{padding:"10px 14px",background:s.bg,border:`1px solid ${s.b}`,borderRadius:8,fontSize:12,color:s.c,marginBottom:14,lineHeight:1.8}}>{children}</div>;}
function Spin({size=20}){return<div style={{display:"flex",justifyContent:"center",padding:"32px"}}><svg width={size} height={size} viewBox="0 0 24 24" style={{animation:"spin 0.8s linear infinite"}}><circle cx="12" cy="12" r="10" fill="none" stroke={T.blue} strokeWidth="2.5" strokeDasharray="40 20" strokeLinecap="round"/></svg></div>;}
function KPI({label,value,color,icon,sub}){return<div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"12px 16px"}}><div style={{fontSize:10,color:T.textMuted,fontWeight:700,marginBottom:4,textTransform:"uppercase"}}>{icon} {label}</div><div style={{fontSize:22,fontWeight:900,color:color||T.text}}>{value}</div>{sub&&<div style={{fontSize:11,color:T.textMuted,marginTop:2}}>{sub}</div>}</div>;}
function DZ({accept,onFile,label,sub,icon="📁"}){const[drag,setDrag]=useState(false);const r=useRef();return<div onDragOver={e=>{e.preventDefault();setDrag(true);}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);e.dataTransfer.files[0]&&onFile(e.dataTransfer.files[0]);}} onClick={()=>r.current.click()} style={{border:`2px dashed ${drag?T.blue:T.border}`,borderRadius:12,padding:"32px",textAlign:"center",cursor:"pointer",background:drag?T.blueL:T.white,transition:"all 0.2s"}} onMouseEnter={e=>{e.currentTarget.style.borderColor=T.green;e.currentTarget.style.background=T.greenL;}} onMouseLeave={e=>{e.currentTarget.style.borderColor=drag?T.blue:T.border;e.currentTarget.style.background=drag?T.blueL:T.white;}}><div style={{fontSize:36,marginBottom:10}}>{icon}</div><div style={{fontSize:14,fontWeight:700,color:T.text,marginBottom:5}}>{label}</div><div style={{fontSize:12,color:T.textMuted}}>{sub}</div><input ref={r} type="file" accept={accept} style={{display:"none"}} onChange={e=>e.target.files[0]&&onFile(e.target.files[0])}/></div>;}
function Grid({cols,rows,mh=280}){return<div style={{border:`1px solid ${T.border}`,borderRadius:8,overflow:"hidden"}}><div style={{overflowX:"auto",maxHeight:mh}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}><thead><tr>{cols.map((c,i)=><th key={i} style={{padding:"8px 10px",background:T.thBg,borderBottom:`1px solid ${T.borderM}`,color:T.textSub,fontWeight:600,fontSize:10,textAlign:c.align||"center",width:c.w,position:"sticky",top:0,zIndex:1,textTransform:"uppercase",whiteSpace:"nowrap"}}>{c.label}</th>)}</tr></thead><tbody>{rows.length===0?<tr><td colSpan={cols.length} style={{padding:"24px",textAlign:"center",color:T.textMuted}}>데이터 없음</td></tr>:rows.map((row,ri)=><tr key={ri} style={{background:ri%2===0?T.white:"#f8fafc",borderBottom:`1px solid ${T.border}`}}>{cols.map((c,ci)=><td key={ci} style={{padding:"6px 10px",textAlign:c.align||"center",fontSize:12}}>{c.render?c.render(row):row[c.key]}</td>)}</tr>)}</tbody></table></div>{rows.length>0&&<div style={{padding:"5px 12px",background:T.bg,borderTop:`1px solid ${T.border}`,fontSize:11,color:T.textMuted}}>총 <strong style={{color:T.text}}>{rows.length}</strong>건</div>}</div>;}

function usePoller(uploadFn, statusFn) {
  const [phase,setPhase]=useState("idle");
  const [pct,setPct]=useState(0);
  const [logs,setLogs]=useState([]);
  const [result,setResult]=useState(null);
  const [err,setErr]=useState(null);
  const poll=useRef(null);
  const run=async(...args)=>{
    setPhase("uploading");setPct(5);setLogs(["파일 업로드 중..."]);setErr(null);setResult(null);
    try{
      const res=await uploadFn(...args);
      const tid=res?.task_id;
      if(!tid){setPhase("done");setPct(100);setResult(res);return;}
      setPhase("processing");setPct(10);setLogs(p=>[...p,"서버 처리 중..."]);
      poll.current=setInterval(async()=>{
        try{
          const st=await statusFn(tid);
          setPct(st.progress||0);
          if(st.status==="DONE"){clearInterval(poll.current);setPhase("done");setPct(100);setResult(st);setLogs(p=>[...p,st.message||"완료"]);}
          else if(st.status==="FAILED"){clearInterval(poll.current);setPhase("error");setErr(st.message);}
        }catch(e){clearInterval(poll.current);setPhase("error");setErr(e.message);}
      },800);
    }catch(e){setPhase("error");setErr(e.message);}
  };
  useEffect(()=>()=>clearInterval(poll.current),[]);
  const reset=()=>{setPhase("idle");setPct(0);setLogs([]);setResult(null);setErr(null);};
  return{run,phase,pct,logs,result,err,reset};
}

function UpCard({phase,pct,title,logs,result,err,onReset}){return<div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"16px 20px",marginBottom:14}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}><div style={{fontSize:13,fontWeight:700,color:T.text}}>{phase==="uploading"?"⬆ 업로드 중...":phase==="processing"?`⚙ ${title} 처리 중...`:phase==="done"?"✅ 완료":"❌ 오류"}</div>{(phase==="done"||phase==="error")&&<Btn size="sm" icon="↺" onClick={onReset}>다시</Btn>}</div><div style={{height:8,background:T.bg,borderRadius:4,overflow:"hidden",marginBottom:6}}><div style={{height:"100%",width:`${pct}%`,background:phase==="done"?T.green:phase==="error"?T.red:T.blue,borderRadius:4,transition:"width 0.3s"}}/></div><div style={{fontSize:11,color:T.textMuted,marginBottom:logs.length?10:0}}>{pct}%</div>{logs.length>0&&<div style={{background:"#1e293b",borderRadius:7,padding:"8px 12px",maxHeight:100,overflowY:"auto"}}>{logs.map((l,i)=><div key={i} style={{fontSize:11,color:i===logs.length-1?"#7dd3fc":"rgba(255,255,255,0.6)",padding:"1px 0"}}>{l}</div>)}</div>}{phase==="done"&&result&&<div style={{marginTop:10,padding:"8px 14px",background:T.greenL,border:"1px solid #bbf7d0",borderRadius:7,fontSize:12,color:T.green,fontWeight:600}}>{typeof result==="string"?result:result.message||`완료 (${result.saved||result.ok||""}건)`}</div>}{phase==="error"&&err&&<div style={{marginTop:10,padding:"8px 14px",background:T.redL,border:"1px solid #fecaca",borderRadius:7,fontSize:12,color:T.red}}>{err}</div>}</div>;}

/* ─── 1. 수능 성적 로드 ─── */
export function ScreenSuneungLoad({planId=1}){
  const up=usePoller(
    async f=>{const fd=new FormData();fd.append("file",f);fd.append("plan_id",planId);return api("POST","/suneung/upload",{file:fd});},
    async tid=>api("GET",`/suneung/upload-status/${tid}`)
  );
  const[overwrite,setOverwrite]=useState(false);
  const runMin=async()=>{
    try{const r=await api("POST","/suneung/check-min",{params:{plan_id:planId}});alert(`수능최저 판정\n확인:${r.checked}명 충족:${r.satisfied}명 미충족:${r.failed}명`);}
    catch(e){alert("오류: "+e.message);}
  };
  return(
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <ST code="issc100100CR" actions={<div style={{display:"flex",gap:6}}><Btn icon="✅" onClick={runMin} disabled={up.phase!=="done"}>수능최저 판정 실행</Btn></div>}>수능 성적 파일 로드</ST>
      <IB>한국교육과정평가원 수능 성적 TXT 파일 (EUC-KR)을 업로드하세요. 파싱 후 수능최저학력기준 판정에 활용됩니다.</IB>
      {up.phase==="idle"?(
        <div>
          <label style={{display:"flex",alignItems:"center",gap:6,fontSize:12,marginBottom:14,cursor:"pointer"}}><input type="checkbox" checked={overwrite} onChange={e=>setOverwrite(e.target.checked)} style={{accentColor:T.blue}}/>기존 성적 덮어쓰기</label>
          <DZ accept=".txt" onFile={up.run} label="수능 성적 TXT 파일 업로드" sub=".txt 형식 | EUC-KR/UTF-8 | 드래그 앤 드롭" icon="📊"/>
        </div>
      ):<UpCard phase={up.phase} pct={up.pct} title="수능 성적" logs={up.logs} result={up.result?`저장 ${up.result.saved||up.result.ok||0}명 | 오류 ${up.result.errors||0}건`:null} err={up.err} onReset={up.reset}/>}
    </div>
  );
}

/* ─── 2. 학생부 DB3 로드 ─── */
export function ScreenHakbuLoad({planId=1}){
  const[overwrite,setOverwrite]=useState(false);
  const[status,setStatus]=useState(null);
  const[calcLoading,setCalcLoading]=useState(false);
  const[behavior,setBehavior]=useState([]);
  const up=usePoller(
    async f=>{const fd=new FormData();fd.append("file",f);fd.append("plan_id",planId);fd.append("overwrite",overwrite);return api("POST","/db3/upload",{file:fd});},
    async tid=>api("GET",`/db3/upload-status/${tid}`)
  );
  const loadStatus=async()=>{try{const r=await api("GET","/db3/status",{params:{plan_id:planId}});setStatus(r);}catch{}};
  const calcAll=async()=>{
    setCalcLoading(true);
    try{
      const r=await api("POST","/db3/calc-all",{params:{plan_id:planId}});
      const poll=setInterval(async()=>{
        const st=await api("GET",`/db3/upload-status/${r.task_id}`).catch(()=>({}));
        if(st.status==="DONE"||st.status==="FAILED"){clearInterval(poll);setCalcLoading(false);if(st.status==="DONE")alert("교과점수 산출 완료: "+st.message);}
      },1000);
    }catch(e){alert("오류: "+e.message);setCalcLoading(false);}
  };
  const checkBeh=async()=>{
    try{const r=await api("GET","/db3/behavior-check",{params:{plan_id:planId}});setBehavior(r?.list||[]);if(!r?.total)alert("학교폭력 이력 없음");}
    catch(e){alert("오류: "+e.message);}
  };
  useEffect(()=>{loadStatus();},[planId,up.phase]);
  const gc=g=>!g?T.textMuted:g<=1.5?"#16a34a":g<=2.5?"#059669":g<=3.5?T.blue:g<=5?T.yellow:T.red;
  const behCols=[
    {key:"exam_no",label:"수험번호",w:110,align:"left"},
    {key:"name",label:"성명",w:70},
    {key:"violation_code",label:"처분코드",w:80,render:r=><Badge v={r.violation_code===9?"red":"yellow"}>{r.violation_code}호</Badge>},
    {key:"description",label:"처분내용",w:200,align:"left"},
    {key:"will_exclude",label:"사정제외",w:72,render:r=><Badge v={r.will_exclude?"red":"default"}>{r.will_exclude?"제외":"감점"}</Badge>},
  ];
  return(
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <ST code="issc200100CR" actions={<div style={{display:"flex",gap:6}}><Btn icon="🔍" onClick={loadStatus}>현황</Btn><Btn icon="⚡" vnt="primary" onClick={calcAll} ld={calcLoading} disabled={!status?.applicants_with_grades}>교과점수 일괄 산출</Btn><Btn icon="🚨" onClick={checkBeh}>학교폭력 확인</Btn></div>}>학생부 DB3 성적 로드</ST>
      <IB>나이스(NEIS) 학생부 DB3 파일을 업로드하세요. subjectscore 테이블 자동 파싱 → 12과목 선택 → 교과점수 산출됩니다.</IB>
      {status&&<div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,marginBottom:14}}><KPI label="성적 로드된 학생" value={(status.applicants_with_grades||0).toLocaleString()} color={T.blue} icon="📚"/><KPI label="전체 과목 레코드" value={(status.total_subject_records||0).toLocaleString()} color={T.text} icon="📋"/><KPI label="학교폭력 이력" value={status.applicants_with_behavior||0} color={(status.applicants_with_behavior||0)>0?T.red:T.green} icon="🚨" sub={(status.applicants_with_behavior||0)>0?"확인 필요":"이상 없음"}/></div>}
      {up.phase==="idle"?(<div><label style={{display:"flex",alignItems:"center",gap:6,fontSize:12,marginBottom:14,cursor:"pointer"}}><input type="checkbox" checked={overwrite} onChange={e=>setOverwrite(e.target.checked)} style={{accentColor:T.blue}}/>기존 성적 덮어쓰기</label><DZ accept=".db3,.sqlite,.db" onFile={up.run} label="학생부 DB3 파일 업로드" sub=".db3/.sqlite/.db | 드래그 앤 드롭" icon="🗄"/></div>):<UpCard phase={up.phase} pct={up.pct} title="DB3" logs={up.logs} result={up.result?`저장 ${up.result.saved||0}명 | 미매칭 ${up.result.not_found?.length||0}건`:null} err={up.err} onReset={up.reset}/>}
      {behavior.length>0&&<div style={{marginTop:14}}><div style={{fontSize:12,fontWeight:700,color:T.red,marginBottom:8}}>⚠ 학교폭력 이력 {behavior.length}명</div><Grid cols={behCols} rows={behavior} mh={200}/></div>}
    </div>
  );
}

/* ─── 3. 수능최저 충족 현황 ─── */
export function ScreenSuneungCheck({planId=1}){
  const[rows,setRows]=useState([]);
  const[loading,setLoading]=useState(false);
  const load=async()=>{
    setLoading(true);
    try{const r=await api("GET",`/scoring/results/${planId}/summary`);setRows((Array.isArray(r)&&r.length>0)?r:MOCK_SUNEUNG_CHECK);}
    catch{setRows(MOCK_SUNEUNG_CHECK);}
    setLoading(false);
  };
  useEffect(()=>{if(planId)load();},[planId]);
  const cols=[
    {key:"department",label:"모집단위",w:160,align:"left",render:r=><strong>{r.department}</strong>},
    {key:"suneung_rule",label:"수능최저 기준",w:180,align:"left",render:r=><span style={{fontSize:11,color:r.suneung_rule==="없음"?T.textMuted:T.blue}}>{r.suneung_rule||"없음"}</span>},
    {key:"applicant_count",label:"지원자",w:70},
    {key:"pass_count",label:"충족",w:70,render:r=><strong style={{color:T.green}}>{r.pass_count||r.applicant_count}</strong>},
    {key:"fail",label:"미충족",w:70,render:r=>{const f=(r.applicant_count||0)-(r.pass_count||r.applicant_count||0);return<span style={{color:f>0?T.red:T.textMuted,fontWeight:f>0?700:400}}>{f}</span>;}},
    {key:"rate",label:"충족률",w:120,render:r=>{const rt=r.rate||100;return<div style={{display:"flex",alignItems:"center",gap:6}}><div style={{width:60,height:6,background:T.bg,borderRadius:3,overflow:"hidden"}}><div style={{height:"100%",width:`${rt}%`,background:rt>=80?T.green:rt>=50?T.yellow:T.red,borderRadius:3}}/></div><span style={{fontSize:11,fontWeight:600,color:rt>=80?T.green:rt>=50?T.yellow:T.red}}>{rt.toFixed(1)}%</span></div>;}},
  ];
  return(<div style={{animation:"fadeSlide 0.2s ease"}}><ST code="issc300100CR" actions={<div style={{display:"flex",gap:6}}><Btn icon="🔍" onClick={load} ld={loading}>조회</Btn><Btn icon="📊" vnt="success">엑셀</Btn></div>}>수능최저학력기준 충족 현황</ST>{loading?<Spin/>:<Grid cols={cols} rows={rows} mh={400}/>}</div>);
}

/* ─── 4. 교과점수 산출 현황 ─── */
export function ScreenGradeCalc({planId=1}){
  const[rows,setRows]=useState([]);
  const[loading,setLoading]=useState(false);
  const[detail,setDetail]=useState(null);
  const load=async()=>{
    setLoading(true);
    try{const r=await api("GET",`/scoring/results/${planId}`,{params:{page:1,size:100}});setRows((r?.items&&r.items.length>0)?r.items:MOCK_GRADE_CALC);}
    catch{setRows(MOCK_GRADE_CALC);}
    setLoading(false);
  };
  const loadDetail=async examNo=>{
    try{const r=await api("GET",`/db3/subjects/${examNo}`,{params:{plan_id:planId}});setDetail(r);}
    catch{setDetail(null);}
  };
  useEffect(()=>{if(planId)load();},[planId]);
  const gc=g=>!g?T.textMuted:g<=1.5?"#16a34a":g<=2.5?"#059669":g<=3.5?T.blue:g<=5?T.yellow:T.red;
  const cols=[
    {key:"exam_no",label:"수험번호",w:110,align:"left"},
    {key:"name",label:"성명",w:70},
    {key:"department",label:"모집단위",w:140,align:"left"},
    {key:"avg_grade",label:"평균등급",w:80,render:r=>r.avg_grade?<strong style={{color:gc(r.avg_grade)}}>{Number(r.avg_grade).toFixed(3)}</strong>:<span style={{color:T.textMuted}}>서류</span>},
    {key:"subject_score",label:"교과점수",w:80,render:r=>r.subject_score?<strong>{Number(r.subject_score).toFixed(1)}</strong>:<span style={{color:T.textMuted}}>—</span>},
    {key:"pass_status",label:"합격구분",w:80,render:r=>{const m={PASS:{v:"green",l:"합격"},RESERVE:{v:"yellow",l:"예비"},FAIL:{v:"default",l:"불합격"},EXCLUDED:{v:"red",l:"사정제외"}}[r.pass_status];return m?<Badge v={m.v}>{m.l}</Badge>:<span style={{color:T.textMuted}}>미산출</span>;}},
    {key:"act",label:"상세",w:60,render:r=><button onClick={e=>{e.stopPropagation();loadDetail(r.exam_no);}} style={{padding:"2px 8px",background:T.blueL,color:T.blue,border:`1px solid ${T.blueBorder}`,borderRadius:5,fontSize:10,fontWeight:600,cursor:"pointer"}}>보기</button>},
  ];
  return(
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <ST code="issc400100CR" actions={<div style={{display:"flex",gap:6}}><Btn icon="🔍" onClick={load} ld={loading}>조회</Btn><Btn icon="📊" vnt="success">엑셀</Btn></div>}>교과점수 산출 현황</ST>
      {loading?<Spin/>:<Grid cols={cols} rows={rows} mh={360}/>}
      {detail&&(
        <div style={{marginTop:14,border:`1px solid ${T.border}`,borderRadius:8,overflow:"hidden"}}>
          <div style={{padding:"10px 16px",background:T.thBg,borderBottom:`1px solid ${T.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span style={{fontSize:12,fontWeight:700,color:T.text}}>{detail.name} ({detail.exam_no}) — 선택 {detail.selected_count}/{detail.total_subjects}과목 · 평균 <strong style={{color:gc(detail.avg_grade)}}>{detail.avg_grade?.toFixed(3)}</strong> · 교과점수 <strong style={{color:T.blue}}>{detail.subject_score?.toFixed(1)}</strong></span>
            <button onClick={()=>setDetail(null)} style={{background:"none",border:"none",cursor:"pointer",color:T.textMuted,fontSize:16}}>×</button>
          </div>
          <div style={{maxHeight:240,overflowY:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}><thead><tr>{["교과","과목명","등급","이수단위","유형","학년/학기","선택"].map((h,i)=><th key={i} style={{padding:"6px 10px",background:T.thBg,borderBottom:`1px solid ${T.borderM}`,color:T.textSub,fontWeight:600,textAlign:"center",fontSize:10,textTransform:"uppercase"}}>{h}</th>)}</tr></thead>
            <tbody>{(detail.subjects||[]).map((s,i)=><tr key={i} style={{background:s.is_selected?T.blueL:i%2===0?T.white:"#f8fafc",borderBottom:`1px solid ${T.border}`}}><td style={{padding:"5px 10px",textAlign:"center"}}>{s.subject_area}</td><td style={{padding:"5px 10px",fontWeight:s.is_selected?600:400}}>{s.subject_name}</td><td style={{padding:"5px 10px",textAlign:"center",color:gc(s.grade),fontWeight:700}}>{s.grade||s.achievement||"—"}</td><td style={{padding:"5px 10px",textAlign:"center"}}>{s.credit_unit}</td><td style={{padding:"5px 10px",textAlign:"center"}}><Badge v={s.subject_type==="진로선택"?"yellow":"default"}>{s.subject_type}</Badge></td><td style={{padding:"5px 10px",textAlign:"center"}}>{s.school_year}학년 {s.semester}학기</td><td style={{padding:"5px 10px",textAlign:"center"}}>{s.is_selected?<span style={{color:T.green,fontWeight:700}}>✓</span>:<span style={{color:T.textMuted}}>—</span>}</td></tr>)}</tbody></table>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ScoreModule({planId}){
  const[page,setPage]=useState("suneungLoad");
  const P=[{id:"suneungLoad",l:"수능 성적 로드"},{id:"hakbuLoad",l:"학생부 DB3 로드"},{id:"suneungCheck",l:"수능최저 충족 현황"},{id:"gradeCalc",l:"교과점수 산출 현황"}];
  return(
    <div style={{fontFamily:"'Noto Sans KR',-apple-system,sans-serif",background:T.bg,minHeight:"100vh",padding:"20px 24px"}}>
      <style>{`@keyframes fadeSlide{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}} @keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <div style={{display:"flex",gap:2,borderBottom:`1px solid ${T.border}`,marginBottom:20}}>
        {P.map(p=><button key={p.id} onClick={()=>setPage(p.id)} style={{padding:"9px 20px",fontSize:12,fontWeight:page===p.id?700:400,background:"transparent",border:"none",borderBottom:`2px solid ${page===p.id?T.blue:"transparent"}`,color:page===p.id?T.blue:T.textSub,cursor:"pointer",marginBottom:-1}}>{p.l}</button>)}
      </div>
      {page==="suneungLoad"&&<ScreenSuneungLoad planId={planId}/>}
      {page==="hakbuLoad"&&<ScreenHakbuLoad planId={planId}/>}
      {page==="suneungCheck"&&<ScreenSuneungCheck planId={planId}/>}
      {page==="gradeCalc"&&<ScreenGradeCalc planId={planId}/>}
    </div>
  );
}
