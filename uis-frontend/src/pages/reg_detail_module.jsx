import { useState, useEffect, useCallback, useRef , useMemo } from "react";
const BASE=import.meta.env?.VITE_API_URL||"http://localhost:8000/api/v1";
async function api(method,path,opts={}){const token=localStorage.getItem("uis_token");const url=new URL(BASE+path);if(opts.params)Object.entries(opts.params).forEach(([k,v])=>v!=null&&url.searchParams.set(k,String(v)));const headers=token?{Authorization:`Bearer ${token}`}:{};if(opts.json)headers["Content-Type"]="application/json";const res=await fetch(url.toString(),{method,headers,body:opts.file||(opts.json?JSON.stringify(opts.json):undefined)});if(!res.ok){const e=await res.json().catch(()=>({}));throw new Error(e.detail||`HTTP ${res.status}`);}if(res.status===204)return null;return res.json();}
function useLoad(fn,deps=[]){const[data,setData]=useState(null);const[loading,setLoading]=useState(false);const[error,setError]=useState(null);const run=useCallback(async()=>{setLoading(true);setError(null);try{setData(await fn());}catch(e){setError(e.message);}finally{setLoading(false);}},deps);useEffect(()=>{run();},[run]);return{data,loading,error,refetch:run,setData};}

/* ════════════════════════════════════════════════════════════
   등록관리 세부 모듈
   ─ 학번 부여 관리
   ─ 등록금 납부 현황 (은행 결과 파일 업로드 방식)
   ─ 온라인 문서등록 현황
   ─ 지원현황 통계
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
function DataGrid({ cols, rows, selRow, onSelect, maxHeight=280 }) {
  return <div style={{border:`1px solid ${T.border}`,borderRadius:8,overflow:"hidden"}}><div style={{overflowX:"auto",maxHeight}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}><thead><tr>{cols.map((c,i)=><th key={i} style={{padding:"8px 10px",background:T.thBg,borderBottom:`1px solid ${T.borderM}`,color:T.textSub,fontWeight:600,fontSize:10,textAlign:c.align||"center",whiteSpace:"nowrap",width:c.w,position:"sticky",top:0,zIndex:1,textTransform:"uppercase",letterSpacing:"0.04em"}}>{c.label}</th>)}</tr></thead><tbody>{rows.length===0?<tr><td colSpan={cols.length} style={{padding:"28px",textAlign:"center",color:T.textMuted}}><div style={{fontSize:22,marginBottom:6}}>📋</div>데이터가 없습니다</td></tr>:rows.map((row,ri)=><tr key={ri} onClick={()=>onSelect?.(row,ri)} style={{background:selRow===ri?T.rowSel:ri%2===0?T.white:"#f8fafc",borderBottom:`1px solid ${selRow===ri?T.rowSelBord:T.border}`,cursor:onSelect?"pointer":"default"}} onMouseEnter={e=>{if(selRow!==ri)e.currentTarget.style.background="#f0f4ff";}} onMouseLeave={e=>{e.currentTarget.style.background=selRow===ri?T.rowSel:ri%2===0?T.white:"#f8fafc";}}>{cols.map((c,ci)=><td key={ci} style={{padding:"6px 10px",textAlign:c.align||"center",fontSize:12,color:T.text}}>{c.render?c.render(row,ri):row[c.key]}</td>)}</tr>)}</tbody></table></div>{rows.length>0&&<div style={{padding:"5px 12px",background:T.bg,borderTop:`1px solid ${T.border}`,fontSize:11,color:T.textMuted}}>총 <strong style={{color:T.text}}>{rows.length}</strong>건</div>}</div>;
}
function KpiCard({ label, value, sub, color, icon }) {
  return <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"12px 16px"}}><div style={{fontSize:10,color:T.textMuted,fontWeight:700,marginBottom:4,textTransform:"uppercase",display:"flex",gap:4,alignItems:"center"}}>{icon} {label}</div><div style={{fontSize:24,fontWeight:900,color:color||T.text}}>{value}</div>{sub&&<div style={{fontSize:11,color:T.textMuted,marginTop:2}}>{sub}</div>}</div>;
}
function ProgressBar({ value, max, color }) {
  const pct = max > 0 ? Math.min((value/max)*100, 100) : 0;
  return <div style={{height:6,background:T.bg,borderRadius:3,overflow:"hidden",flex:1}}><div style={{height:"100%",width:`${pct}%`,background:color||T.blue,borderRadius:3,transition:"width 0.5s"}}/></div>;
}
const won = n => n != null ? `${n.toLocaleString()}원` : "—";

/* ── 공통 샘플 등록자 데이터 ── */
const FINAL_LIST = [
  {no:1, examNo:"2026000002",name:"이준혁", dept:"간호학과",       jeon:"학생부교과 일반전형", docStatus:"완료",feeStatus:"납부완료",regFee:4529000,studentId:"20261001",campus:"본교",major:"간호학과",grade:1},
  {no:2, examNo:"2026000004",name:"최수빈", dept:"경찰학부",       jeon:"학생부교과 일반전형", docStatus:"완료",feeStatus:"납부완료",regFee:3817000,studentId:"20262001",campus:"본교",major:"경찰학부",grade:1},
  {no:3, examNo:"2026000007",name:"오태양", dept:"경찰학부",       jeon:"학생부교과 일반전형", docStatus:"완료",feeStatus:"납부완료",regFee:3817000,studentId:"20262002",campus:"본교",major:"경찰학부",grade:1},
  {no:4, examNo:"2026000008",name:"윤나은", dept:"AI·소프트웨어융합",jeon:"학생부종합 일반전형", docStatus:"완료",feeStatus:"납부완료",regFee:4908000,studentId:"20263001",campus:"본교",major:"AI소프트웨어",grade:1},
  {no:5, examNo:"2026000010",name:"백지연", dept:"의학과(의예과)", jeon:"학생부교과 일반전형", docStatus:"완료",feeStatus:"납부완료",regFee:5780000,studentId:"20260001",campus:"본교",major:"의학과",grade:1},
  {no:6, examNo:"2026000011",name:"강동원", dept:"간호학과",       jeon:"학생부교과 일반전형", docStatus:"완료",feeStatus:"납부완료",regFee:4529000,studentId:"",          campus:"본교",major:"간호학과",grade:1},
  {no:7, examNo:"2026000012",name:"신지수", dept:"간호학과",       jeon:"학생부교과 일반전형", docStatus:"미완료",feeStatus:"미납",   regFee:4529000,studentId:"",         campus:"본교",major:"간호학과",grade:1},
];

/* ════════════════════════════════════════════════════════════
   1. 학번 부여 관리
   ════════════════════════════════════════════════════════════ */
export function ScreenStudentId({ planId=1 }) {
  const [rows, setRows] = useState(FINAL_LIST);
  const [config, setConfig] = useState({
    year:"2026", prefix:"2026", startNo:1000, padLen:4,
    rule:"year+dept+seq", // year+seq | year+dept+seq | custom
  });
  const [selRow, setSelRow] = useState(null);
  const [issuing, setIssuing] = useState(false);

  const assigned = rows.filter(r=>r.studentId && r.feeStatus==="납부완료");
  const pending   = rows.filter(r=>!r.studentId && r.feeStatus==="납부완료");
  const notReady  = rows.filter(r=>r.feeStatus!=="납부완료");

  // 학번 규칙 미리보기
  const preview = useMemo(()=>{
    const seq = String(config.startNo).padStart(config.padLen, "0");
    if(config.rule==="year+seq") return `${config.year}${seq}`;
    if(config.rule==="year+dept+seq") return `${config.year}01${seq}`;
    return `${config.prefix}${seq}`;
  },[config]);

  const issueAll = async () => {
    setIssuing(true);
    await new Promise(r=>setTimeout(r,800));
    let seq = config.startNo;
    setRows(p=>p.map(r=>{
      if(!r.studentId && r.feeStatus==="납부완료") {
        const s = String(seq++).padStart(config.padLen,"0");
        const id = config.rule==="year+seq"
          ? `${config.year}${s}`
          : config.rule==="year+dept+seq"
          ? `${config.year}${String(r.no).padStart(2,"0")}${s}`
          : `${config.prefix}${s}`;
        return {...r, studentId:id};
      }
      return r;
    }));
    setIssuing(false);
  };

  const cols=[
    {key:"no",        label:"No",       w:44},
    {key:"examNo",    label:"수험번호",  w:110,align:"left"},
    {key:"name",      label:"성명",     w:70},
    {key:"dept",      label:"모집단위", w:140,align:"left"},
    {key:"feeStatus", label:"등록금납부",w:90,render:r=><Badge variant={r.feeStatus==="납부완료"?"green":"red"}>{r.feeStatus}</Badge>},
    {key:"studentId", label:"학번",     w:110,
      render:r=>r.studentId
        ?<strong style={{fontFamily:"monospace",color:T.blue}}>{r.studentId}</strong>
        :<span style={{color:T.textMuted}}>미부여</span>},
    {key:"major",     label:"전공",     w:120,align:"left"},
    {key:"campus",    label:"캠퍼스",   w:60},
    {key:"grade",     label:"학년",     w:44},
    {key:"action",    label:"처리",     w:80,
      render:r=>!r.studentId&&r.feeStatus==="납부완료"
        ?<button onClick={()=>{
            const id=`${config.year}${String(config.startNo+r.no).padStart(config.padLen,"0")}`;
            setRows(p=>p.map(x=>x.examNo===r.examNo?{...x,studentId:id}:x));
          }} style={{padding:"2px 9px",background:T.blueL,color:T.blue,border:`1px solid ${T.blueBorder}`,borderRadius:5,fontSize:11,fontWeight:600,cursor:"pointer"}}>부여</button>
        :r.studentId?<span style={{fontSize:11,color:T.green}}>✓</span>:<span style={{fontSize:11,color:T.textMuted}}>대기</span>},
  ];

  return (
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="isrg300100CR" actions={
        <div style={{display:"flex",gap:6}}>
          <Btn icon="⚡" variant="primary" onClick={issueAll} disabled={issuing||pending.length===0}>
            {issuing?"부여 중...":"미부여 전체 일괄 부여"}
          </Btn>
          <Btn icon="📊" variant="success">엑셀 다운로드</Btn>
          <Btn icon="🎓">학사시스템 이관</Btn>
        </div>
      }>학번 부여 관리</SectionTitle>

      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:14}}>
        <KpiCard label="등록금납부 완료" value={assigned.length+pending.length} color={T.blue}    icon="💳"/>
        <KpiCard label="학번 부여 완료"  value={assigned.length}                color={T.green}   icon="🎓"/>
        <KpiCard label="부여 대기"        value={pending.length}                 color={T.yellow}  icon="⏳"/>
        <KpiCard label="미납(대기 제외)"  value={notReady.length}                color={T.textMuted} icon="❌"/>
      </div>

      {/* 학번 규칙 설정 */}
      <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"16px 20px",marginBottom:14}}>
        <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:12}}>학번 부여 규칙 설정</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14,alignItems:"end"}}>
          <div>
            <label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:4,textTransform:"uppercase"}}>부여 방식</label>
            <Select value={config.rule} onChange={e=>setConfig({...config,rule:e.target.value})}
              options={[{v:"year+seq",l:"연도+일련번호"},{v:"year+dept+seq",l:"연도+계열+일련번호"},{v:"custom",l:"접두어+일련번호"}]}/>
          </div>
          <div>
            <label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:4,textTransform:"uppercase"}}>{config.rule==="custom"?"접두어":"학년도"}</label>
            <Input value={config.rule==="custom"?config.prefix:config.year} onChange={e=>setConfig({...config,[config.rule==="custom"?"prefix":"year"]:e.target.value})} width="100%" small/>
          </div>
          <div>
            <label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:4,textTransform:"uppercase"}}>시작 번호</label>
            <Input value={config.startNo} onChange={e=>setConfig({...config,startNo:Number(e.target.value)})} type="number" width="100%" small/>
          </div>
          <div>
            <label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:4,textTransform:"uppercase"}}>일련번호 자릿수</label>
            <Select value={config.padLen} onChange={e=>setConfig({...config,padLen:Number(e.target.value)})} options={[{v:3,l:"3자리"},{v:4,l:"4자리"},{v:5,l:"5자리"}]} small/>
          </div>
        </div>
        <div style={{marginTop:12,display:"flex",alignItems:"center",gap:8}}>
          <span style={{fontSize:11,color:T.textSub}}>첫 번째 학번 미리보기:</span>
          <span style={{fontFamily:"monospace",fontSize:14,fontWeight:700,color:T.blue,background:T.blueL,padding:"2px 12px",borderRadius:5}}>{preview}</span>
        </div>
      </div>

      <DataGrid cols={cols} rows={rows} selRow={selRow} onSelect={(_,i)=>setSelRow(i)} maxHeight={320}/>
    </div>
  );
}

const MOCK_FEE_STATUS = [
  {exam_no:"2026000002",name:"이준혁",dept:"간호학과",      total_fee:4529000,final:4529000,status:"납부완료"},
  {exam_no:"2026000004",name:"최수빈",dept:"경찰학부",      total_fee:3817000,final:3817000,status:"납부완료"},
  {exam_no:"2026000007",name:"오태양",dept:"경찰학부",      total_fee:3817000,final:3817000,status:"납부완료"},
  {exam_no:"2026000008",name:"윤나은",dept:"AI·소프트웨어융합",total_fee:4908000,final:4908000,status:"납부완료"},
  {exam_no:"2026000010",name:"백지연",dept:"의학과(의예과)",total_fee:5780000,final:5780000,status:"납부완료"},
  {exam_no:"2026000011",name:"강동원",dept:"간호학과",      total_fee:4529000,final:0,      status:"미납"},
  {exam_no:"2026000012",name:"신지수",dept:"간호학과",      total_fee:4529000,final:0,      status:"미납"},
];

/* ════════════════════════════════════════════════════════════
   2. 등록금 납부 현황 (은행 결과 파일 업로드)
   ════════════════════════════════════════════════════════════ */
export function ScreenFeeStatus({ planId=1 }) {
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState(null);
  const { data: regData, loading, refetch } = useLoad(
    () => api("GET", "/registration/status", { params: { plan_id: planId } }),
    [planId]
  );
  const rows = (Array.isArray(regData) && regData.length > 0) ? regData : MOCK_FEE_STATUS;
  const totalFee = rows.reduce((a,r) => a+(r.total_fee||0), 0);
  const totalFinal = rows.reduce((a,r) => a+(r.final||0), 0);

  const handleFileUpload = async () => {
    const input = document.createElement("input");
    input.type = "file"; input.accept = ".csv,.xlsx";
    input.onchange = async (e) => {
      const file = e.target.files[0]; if(!file) return;
      setUploading(true); setUploadMsg(null);
      try {
        const fd = new FormData(); fd.append("file", file); fd.append("plan_id", planId);
        await api("POST", "/registration/fee-upload", { file: fd });
        setUploadMsg({ ok: true, text: `납부결과 파일 업로드 완료: ${file.name}` });
        refetch();
      } catch(e) { setUploadMsg({ ok: false, text: "업로드 오류: " + e.message }); }
      finally { setUploading(false); }
    };
    input.click();
  };

  return (
    <div style={{padding:24}}>
      <div style={{marginBottom:12,fontWeight:700,fontSize:15}}>납부결과관리</div>
      <button onClick={handleFileUpload} disabled={uploading}
        style={{padding:"7px 16px",background:"#2563eb",color:"#fff",border:"none",borderRadius:7,cursor:"pointer",fontSize:13}}>
        {uploading ? "업로드 중..." : "납부결과 파일 업로드"}
      </button>
      {uploadMsg && <div style={{marginTop:10,color:uploadMsg.ok?"#16a34a":"#dc2626",fontSize:13}}>{uploadMsg.text}</div>}
      {loading && <div style={{marginTop:16,color:"#64748b"}}>로딩 중...</div>}
      <table style={{width:"100%",marginTop:16,borderCollapse:"collapse",fontSize:13}}>
        <thead><tr style={{background:"#f1f5f9"}}>
          {["수험번호","성명","학과","전형료","최종납부","상태"].map(h=>(
            <th key={h} style={{padding:"8px 10px",textAlign:"left",borderBottom:"1px solid #e2e8f0"}}>{h}</th>
          ))}
        </tr></thead>
        <tbody>{rows.map((r,i)=>(
          <tr key={i} style={{borderBottom:"1px solid #f1f5f9"}}>
            <td style={{padding:"7px 10px"}}>{r.exam_no}</td>
            <td style={{padding:"7px 10px"}}>{r.name}</td>
            <td style={{padding:"7px 10px"}}>{r.dept}</td>
            <td style={{padding:"7px 10px"}}>{(r.total_fee||0).toLocaleString()}원</td>
            <td style={{padding:"7px 10px"}}>{(r.final||0).toLocaleString()}원</td>
            <td style={{padding:"7px 10px"}}>{r.status}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

export function ScreenDocStatus() {
  const DOC_TYPES = ["합격통지서 확인", "졸업증명서", "성적증명서", "수능성적확인서", "주민등록초본", "가족관계증명서"];
  const [rows] = useState([
    {examNo:"2026000001",name:"김서연", dept:"간호학과",      docs:{합격통지서:true,졸업증명서:true,성적증명서:true,수능성적확인서:true,주민등록초본:true,가족관계증명서:false},submittedAt:"2025-12-15 10:22",status:"부분완료"},
    {examNo:"2026000002",name:"이준혁", dept:"간호학과",      docs:{합격통지서:true,졸업증명서:true,성적증명서:true,수능성적확인서:true,주민등록초본:true,가족관계증명서:true}, submittedAt:"2025-12-15 11:05",status:"완료"},
    {examNo:"2026000004",name:"최수빈", dept:"경찰학부",      docs:{합격통지서:true,졸업증명서:true,성적증명서:false,수능성적확인서:true,주민등록초본:true,가족관계증명서:true}, submittedAt:"2025-12-16 09:10",status:"부분완료"},
    {examNo:"2026000007",name:"오태양", dept:"경찰학부",      docs:{합격통지서:true,졸업증명서:true,성적증명서:true,수능성적확인서:true,주민등록초본:true,가족관계증명서:true}, submittedAt:"2025-12-15 14:30",status:"완료"},
    {examNo:"2026000011",name:"강동원", dept:"간호학과",      docs:{합격통지서:true,졸업증명서:false,성적증명서:false,수능성적확인서:false,주민등록초본:false,가족관계증명서:false},submittedAt:null,status:"미제출"},
    {examNo:"2026000012",name:"신지수", dept:"간호학과",      docs:{합격통지서:false,졸업증명서:false,성적증명서:false,수능성적확인서:false,주민등록초본:false,가족관계증명서:false},submittedAt:null,status:"미제출"},
  ]);

  const complete   = rows.filter(r=>r.status==="완료");
  const partial    = rows.filter(r=>r.status==="부분완료");
  const notSubmit  = rows.filter(r=>r.status==="미제출");

  const cols=[
    {key:"examNo",     label:"수험번호",    w:110,align:"left"},
    {key:"name",       label:"성명",        w:70},
    {key:"dept",       label:"모집단위",    w:130,align:"left"},
    ...DOC_TYPES.map(dt=>({
      key:dt, label:dt.replace("서","").slice(0,4), w:70,
      render:r=>r.docs[dt]?<span style={{color:T.green,fontSize:14}}>✓</span>:<span style={{color:T.red,fontSize:14}}>✕</span>
    })),
    {key:"docCount",   label:"제출",        w:54,
      render:r=>{
        const cnt=Object.values(r.docs).filter(Boolean).length;
        return <span style={{color:cnt===DOC_TYPES.length?T.green:cnt>0?T.yellow:T.red,fontWeight:700}}>{cnt}/{DOC_TYPES.length}</span>;
      }},
    {key:"submittedAt",label:"최종제출일시", w:130,align:"left",
      render:r=>r.submittedAt?<span style={{fontSize:11}}>{r.submittedAt}</span>:<span style={{color:T.textMuted}}>미제출</span>},
    {key:"status",     label:"상태",        w:80,
      render:r=><Badge variant={r.status==="완료"?"green":r.status==="부분완료"?"yellow":"red"}>{r.status}</Badge>},
  ];

  return (
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="isrg100200CR" actions={
        <div style={{display:"flex",gap:6}}>
          <Btn icon="📱">미완료자 SMS 발송</Btn>
          <Btn icon="📊" variant="success">엑셀 다운로드</Btn>
        </div>
      }>온라인 문서등록 현황</SectionTitle>

      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:14}}>
        <KpiCard label="전체 대상"  value={rows.length}      color={T.text}   icon="📋"/>
        <KpiCard label="서류 완료"  value={complete.length}  color={T.green}  icon="✅"/>
        <KpiCard label="부분 완료"  value={partial.length}   color={T.yellow} icon="⚠"/>
        <KpiCard label="미제출"     value={notSubmit.length} color={T.red}    icon="❌"/>
      </div>

      <DataGrid cols={cols} rows={rows} maxHeight={320}/>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   4. 지원현황 통계
   ════════════════════════════════════════════════════════════ */
export function ScreenAppStatus() {
  const DAILY = [
    {date:"09.08",count:312,cumul:312},  {date:"09.09",count:445,cumul:757},
    {date:"09.10",count:687,cumul:1444}, {date:"09.11",count:892,cumul:2336},
    {date:"09.12",count:1023,cumul:3359},{date:"09.13",count:987,cumul:4346},
    {date:"09.14",count:856,cumul:5202}, {date:"09.15",count:234,cumul:5436},
  ];
  const DEPT_STATS = [
    {dept:"간호학과",       quota:40,  count:820,  comp:20.5, yesterday:42},
    {dept:"의학과(의예과)", quota:9,   count:410,  comp:45.6, yesterday:38},
    {dept:"경찰학부",       quota:90,  count:1240, comp:13.8, yesterday:95},
    {dept:"AI·소프트웨어",  quota:23,  count:310,  comp:13.5, yesterday:21},
    {dept:"자율전공학부",   quota:125, count:2100, comp:16.8, yesterday:145},
    {dept:"임상병리학과",   quota:15,  count:180,  comp:12.0, yesterday:12},
    {dept:"국어교육과",     quota:20,  count:240,  comp:12.0, yesterday:18},
    {dept:"체육교육과",     quota:20,  count:195,  comp:9.75, yesterday:15},
  ];

  const totalApps  = DEPT_STATS.reduce((a,d)=>a+d.count,0);
  const totalQuota = DEPT_STATS.reduce((a,d)=>a+d.quota,0);
  const maxCount   = Math.max(...DAILY.map(d=>d.count));
  const maxComp    = Math.max(...DEPT_STATS.map(d=>d.comp));

  const deptCols=[
    {key:"dept",   label:"모집단위",w:150,align:"left",render:r=><strong>{r.dept}</strong>},
    {key:"quota",  label:"정원",    w:54, render:r=><span style={{color:T.blue,fontWeight:700}}>{r.quota}</span>},
    {key:"count",  label:"지원자",  w:70},
    {key:"comp",   label:"경쟁률",  w:130,
      render:r=>(
        <div style={{display:"flex",alignItems:"center",gap:6}}>
          <ProgressBar value={r.comp} max={maxComp} color={r.comp>=30?T.red:r.comp>=15?T.yellow:T.green}/>
          <Badge variant={r.comp>=30?"red":r.comp>=15?"yellow":"green"}>{r.comp}:1</Badge>
        </div>
      )},
    {key:"diff",   label:"전일대비",w:80,
      render:r=>{
        const diff=r.count-r.yesterday*(DAILY[DAILY.length-1].count/DAILY[DAILY.length-2].count);
        return <span style={{color:diff>0?T.green:T.red,fontWeight:600}}>{diff>0?"▲":"▼"}{Math.abs(Math.round(diff))}</span>;
      }},
  ];

  return (
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="isws600100CR" actions={
        <div style={{display:"flex",gap:6}}>
          <Btn icon="🔄">새로고침</Btn>
          <Btn icon="📊" variant="success">엑셀 다운로드</Btn>
        </div>
      }>지원현황 통계</SectionTitle>

      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:14}}>
        <KpiCard label="총 지원자"  value={totalApps.toLocaleString()} color={T.blue}   icon="👥"/>
        <KpiCard label="총 모집정원" value={totalQuota}                color={T.text}   icon="🎯"/>
        <KpiCard label="평균 경쟁률" value={`${(totalApps/totalQuota).toFixed(1)}:1`}   color={T.yellow} icon="📊"/>
        <KpiCard label="최고 경쟁률" value={`${maxComp}:1`} color={T.red} icon="🏆"
          sub={DEPT_STATS.find(d=>d.comp===maxComp)?.dept}/>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:14}}>
        {/* 일자별 접수 추이 */}
        <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"16px 20px"}}>
          <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:14}}>일자별 접수 추이</div>
          <div style={{display:"flex",alignItems:"flex-end",gap:6,height:100}}>
            {DAILY.map((d,i)=>(
              <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
                <span style={{fontSize:9,color:T.blue,fontWeight:700}}>{d.count}</span>
                <div style={{width:"100%",height:`${(d.count/maxCount)*90}%`,minHeight:4,background:i===DAILY.length-1?T.blue:`${T.blue}66`,borderRadius:"3px 3px 0 0"}}/>
              </div>
            ))}
          </div>
          <div style={{display:"flex",gap:6,marginTop:4}}>
            {DAILY.map((d,i)=>(
              <div key={i} style={{flex:1,textAlign:"center",fontSize:9,color:T.textMuted}}>{d.date}</div>
            ))}
          </div>
          <div style={{marginTop:10,padding:"8px 12px",background:T.blueL,borderRadius:6,fontSize:11,color:T.blue,fontWeight:600}}>
            접수 기간 누계 <strong>{DAILY[DAILY.length-1].cumul.toLocaleString()}</strong>명
          </div>
        </div>

        {/* 성별/졸업구분 */}
        <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"16px 20px"}}>
          <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:14}}>지원자 구성</div>
          {[
            {label:"성별 구성",    items:[{label:"남",val:2890,color:T.blue},{label:"여",val:2546,color:"#ec4899"}]},
            {label:"졸업 구분",    items:[{label:"졸업",val:4213,color:T.green},{label:"재학예정",val:1001,color:T.blue},{label:"검정고시",val:222,color:T.yellow}]},
            {label:"정원내외 구분",items:[{label:"정원내",val:4890,color:T.blue},{label:"정원외",val:546,color:T.orange}]},
          ].map((section,i)=>(
            <div key={i} style={{marginBottom:12}}>
              <div style={{fontSize:10,fontWeight:600,color:T.textSub,marginBottom:6,textTransform:"uppercase"}}>{section.label}</div>
              <div style={{display:"flex",height:12,borderRadius:6,overflow:"hidden",marginBottom:4}}>
                {section.items.map((item,j)=>{
                  const total=section.items.reduce((a,s)=>a+s.val,0);
                  return <div key={j} style={{width:`${(item.val/total)*100}%`,background:item.color,transition:"width 0.5s"}}/>;
                })}
              </div>
              <div style={{display:"flex",gap:10}}>
                {section.items.map((item,j)=>{
                  const total=section.items.reduce((a,s)=>a+s.val,0);
                  return <div key={j} style={{display:"flex",alignItems:"center",gap:4,fontSize:11}}><div style={{width:8,height:8,borderRadius:2,background:item.color}}/><span style={{color:T.textSub}}>{item.label}</span><strong style={{color:item.color}}>{((item.val/total)*100).toFixed(1)}%</strong></div>;
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <DataGrid cols={deptCols} rows={DEPT_STATS.sort((a,b)=>b.comp-a.comp)} maxHeight={280}/>
    </div>
  );
}

/* ── 탭 라우터 ── */
export default function RegDetailModule() {
  const [page,setPage]=useState("studentId");
  const PAGES=[
    {id:"studentId",label:"학번 부여 관리"},
    {id:"feeStatus", label:"등록금 납부 현황"},
    {id:"docStatus", label:"문서등록 현황"},
    {id:"appStatus", label:"지원현황 통계"},
  ];
  return (
    <div style={{fontFamily:"'Noto Sans KR',-apple-system,sans-serif",background:T.bg,minHeight:"100vh",padding:"20px 24px"}}>
      <style>{`@keyframes fadeSlide{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}`}</style>
      <div style={{display:"flex",gap:2,borderBottom:`1px solid ${T.border}`,marginBottom:20,paddingBottom:0}}>
        {PAGES.map(p=><button key={p.id} onClick={()=>setPage(p.id)} style={{padding:"9px 20px",fontSize:12,fontWeight:page===p.id?700:400,background:"transparent",border:"none",borderBottom:`2px solid ${page===p.id?T.blue:"transparent"}`,color:page===p.id?T.blue:T.textSub,cursor:"pointer",transition:"all 0.12s",marginBottom:-1}}>{p.label}</button>)}
      </div>
      {page==="studentId"&&<ScreenStudentId/>}
      {page==="feeStatus" &&<ScreenFeeStatus/>}
      {page==="docStatus" &&<ScreenDocStatus/>}
      {page==="appStatus" &&<ScreenAppStatus/>}
    </div>
  );
}
