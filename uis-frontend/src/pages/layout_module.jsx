import { useState, useRef, useEffect, useCallback } from "react";
const BASE=import.meta.env?.VITE_API_URL||"http://localhost:8000/api/v1";
async function api(method,path,opts={}){const token=localStorage.getItem("uis_token");const url=new URL(BASE+path);if(opts.params)Object.entries(opts.params).forEach(([k,v])=>v!=null&&url.searchParams.set(k,String(v)));const headers=token?{Authorization:`Bearer ${token}`}:{};if(opts.json)headers["Content-Type"]="application/json";const res=await fetch(url.toString(),{method,headers,body:opts.file||(opts.json?JSON.stringify(opts.json):undefined)});if(!res.ok){const e=await res.json().catch(()=>({}));throw new Error(e.detail||`HTTP ${res.status}`);}if(res.status===204)return null;return res.json();}
function useLoad(fn,deps=[]){const[data,setData]=useState(null);const[loading,setLoading]=useState(false);const[error,setError]=useState(null);const run=useCallback(async()=>{setLoading(true);setError(null);try{setData(await fn());}catch(e){setError(e.message);}finally{setLoading(false);}},deps);useEffect(()=>{run();},[run]);return{data,loading,error,refetch:run,setData};}

/* ════════════════════════════════════════════════════════════
   레이아웃 생성 모듈
   ─ 합격자 발표 레이아웃: 수험번호 조회 HTML 파일 생성
   ─ 등록 안내 레이아웃: 등록 대상자 안내문 생성
   ─ 환불 레이아웃: 환불 처리 결과 데이터 생성
   ─ 핵심 방식: 데이터 업로드 → 누적 → 레이아웃 생성 · 다운로드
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
function DataGrid({ cols, rows, maxHeight=260 }) {
  return <div style={{border:`1px solid ${T.border}`,borderRadius:8,overflow:"hidden"}}><div style={{overflowX:"auto",maxHeight}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}><thead><tr>{cols.map((c,i)=><th key={i} style={{padding:"8px 10px",background:T.thBg,borderBottom:`1px solid ${T.borderM}`,color:T.textSub,fontWeight:600,fontSize:10,textAlign:c.align||"center",whiteSpace:"nowrap",width:c.w,position:"sticky",top:0,zIndex:1,textTransform:"uppercase",letterSpacing:"0.04em"}}>{c.label}</th>)}</tr></thead><tbody>{rows.length===0?<tr><td colSpan={cols.length} style={{padding:"24px",textAlign:"center",color:T.textMuted}}><div style={{fontSize:20,marginBottom:6}}>📋</div>데이터 없음</td></tr>:rows.map((row,ri)=><tr key={ri} style={{background:ri%2===0?T.white:"#f8fafc",borderBottom:`1px solid ${T.border}`}}>{cols.map((c,ci)=><td key={ci} style={{padding:"6px 10px",textAlign:c.align||"center",fontSize:12,color:T.text}}>{c.render?c.render(row,ri):row[c.key]}</td>)}</tr>)}</tbody></table></div>{rows.length>0&&<div style={{padding:"5px 12px",background:T.bg,borderTop:`1px solid ${T.border}`,fontSize:11,color:T.textMuted}}>총 <strong style={{color:T.text}}>{rows.length}</strong>건</div>}</div>;
}

// 파일 다운로드 헬퍼
function downloadFile(content, filename, type="text/html;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

/* ════════════════════════════════════════════════════════════
   샘플 데이터 — 합격자 데이터베이스 (업로드로 누적됨)
   ════════════════════════════════════════════════════════════ */
const PASS_DB = [
  {examNo:"2026000001",name:"김서연", dept:"간호학과",       jeon:"학생부교과 일반전형", rank:1,  reserveNo:null,passType:"PASS",   regStatus:"FEE_PAID"},
  {examNo:"2026000002",name:"이준혁", dept:"간호학과",       jeon:"학생부교과 일반전형", rank:2,  reserveNo:null,passType:"PASS",   regStatus:"FINAL"},
  {examNo:"2026000003",name:"박지민", dept:"간호학과",       jeon:"학생부교과 일반전형", rank:3,  reserveNo:null,passType:"PASS",   regStatus:"CANCEL"},
  {examNo:"2026000004",name:"최수빈", dept:"경찰학부",       jeon:"학생부교과 일반전형", rank:1,  reserveNo:null,passType:"PASS",   regStatus:"FINAL"},
  {examNo:"2026000005",name:"정민준", dept:"경찰학부",       jeon:"학생부교과 일반전형", rank:2,  reserveNo:null,passType:"PASS",   regStatus:"FEE_PAID"},
  {examNo:"2026000006",name:"한소희", dept:"경찰학부",       jeon:"학생부교과 일반전형", rank:null,reserveNo:1, passType:"RESERVE",regStatus:null},
  {examNo:"2026000007",name:"오태양", dept:"AI·소프트웨어융합",jeon:"학생부종합 일반전형",rank:1, reserveNo:null,passType:"PASS",  regStatus:"FINAL"},
  {examNo:"2026000008",name:"윤나은", dept:"의학과(의예과)", jeon:"학생부교과 일반전형", rank:1,  reserveNo:null,passType:"PASS",   regStatus:"FINAL"},
];

/* ════════════════════════════════════════════════════════════
   1. 합격자 발표 레이아웃 생성
   ════════════════════════════════════════════════════════════ */
export function ScreenPassLayout({planId=1}) {
  const {data:passData,loading:passLoading}=useLoad(()=>api("GET",`/scoring/results/${planId}`,{params:{page:1,size:2000}}),[planId]);
  const [config, setConfig] = useState({
    year:"2026", admType:"수시2차모집",
    announceDate:"2025-11-03", announceTime:"15:00",
    schoolName:"○○대학교",
    showExamNo:true, showName:false, // 개인정보: 수험번호로만 조회
    queryType:"examNo", // examNo | name+birth
    bgColor:"#0B2E52", accentColor:"#1557A8",
    footerTel:"033-649-7000",
    fillupRounds:3,
  });
  const [uploadedData, setUploadedData] = useState(PASS_DB);
  const [uploadLog, setUploadLog] = useState([
    {round:"최초합격",file:"pass_2026_수시2차_최초합격.xlsx", uploadAt:"2025-11-03 14:30", count:8, by:"김지웅"},
  ]);
  const [preview, setPreview] = useState(false);
  const fileRef = useRef();

  const handleUpload = (file) => {
    if(!file)return;
    // 실제로는 XLSX 파싱 후 uploadedData에 누적
    const newLog = {
      round:`충원합격 ${uploadLog.length}차`,
      file:file.name, uploadAt:new Date().toLocaleString("ko-KR"),
      count:Math.floor(Math.random()*5)+1, by:"담당자"
    };
    setUploadLog(p=>[...p, newLog]);
  };

  // 합격자 발표 HTML 생성
  const generateHTML = () => {
    const passData = uploadedData.filter(r=>["PASS","RESERVE","PASS_UPGRADE"].includes(r.passType));
    const html = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>${config.schoolName} ${config.year}학년도 ${config.admType} 합격자 발표</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Noto Sans KR','Apple SD Gothic Neo',sans-serif;background:#f8fafc;color:#1a2b3c}
  .header{background:linear-gradient(135deg,${config.bgColor},${config.accentColor});padding:40px 20px;text-align:center;color:#fff}
  .header h1{font-size:22px;font-weight:800;margin-bottom:8px}
  .header .sub{font-size:14px;opacity:0.8}
  .announce-date{background:rgba(255,255,255,0.15);display:inline-block;padding:8px 20px;border-radius:20px;margin-top:12px;font-size:13px;font-weight:600}
  .container{max-width:600px;margin:40px auto;padding:0 16px}
  .notice{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:20px 24px;margin-bottom:20px}
  .notice h2{font-size:15px;font-weight:700;color:#0f172a;margin-bottom:12px}
  .notice li{font-size:13px;color:#475569;margin-bottom:6px;padding-left:12px;line-height:1.6}
  .query-box{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;margin-bottom:20px}
  .query-box h2{font-size:15px;font-weight:700;color:#0f172a;margin-bottom:14px;text-align:center}
  input{width:100%;height:44px;padding:0 14px;font-size:14px;border:1.5px solid #e2e8f0;border-radius:8px;margin-bottom:10px;outline:none;font-family:inherit}
  input:focus{border-color:${config.accentColor};box-shadow:0 0 0 3px ${config.accentColor}22}
  .btn{width:100%;height:44px;background:${config.accentColor};color:#fff;border:none;border-radius:8px;font-size:15px;font-weight:700;cursor:pointer;font-family:inherit}
  .btn:hover{opacity:0.9}
  .result{display:none;margin-top:16px;padding:20px;border-radius:10px;text-align:center}
  .result.pass{background:#f0fdf4;border:1.5px solid #bbf7d0}
  .result.fail{background:#fef2f2;border:1.5px solid #fecaca}
  .result.reserve{background:#fffbeb;border:1.5px solid #fde68a}
  .footer{text-align:center;padding:24px;font-size:12px;color:#94a3b8;margin-top:20px}
</style>
</head>
<body>
<div class="header">
  <h1>${config.schoolName}</h1>
  <div class="sub">${config.year}학년도 ${config.admType} 합격자 발표</div>
  <div class="announce-date">📅 발표일시: ${config.announceDate} ${config.announceTime}</div>
</div>
<div class="container">
  <div class="notice">
    <h2>📢 안내사항</h2>
    <ul>
      <li>수험번호를 입력하여 합격 여부를 확인할 수 있습니다.</li>
      <li>합격자는 등록금 납부 기간 내에 반드시 등록 절차를 완료하여야 합니다.</li>
      <li>충원합격은 별도 공지 예정입니다. (총 ${config.fillupRounds}차)</li>
      <li>문의: 입학처 ${config.footerTel}</li>
    </ul>
  </div>
  <div class="query-box">
    <h2>합격 조회</h2>
    <input id="examNoInput" type="text" placeholder="수험번호를 입력하세요" maxlength="12"/>
    <button class="btn" onclick="checkPass()">조회</button>
    <div id="result" class="result"></div>
  </div>
</div>
<div class="footer">
  ${config.schoolName} 입학처 ｜ ☎ ${config.footerTel}
</div>
<script>
const DATA = ${JSON.stringify(passData.map(r=>({
  e:r.examNo,
  p:r.passType,
  d:r.dept,
  j:r.jeon,
  r:r.rank,
  rv:r.reserveNo
})))};
function checkPass() {
  const examNo = document.getElementById('examNoInput').value.trim();
  const result = document.getElementById('result');
  if(!examNo){alert('수험번호를 입력하세요.');return;}
  const found = DATA.find(d=>d.e===examNo);
  result.style.display='block';
  if(!found){
    result.className='result fail';
    result.innerHTML='<div style="font-size:40px;margin-bottom:8px">✕</div><div style="font-size:16px;font-weight:700;color:#dc2626">불합격</div><div style="font-size:13px;color:#475569;margin-top:6px">해당 수험번호의 합격 정보가 없습니다.</div>';
  } else if(found.p==='RESERVE'){
    result.className='result reserve';
    result.innerHTML='<div style="font-size:40px;margin-bottom:8px">⏳</div><div style="font-size:16px;font-weight:700;color:#d97706">예비합격 '+found.rv+'번</div><div style="font-size:13px;color:#475569;margin-top:6px">'+found.d+'</div>';
  } else {
    result.className='result pass';
    result.innerHTML='<div style="font-size:40px;margin-bottom:8px">🎉</div><div style="font-size:18px;font-weight:800;color:#16a34a">합 격</div><div style="font-size:14px;color:#475569;margin-top:8px">'+found.d+'<br>'+found.j+'</div><div style="font-size:12px;color:#94a3b8;margin-top:4px">순위: '+found.r+'위</div>';
  }
}
document.getElementById('examNoInput').addEventListener('keydown',function(e){if(e.key==='Enter')checkPass();});
</script>
</body>
</html>`;
    downloadFile(html, `합격자발표_${config.year}${config.admType}.html`);
  };

  return (
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="isly100100CR" actions={
        <div style={{display:"flex",gap:6}}>
          <Btn icon="👁" onClick={()=>setPreview(!preview)}>미리보기</Btn>
          <Btn icon="⬇" variant="primary" onClick={generateHTML}>HTML 파일 생성 · 다운로드</Btn>
        </div>
      }>합격자 발표 레이아웃 생성</SectionTitle>

      <InfoBox>
        합격자 데이터를 업로드하면 수험번호 조회 HTML 파일이 생성됩니다.
        이 파일을 학교 홈페이지에 업로드하면 수험생이 수험번호로 합격 여부를 조회할 수 있습니다.
        충원합격 발표 시 데이터를 추가 업로드하면 자동으로 누적 반영됩니다.
      </InfoBox>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:14}}>
        {/* 좌: 설정 */}
        <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"16px 20px"}}>
          <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:12}}>발표 기본 설정</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            {[
              {label:"학년도",   key:"year",         w:"100%"},
              {label:"모집구분", key:"admType",       w:"100%", sel:["수시2차모집","수시1차모집","정시가군","편입학(4차)"]},
              {label:"발표일",   key:"announceDate",  w:"100%"},
              {label:"발표시각", key:"announceTime",  w:"100%"},
              {label:"학교명",   key:"schoolName",    w:"100%"},
              {label:"문의전화", key:"footerTel",     w:"100%"},
              {label:"충원차수", key:"fillupRounds",  w:"100%", type:"number"},
            ].map((f,i)=>(
              <div key={i} style={{gridColumn:f.label==="학교명"||f.label==="문의전화"?"span 2":"span 1"}}>
                <label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:3,textTransform:"uppercase"}}>{f.label}</label>
                {f.sel
                  ?<Select value={config[f.key]} onChange={e=>setConfig({...config,[f.key]:e.target.value})} options={f.sel} small/>
                  :<Input value={config[f.key]} onChange={e=>setConfig({...config,[f.key]:e.target.value})} type={f.type||"text"} small/>
                }
              </div>
            ))}
          </div>
          <div style={{marginTop:12}}>
            <div style={{fontSize:10,fontWeight:600,color:T.textSub,marginBottom:6}}>헤더 컬러</div>
            <div style={{display:"flex",gap:8}}>
              {[["#0B2E52","#1557A8"],["#064e3b","#047857"],["#1e1b4b","#4338ca"],["#881337","#be123c"]].map(([bg,ac],i)=>(
                <div key={i} onClick={()=>setConfig({...config,bgColor:bg,accentColor:ac})}
                  style={{width:36,height:24,background:`linear-gradient(90deg,${bg},${ac})`,borderRadius:5,cursor:"pointer",border:config.bgColor===bg?`2px solid #fff`:`2px solid transparent`,boxShadow:config.bgColor===bg?"0 0 0 2px #2563eb":"none"}}/>
              ))}
            </div>
          </div>
        </div>

        {/* 우: 데이터 업로드 이력 */}
        <div>
          <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"16px 20px",marginBottom:10}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
              <div style={{fontSize:12,fontWeight:700,color:T.text}}>합격자 데이터 업로드 이력</div>
              <Btn icon="⬆" onClick={()=>fileRef.current.click()}>파일 업로드</Btn>
              <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" style={{display:"none"}} onChange={e=>handleUpload(e.target.files[0])}/>
            </div>
            {uploadLog.map((log,i)=>(
              <div key={i} style={{display:"flex",gap:10,alignItems:"center",padding:"8px 10px",background:T.bg,borderRadius:7,marginBottom:6,border:`1px solid ${T.border}`}}>
                <div style={{width:7,height:7,borderRadius:"50%",background:T.green,flexShrink:0}}/>
                <div style={{flex:1}}>
                  <div style={{fontSize:11,fontWeight:700,color:T.text}}>{log.round}</div>
                  <div style={{fontSize:10,color:T.textMuted}}>{log.file} · {log.count}건 · {log.uploadAt}</div>
                </div>
                <Badge variant="green">{log.count}건</Badge>
              </div>
            ))}
            <div style={{marginTop:8,padding:"8px 12px",background:T.blueL,borderRadius:6,fontSize:11,color:T.blue,fontWeight:600}}>
              📊 누적 합격자 데이터: <strong>{uploadedData.length}건</strong>
            </div>
          </div>

          {/* 누적 데이터 현황 */}
          <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"14px 16px"}}>
            <div style={{fontSize:11,fontWeight:700,color:T.text,marginBottom:8}}>현재 누적 데이터 현황</div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:6}}>
              {[
                {label:"합격",   val:uploadedData.filter(r=>r.passType==="PASS").length,   color:T.green},
                {label:"예비",   val:uploadedData.filter(r=>r.passType==="RESERVE").length, color:T.yellow},
                {label:"충원",   val:uploadedData.filter(r=>r.passType==="PASS_UPGRADE").length, color:T.blue},
              ].map((s,i)=>(
                <div key={i} style={{background:T.bg,borderRadius:7,padding:"8px 10px",textAlign:"center"}}>
                  <div style={{fontSize:10,color:T.textMuted,marginBottom:2}}>{s.label}</div>
                  <div style={{fontSize:18,fontWeight:900,color:s.color}}>{s.val}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 미리보기 */}
      {preview && (
        <div style={{border:`2px solid ${T.border}`,borderRadius:10,overflow:"hidden",marginBottom:14}}>
          <div style={{padding:"10px 16px",background:T.thBg,borderBottom:`1px solid ${T.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span style={{fontSize:12,fontWeight:700,color:T.text}}>HTML 레이아웃 미리보기</span>
            <Btn onClick={()=>setPreview(false)} size="sm">닫기</Btn>
          </div>
          <div style={{background:"white",padding:"0"}}>
            {/* 헤더 */}
            <div style={{background:`linear-gradient(135deg,${config.bgColor},${config.accentColor})`,padding:"28px 20px",textAlign:"center",color:"#fff"}}>
              <div style={{fontSize:18,fontWeight:800,marginBottom:6}}>{config.schoolName}</div>
              <div style={{fontSize:13,opacity:0.8}}>{config.year}학년도 {config.admType} 합격자 발표</div>
              <div style={{background:"rgba(255,255,255,0.15)",display:"inline-block",padding:"5px 16px",borderRadius:20,marginTop:10,fontSize:12,fontWeight:600}}>
                📅 발표일시: {config.announceDate} {config.announceTime}
              </div>
            </div>
            {/* 조회 박스 */}
            <div style={{maxWidth:400,margin:"20px auto",padding:"0 16px 20px"}}>
              <div style={{background:T.bg,borderRadius:10,padding:"20px",textAlign:"center"}}>
                <div style={{fontSize:14,fontWeight:700,color:T.text,marginBottom:12}}>합격 조회</div>
                <div style={{height:40,background:T.white,border:`1.5px solid ${T.border}`,borderRadius:8,display:"flex",alignItems:"center",padding:"0 12px",fontSize:12,color:T.textMuted,marginBottom:8}}>수험번호를 입력하세요</div>
                <div style={{height:40,background:config.accentColor,borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:14,fontWeight:700}}>조회</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   2. 등록 안내 레이아웃 생성
   ════════════════════════════════════════════════════════════ */
export function ScreenRegLayout({planId=1}) {
  const {data:passData,loading:passLoading}=useLoad(()=>api("GET",`/scoring/results/${planId}`,{params:{page:1,size:2000}}),[planId]);
  const [config, setConfig] = useState({
    year:"2026", admType:"수시2차모집",
    regStart:"2025-12-15", regEnd:"2025-12-17",
    feeStart:"2026-02-03", feeEnd:"2026-02-05",
    schoolName:"○○대학교",
    bankName:"국민은행", accountFormat:"가상계좌 (합격자별 개별 발급)",
    note:"등록 기간 내 미등록 시 합격이 취소됩니다.",
  });
  const [uploadedReg, setUploadedReg] = useState([
    {examNo:"2026000001",name:"김*연",dept:"간호학과",docStatus:"완료",feeStatus:"납부완료",regFee:4529000,virtualAccount:"04-123456-78901"},
    {examNo:"2026000002",name:"이*혁",dept:"간호학과",docStatus:"완료",feeStatus:"납부완료",regFee:4529000,virtualAccount:"04-123456-78902"},
    {examNo:"2026000004",name:"최*빈",dept:"경찰학부",docStatus:"완료",feeStatus:"납부완료",regFee:3817000,virtualAccount:"04-123456-78903"},
    {examNo:"2026000007",name:"오*양",dept:"AI·소프트웨어",docStatus:"미완료",feeStatus:"미납",regFee:4908000,virtualAccount:"04-123456-78904"},
    {examNo:"2026000008",name:"윤*은",dept:"의학과(의예과)",docStatus:"완료",feeStatus:"납부완료",regFee:5780000,virtualAccount:"04-123456-78905"},
  ]);
  const fileRef = useRef();

  const generateRegHTML = () => {
    const html = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>${config.schoolName} 등록 안내</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Noto Sans KR','Apple SD Gothic Neo',sans-serif;background:#f8fafc;color:#1a2b3c}
  .header{background:linear-gradient(135deg,#0B2E52,#1557A8);padding:32px 20px;text-align:center;color:#fff}
  .header h1{font-size:20px;font-weight:800;margin-bottom:6px}
  .container{max-width:640px;margin:30px auto;padding:0 16px}
  .card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:20px 24px;margin-bottom:16px}
  .card h2{font-size:14px;font-weight:700;margin-bottom:14px;color:#0f172a;display:flex;align-items:center;gap:6px}
  .schedule-row{display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #f1f5f9;font-size:13px}
  .schedule-row:last-child{border-bottom:none}
  .schedule-label{color:#475569;font-weight:500}
  .schedule-val{color:#1a2b3c;font-weight:700}
  .query-box{text-align:center}
  input{width:100%;height:44px;padding:0 14px;font-size:14px;border:1.5px solid #e2e8f0;border-radius:8px;margin-bottom:10px;outline:none;font-family:inherit}
  input:focus{border-color:#1557A8}
  .btn{width:100%;height:44px;background:#1557A8;color:#fff;border:none;border-radius:8px;font-size:15px;font-weight:700;cursor:pointer}
  .result-box{display:none;margin-top:14px;padding:16px;background:#f8fafc;border-radius:8px;text-align:left;font-size:13px}
  .note{background:#fef3c7;border:1px solid #fde68a;border-radius:8px;padding:12px 16px;font-size:12px;color:#92400e}
</style>
</head>
<body>
<div class="header">
  <h1>${config.schoolName}</h1>
  <div style="font-size:13px;opacity:0.8">${config.year}학년도 ${config.admType} 등록 안내</div>
</div>
<div class="container">
  <div class="card">
    <h2>📅 등록 일정</h2>
    <div class="schedule-row"><span class="schedule-label">온라인 문서등록</span><span class="schedule-val">${config.regStart} ~ ${config.regEnd}</span></div>
    <div class="schedule-row"><span class="schedule-label">등록금 납부</span><span class="schedule-val">${config.feeStart} ~ ${config.feeEnd}</span></div>
    <div class="schedule-row"><span class="schedule-label">납부 은행</span><span class="schedule-val">${config.bankName}</span></div>
    <div class="schedule-row"><span class="schedule-label">납부 방식</span><span class="schedule-val">${config.accountFormat}</span></div>
  </div>
  <div class="card">
    <h2>🔍 등록 현황 조회</h2>
    <div class="query-box">
      <input id="examNoInput" type="text" placeholder="수험번호를 입력하세요"/>
      <button class="btn" onclick="checkReg()">조회</button>
      <div id="result-box" class="result-box"></div>
    </div>
  </div>
  <div class="note">⚠ ${config.note}</div>
</div>
<script>
const REG_DATA = ${JSON.stringify(uploadedReg.map(r=>({e:r.examNo,d:r.dept,doc:r.docStatus,fee:r.feeStatus,amt:r.regFee,acc:r.virtualAccount})))};
function checkReg(){
  const examNo=document.getElementById('examNoInput').value.trim();
  const box=document.getElementById('result-box');
  const found=REG_DATA.find(r=>r.e===examNo);
  box.style.display='block';
  if(!found){box.innerHTML='<div style="color:#dc2626">해당 수험번호의 정보를 찾을 수 없습니다.</div>';return;}
  box.innerHTML='<table style="width:100%;border-collapse:collapse;font-size:13px">'
    +'<tr style="border-bottom:1px solid #e2e8f0"><td style="padding:8px 0;color:#475569">모집단위</td><td style="font-weight:700">'+found.d+'</td></tr>'
    +'<tr style="border-bottom:1px solid #e2e8f0"><td style="padding:8px 0;color:#475569">문서등록</td><td style="font-weight:700;color:'+(found.doc==='완료'?'#16a34a':'#dc2626')+'">'+found.doc+'</td></tr>'
    +'<tr style="border-bottom:1px solid #e2e8f0"><td style="padding:8px 0;color:#475569">등록금 납부</td><td style="font-weight:700;color:'+(found.fee==='납부완료'?'#16a34a':'#dc2626')+'">'+found.fee+'</td></tr>'
    +'<tr style="border-bottom:1px solid #e2e8f0"><td style="padding:8px 0;color:#475569">납부금액</td><td style="font-weight:700">'+found.amt.toLocaleString()+'원</td></tr>'
    +'<tr><td style="padding:8px 0;color:#475569">가상계좌</td><td style="font-family:monospace;font-weight:700">'+found.acc+'</td></tr>'
    +'</table>';
}
</script>
</body>
</html>`;
    downloadFile(html, `등록안내_${config.year}${config.admType}.html`);
  };

  const cols=[
    {key:"examNo",     label:"수험번호",  w:110, align:"left"},
    {key:"name",       label:"성명",      w:70},
    {key:"dept",       label:"모집단위",  w:130, align:"left"},
    {key:"docStatus",  label:"문서등록",  w:80,  render:r=><Badge variant={r.docStatus==="완료"?"green":"red"}>{r.docStatus}</Badge>},
    {key:"feeStatus",  label:"등록금납부", w:90, render:r=><Badge variant={r.feeStatus==="납부완료"?"green":"red"}>{r.feeStatus}</Badge>},
    {key:"regFee",     label:"납부금액",  w:110, render:r=><span style={{fontFamily:"monospace"}}>{r.regFee.toLocaleString()}원</span>},
    {key:"virtualAccount",label:"가상계좌",w:140,align:"left",render:r=><span style={{fontFamily:"monospace",fontSize:11}}>{r.virtualAccount}</span>},
  ];

  return (
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="isly200100CR" actions={
        <div style={{display:"flex",gap:6}}>
          <Btn icon="⬆" onClick={()=>fileRef.current.click()}>등록 데이터 업로드</Btn>
          <Btn icon="⬇" variant="primary" onClick={generateRegHTML}>등록안내 HTML 생성</Btn>
          <Btn icon="📊" variant="success">등록현황 엑셀</Btn>
          <input ref={fileRef} type="file" accept=".xlsx,.xls" style={{display:"none"}} onChange={()=>{}}/>
        </div>
      }>등록 안내 레이아웃 생성</SectionTitle>

      <InfoBox>
        등록금 납부 현황 및 가상계좌 데이터를 업로드하면 수험번호별 등록 현황 조회 HTML이 생성됩니다.
        은행에서 내려주는 납부 결과 파일을 업로드하면 자동으로 납부 상태가 갱신됩니다.
      </InfoBox>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:14}}>
        <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"16px 20px"}}>
          <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:12}}>등록 일정 설정</div>
          {[
            {label:"온라인 문서등록 시작", key:"regStart"},
            {label:"온라인 문서등록 마감", key:"regEnd"},
            {label:"등록금 납부 시작",     key:"feeStart"},
            {label:"등록금 납부 마감",     key:"feeEnd"},
            {label:"납부 은행",            key:"bankName"},
            {label:"납부 방식",            key:"accountFormat"},
            {label:"주의사항",             key:"note"},
          ].map((f,i)=>(
            <div key={i} style={{marginBottom:10}}>
              <label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:3,textTransform:"uppercase"}}>{f.label}</label>
              <Input value={config[f.key]} onChange={e=>setConfig({...config,[f.key]:e.target.value})} small/>
            </div>
          ))}
        </div>
        <div>
          <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:8}}>누적 등록 데이터 ({uploadedReg.length}건)</div>
          <DataGrid cols={cols} rows={uploadedReg} maxHeight={380}/>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   3. 환불 레이아웃 / 데이터 생성
   ════════════════════════════════════════════════════════════ */
export function ScreenRefundLayout({planId=1}) {
  const {data:passData,loading:passLoading}=useLoad(()=>api("GET",`/scoring/results/${planId}`,{params:{page:1,size:2000}}),[planId]);
  const [uploadedRefund, setUploadedRefund] = useState([
    {examNo:"2026000003",name:"박*민",dept:"간호학과",cancelAt:"2025-12-18",reason:"타교 등록",paidAmt:4529000,refundAmt:4529000,refundAt:"2025-12-20",account:"국민 ***-**-****",status:"환불완료"},
  ]);
  const [newUpload, setNewUpload] = useState([]);
  const fileRef = useRef();

  // 환불 데이터 엑셀 생성 (은행 환불 의뢰용)
  const generateRefundExcel = () => {
    // CSV로 생성 (실제로는 openpyxl 백엔드 API 호출)
    const header = "수험번호,성명,모집단위,포기일,등록금납부액,환불금액,환불계좌,비고\n";
    const rows = uploadedRefund.map(r=>
      `${r.examNo},${r.name},${r.dept},${r.cancelAt},${r.paidAmt},${r.refundAmt},${r.account},${r.reason}`
    ).join("\n");
    downloadFile(header+rows, `환불의뢰서_${new Date().toLocaleDateString("ko-KR").replace(/\./g,"")}.csv`, "text/csv;charset=utf-8");
  };

  const cols=[
    {key:"examNo",   label:"수험번호",  w:110,align:"left"},
    {key:"name",     label:"성명",      w:70},
    {key:"dept",     label:"모집단위",  w:130,align:"left"},
    {key:"cancelAt", label:"포기일",    w:90},
    {key:"reason",   label:"사유",      w:90,align:"left"},
    {key:"paidAmt",  label:"납부액",    w:100,render:r=><span style={{fontFamily:"monospace"}}>{r.paidAmt.toLocaleString()}원</span>},
    {key:"refundAmt",label:"환불액",    w:100,render:r=><strong style={{color:T.green,fontFamily:"monospace"}}>{r.refundAmt.toLocaleString()}원</strong>},
    {key:"account",  label:"환불계좌",  w:130,align:"left",render:r=><span style={{fontFamily:"monospace",fontSize:11}}>{r.account}</span>},
    {key:"status",   label:"처리상태",  w:80, render:r=><Badge variant={r.status==="환불완료"?"green":"yellow"}>{r.status}</Badge>},
  ];

  return (
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="isly300100CR" actions={
        <div style={{display:"flex",gap:6}}>
          <Btn icon="⬆" onClick={()=>fileRef.current.click()}>환불 신청 데이터 업로드</Btn>
          <Btn icon="⬇" variant="primary" onClick={generateRefundExcel}>은행 환불 의뢰서 생성</Btn>
          <Btn icon="📊" variant="success">환불 현황 엑셀</Btn>
          <input ref={fileRef} type="file" accept=".xlsx,.xls" style={{display:"none"}} onChange={()=>{}}/>
        </div>
      }>환불 레이아웃 · 데이터 생성</SectionTitle>

      <InfoBox>
        등록 포기 신청 데이터를 업로드하면 누적 관리됩니다.
        은행 환불 의뢰서(엑셀/CSV)를 생성하여 은행에 제출하면 일괄 환불 처리가 가능합니다.
        환불 완료 후 은행 결과 파일을 다시 업로드하면 처리 상태가 자동 갱신됩니다.
      </InfoBox>

      {/* 환불 기준 */}
      <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:8,padding:"14px 18px",marginBottom:14}}>
        <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:10}}>환불 기준 (고등교육법 시행령)</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8}}>
          {[
            {cond:"납부 후 등록 취소", rate:"전액 반환", color:T.green},
            {cond:"입학 후 30일 이내", rate:"2/3 반환",  color:T.blue},
            {cond:"입학 후 60일 이내", rate:"1/2 반환",  color:T.yellow},
            {cond:"60일 초과",          rate:"반환 없음", color:T.red},
          ].map((r,i)=>(
            <div key={i} style={{background:T.bg,borderRadius:7,padding:"10px 12px"}}>
              <div style={{fontSize:11,color:T.textMuted,marginBottom:4}}>{r.cond}</div>
              <div style={{fontSize:13,fontWeight:800,color:r.color}}>{r.rate}</div>
            </div>
          ))}
        </div>
      </div>

      <DataGrid cols={cols} rows={uploadedRefund} maxHeight={280}/>

      {/* 집계 */}
      <div style={{marginTop:12,display:"flex",gap:12,padding:"12px 16px",background:T.bg,border:`1px solid ${T.border}`,borderRadius:8}}>
        <span style={{fontSize:12,color:T.textSub}}>포기 신청 <strong style={{color:T.text}}>{uploadedRefund.length}</strong>건</span>
        <span style={{color:T.border}}>|</span>
        <span style={{fontSize:12,color:T.textSub}}>환불 총액 <strong style={{color:T.green,fontFamily:"monospace"}}>{uploadedRefund.reduce((a,r)=>a+r.refundAmt,0).toLocaleString()}원</strong></span>
        <span style={{color:T.border}}>|</span>
        <span style={{fontSize:12,color:T.textSub}}>완료 <strong style={{color:T.green}}>{uploadedRefund.filter(r=>r.status==="환불완료").length}</strong> / 대기 <strong style={{color:T.yellow}}>{uploadedRefund.filter(r=>r.status!=="환불완료").length}</strong></span>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   탭 라우터
   ════════════════════════════════════════════════════════════ */
export default function LayoutModule() {
  const [page, setPage] = useState("passLayout");
  const PAGES = [
    {id:"passLayout",   label:"합격자 발표 레이아웃"},
    {id:"regLayout",    label:"등록 안내 레이아웃"},
    {id:"refundLayout", label:"환불 데이터 생성"},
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
      {page==="passLayout"   && <ScreenPassLayout/>}
      {page==="regLayout"    && <ScreenRegLayout/>}
      {page==="refundLayout" && <ScreenRefundLayout/>}
    </div>
  );
}
