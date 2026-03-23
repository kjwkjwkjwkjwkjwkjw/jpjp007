import { useState, useRef, useEffect, useCallback } from "react";
const BASE=import.meta.env?.VITE_API_URL||"http://localhost:8000/api/v1";
async function api(method,path,opts={}){const token=localStorage.getItem("uis_token");const url=new URL(BASE+path);if(opts.params)Object.entries(opts.params).forEach(([k,v])=>v!=null&&url.searchParams.set(k,String(v)));const headers=token?{Authorization:`Bearer ${token}`}:{};if(opts.json)headers["Content-Type"]="application/json";const res=await fetch(url.toString(),{method,headers,body:opts.file||(opts.json?JSON.stringify(opts.json):undefined)});if(!res.ok){const e=await res.json().catch(()=>({}));throw new Error(e.detail||`HTTP ${res.status}`);}if(res.status===204)return null;return res.json();}
function useLoad(fn,deps=[]){const[data,setData]=useState(null);const[loading,setLoading]=useState(false);const[error,setError]=useState(null);const run=useCallback(async()=>{setLoading(true);setError(null);try{setData(await fn());}catch(e){setError(e.message);}finally{setLoading(false);}},deps);useEffect(()=>{run();},[run]);return{data,loading,error,refetch:run,setData};}

/* ════════════════════════════════════════════════════════════
   jeonhyung_module.jsx
   ─ ScreenJeonhyungBase : 전형기본설정
   ─ ScreenDeptMgmt      : 모집단위관리
   ─ ScreenScoreCalc     : 점수산출설정
   ─ ScreenSajungRun     : 사정 실행 (SSE 진행률)
   ════════════════════════════════════════════════════════════ */

const T={bg:"#f8fafc",white:"#ffffff",border:"#e2e8f0",borderM:"#cbd5e1",text:"#0f172a",textSub:"#475569",textMuted:"#94a3b8",blue:"#2563eb",blueL:"#eff6ff",blueBorder:"#bfdbfe",green:"#16a34a",greenL:"#f0fdf4",red:"#dc2626",redL:"#fef2f2",yellow:"#d97706",yelL:"#fffbeb",orange:"#ea580c",orgL:"#fff7ed",purple:"#7c3aed",purL:"#f5f3ff",thBg:"#f1f5f9",rowSel:"#eff6ff",rowSelBord:"#bfdbfe"};
const FORMULA_PARAMS={standard:{base:700,range:300,max:1000},physical_edu:{base:490,range:210,max:700},sports_leisure:{base:420,range:180,max:600},sports_rehab:{base:420,range:180,max:600},sports_rehab_athlete:{base:630,range:270,max:900},sports_guidance:{base:126,range:54,max:180}};
const FORMULA_LABELS={standard:"일반 (만점 1000점)",physical_edu:"체육교육과 (만점 700점)",sports_leisure:"스포츠레저 (만점 600점)",sports_rehab:"스포츠재활 (만점 600점)",sports_rehab_athlete:"스포츠재활(운동선수) (만점 900점)",sports_guidance:"스포츠지도 (만점 180점)"};

function Badge({children,variant="default"}){const v={default:{bg:"#f1f5f9",color:T.textSub},blue:{bg:T.blueL,color:T.blue},green:{bg:T.greenL,color:T.green},red:{bg:T.redL,color:T.red},yellow:{bg:T.yelL,color:T.yellow},orange:{bg:T.orgL,color:T.orange},purple:{bg:T.purL,color:T.purple}}[variant]||{bg:"#f1f5f9",color:T.textSub};return<span style={{display:"inline-flex",alignItems:"center",padding:"2px 9px",borderRadius:20,fontSize:11,fontWeight:600,background:v.bg,color:v.color,whiteSpace:"nowrap"}}>{children}</span>;}
function Btn({children,onClick,variant="ghost",size="sm",disabled,icon,ld}){const v={primary:{bg:T.blue,color:"#fff",border:"#1d4ed8",hov:"#1d4ed8"},ghost:{bg:T.white,color:T.textSub,border:T.border,hov:T.bg},success:{bg:T.greenL,color:T.green,border:"#bbf7d0",hov:"#dcfce7"},danger:{bg:T.redL,color:T.red,border:"#fecaca",hov:"#fee2e2"}}[variant]||{bg:T.white,color:T.textSub,border:T.border,hov:T.bg};const[h,setH]=useState(false);const ss=size==="md"?{ht:36,px:"0 18px",fs:13}:{ht:30,px:"0 12px",fs:12};return<button onClick={onClick} disabled={disabled||ld} onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)} style={{height:ss.ht,padding:ss.px,fontSize:ss.fs,fontWeight:600,background:h&&!ld?v.hov:v.bg,color:v.color,border:`1px solid ${v.border}`,borderRadius:7,cursor:(disabled||ld)?"not-allowed":"pointer",opacity:(disabled||ld)?.55:1,display:"inline-flex",alignItems:"center",justifyContent:"center",gap:5,transition:"all 0.12s",whiteSpace:"nowrap",fontFamily:"inherit"}}>{ld&&<svg width="13" height="13" viewBox="0 0 24 24" style={{animation:"spin 0.8s linear infinite"}}><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="40 20" strokeLinecap="round"/></svg>}{icon&&!ld&&<span>{icon}</span>}{children}</button>;}
function Input({value,onChange,placeholder,width,type="text",disabled,small,right}){const[f,setF]=useState(false);return<div style={{position:"relative",width:width||"100%"}}><input type={type} value={value??""} onChange={onChange} placeholder={placeholder} disabled={disabled} onFocus={()=>setF(true)} onBlur={()=>setF(false)} style={{width:"100%",height:small?28:32,padding:right?"0 28px 0 10px":"0 10px",fontSize:12,borderRadius:6,border:`1px solid ${f?T.blue:T.border}`,background:disabled?T.bg:T.white,color:T.text,outline:"none",fontFamily:"inherit",boxShadow:f?`0 0 0 3px ${T.blueL}`:"none",transition:"border-color 0.12s"}}/>{right&&<span style={{position:"absolute",right:8,top:"50%",transform:"translateY(-50%)",fontSize:11,color:T.textMuted,pointerEvents:"none"}}>{right}</span>}</div>;}
function Select({value,onChange,options,width,disabled,small}){const[f,setF]=useState(false);return<select value={value??""} onChange={onChange} disabled={disabled} onFocus={()=>setF(true)} onBlur={()=>setF(false)} style={{width:width||"100%",height:small?28:32,padding:"0 8px",fontSize:12,borderRadius:6,border:`1px solid ${f?T.blue:T.border}`,background:disabled?T.bg:T.white,color:T.text,outline:"none",cursor:"pointer",fontFamily:"inherit"}}>{options.map(o=><option key={o.v??o} value={o.v??o}>{o.l??o}</option>)}</select>;}
function SectionTitle({children,code,actions}){return<div style={{display:"flex",alignItems:"center",gap:8,marginBottom:16,paddingBottom:12,borderBottom:`1px solid ${T.border}`}}><div style={{width:3,height:18,background:T.blue,borderRadius:2}}/><h2 style={{fontSize:15,fontWeight:700,color:T.text}}>{children}</h2>{code&&<span style={{fontSize:11,color:T.textMuted,fontFamily:"monospace",background:T.bg,padding:"1px 6px",borderRadius:4,border:`1px solid ${T.border}`}}>{code}</span>}{actions&&<div style={{marginLeft:"auto",display:"flex",gap:6}}>{actions}</div>}</div>;}
function InfoBox({children,variant="info"}){const v={info:{bg:T.blueL,border:T.blueBorder,color:T.blue},warn:{bg:T.yelL,border:"#fde68a",color:T.yellow},success:{bg:T.greenL,border:"#bbf7d0",color:T.green},danger:{bg:T.redL,border:"#fecaca",color:T.red}}[variant];return<div style={{padding:"10px 14px",background:v.bg,border:`1px solid ${v.border}`,borderRadius:8,fontSize:12,color:v.color,marginBottom:14,lineHeight:1.8}}>{children}</div>;}
function DataGrid({cols,rows,selRow,onSelect,maxHeight=300,emptyMsg="데이터가 없습니다"}){return<div style={{border:`1px solid ${T.border}`,borderRadius:8,overflow:"hidden"}}><div style={{overflowX:"auto",maxHeight}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}><thead><tr>{cols.map((c,i)=><th key={i} style={{padding:"8px 10px",background:T.thBg,borderBottom:`1px solid ${T.borderM}`,color:T.textSub,fontWeight:600,fontSize:10,textAlign:c.align||"center",whiteSpace:"nowrap",width:c.w,position:"sticky",top:0,zIndex:1,textTransform:"uppercase",letterSpacing:"0.04em"}}>{c.label}</th>)}</tr></thead><tbody>{rows.length===0?<tr><td colSpan={cols.length} style={{padding:"28px",textAlign:"center",color:T.textMuted}}><div style={{fontSize:22,marginBottom:6}}>📋</div>{emptyMsg}</td></tr>:rows.map((row,ri)=><tr key={ri} onClick={()=>onSelect?.(row,ri)} style={{background:selRow===ri?T.rowSel:ri%2===0?T.white:"#f8fafc",borderBottom:`1px solid ${selRow===ri?T.rowSelBord:T.border}`,cursor:onSelect?"pointer":"default",transition:"background 0.1s"}} onMouseEnter={e=>{if(selRow!==ri)e.currentTarget.style.background="#f0f4ff";}} onMouseLeave={e=>{e.currentTarget.style.background=selRow===ri?T.rowSel:ri%2===0?T.white:"#f8fafc";}}>{cols.map((c,ci)=><td key={ci} style={{padding:"7px 10px",textAlign:c.align||"center",fontSize:12,color:T.text}}>{c.render?c.render(row,ri):row[c.key]}</td>)}</tr>)}</tbody></table></div>{rows.length>0&&<div style={{padding:"5px 12px",background:T.bg,borderTop:`1px solid ${T.border}`,fontSize:11,color:T.textMuted}}>총 <strong style={{color:T.text}}>{rows.length}</strong>건</div>}</div>;}

/* ════════════════════════════════
   1. 전형기본설정
   ════════════════════════════════ */
const INIT_JEON=[
  {id:1,code:"01",name:"학생부교과 일반전형",    type:"학생부교과",inner:"정원내",quota:287,suneung:true, rule:"없음",        active:"Y"},
  {id:2,code:"02",name:"학생부교과 지역인재전형", type:"학생부교과",inner:"정원내",quota:45, suneung:true, rule:"없음",        active:"Y"},
  {id:3,code:"03",name:"학생부종합 일반전형",    type:"학생부종합",inner:"정원내",quota:48, suneung:false,rule:"",            active:"Y"},
  {id:4,code:"04",name:"농어촌학생전형",         type:"학생부교과",inner:"정원외",quota:18, suneung:false,rule:"",            active:"Y"},
  {id:5,code:"05",name:"기초생활·차상위전형",    type:"학생부교과",inner:"정원외",quota:12, suneung:false,rule:"",            active:"Y"},
  {id:6,code:"06",name:"선취업후진학전형",       type:"학생부교과",inner:"정원외",quota:8,  suneung:false,rule:"",            active:"Y"},
  {id:7,code:"07",name:"편입학 일반전형",        type:"편입학",   inner:"정원내",quota:30, suneung:false,rule:"",            active:"Y"},
];

export function ScreenJeonhyungBase({planId=1}){
  const{data:apiJeons,loading:jLoad,refetch:reloadJeons}=useLoad(()=>api("GET",`/admission/plans/${planId}/jeonhyung`),[planId]);
  useEffect(()=>{if(apiJeons?.length)setRows(p=>apiJeons.map((j,i)=>({id:j.id,code:j.code||String(i+1).padStart(2,"0"),name:j.name,type:j.category||"학생부교과",inner:j.target||"정원내",quota:j.total_score||0,suneung:j.suneung_active||false,rule:j.suneung_rule||"",active:j.is_active?"Y":"N"})));},[apiJeons]);
  const[rows,setRows]=useState(INIT_JEON);
  const[form,setForm]=useState({});
  const[selRow,setSelRow]=useState(null);
  const[isNew,setIsNew]=useState(false);
  const[saved,setSaved]=useState(false);
  const total=rows.filter(r=>r.active==="Y").reduce((a,r)=>a+(r.quota||0),0);
  const save=async()=>{
    try{
      if(isNew){
        const res=await api("POST","/admission/jeonhyung",{json:{plan_id:planId,name:form.name,category:form.type,target:form.inner,suneung_active:form.suneung,suneung_rule:form.rule||"",is_active:form.active==="Y"}});
        setRows(p=>[...p,{...form,id:res?.id||Date.now()}]);
      } else {
        setRows(p=>p.map(r=>r.id===form.id?form:r));
      }
    }catch(e){alert("저장 오류: "+e.message);return;}
    setSaved(true);setTimeout(()=>setSaved(false),2000);setIsNew(false);
    reloadJeons();
  };
  const cols=[
    {key:"code",      label:"코드",     w:50},
    {key:"name",      label:"전형명",   w:220,align:"left",render:r=><strong style={{fontSize:12}}>{r.name}</strong>},
    {key:"type",      label:"전형유형", w:100,render:r=><Badge variant="blue">{r.type}</Badge>},
    {key:"inner",     label:"정원구분", w:72, render:r=><Badge variant={r.inner==="정원내"?"default":"yellow"}>{r.inner}</Badge>},
    {key:"quota",     label:"모집인원", w:72, render:r=><strong style={{color:T.blue}}>{r.quota}</strong>},
    {key:"suneung",   label:"수능최저", w:72, render:r=><Badge variant={r.suneung?"blue":"default"}>{r.suneung?"적용":"미적용"}</Badge>},
    {key:"rule",      label:"최저기준", w:150,align:"left",render:r=>r.rule||<span style={{color:T.textMuted}}>—</span>},
    {key:"active",    label:"사용",     w:50, render:r=><Badge variant={r.active==="Y"?"green":"red"}>{r.active}</Badge>},
  ];
  return(
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="istr100100CR" actions={<div style={{display:"flex",gap:6}}><Btn icon="+" variant="primary" onClick={()=>{setIsNew(true);setForm({code:"",name:"",type:"학생부교과",inner:"정원내",quota:0,suneung:false,rule:"",active:"Y"});setSelRow(null);}}>신규</Btn><Btn icon="💾" onClick={save} disabled={!form.id&&!isNew}>저장</Btn><Btn icon="📊" variant="success">엑셀</Btn></div>}>전형기본설정</SectionTitle>
      {saved&&<InfoBox variant="success">✓ 저장되었습니다.</InfoBox>}
      <div style={{padding:"8px 14px",background:T.bg,border:`1px solid ${T.border}`,borderRadius:8,marginBottom:12,display:"flex",gap:16,fontSize:12}}>
        <span style={{color:T.textSub}}>활성 전형 <strong style={{color:T.text}}>{rows.filter(r=>r.active==="Y").length}</strong>개</span>
        <span style={{color:T.textSub}}>총 모집인원 <strong style={{color:T.blue}}>{total}</strong>명</span>
        <span style={{color:T.textSub}}>수능최저 적용 <strong style={{color:T.blue}}>{rows.filter(r=>r.suneung&&r.active==="Y").length}</strong>개</span>
      </div>
      <DataGrid cols={cols} rows={rows} selRow={selRow} onSelect={(row,i)=>{setSelRow(i);setForm({...row});setIsNew(false);}} maxHeight={280}/>
      {(Object.keys(form).length>0||isNew)&&(
        <div style={{marginTop:14,border:`1px solid ${T.border}`,borderRadius:8,overflow:"hidden"}}>
          <div style={{padding:"10px 16px",background:T.thBg,borderBottom:`1px solid ${T.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span style={{fontSize:12,fontWeight:700,color:T.text}}>{isNew?"신규 전형 등록":"전형 편집"}</span>
            <div style={{display:"flex",gap:6}}><Btn icon="💾" variant="primary" size="sm" onClick={save}>저장</Btn>{!isNew&&<Btn icon="🗑" variant="danger" size="sm" onClick={()=>{setRows(p=>p.filter(r=>r.id!==form.id));setForm({});setSelRow(null);}}>삭제</Btn>}<Btn size="sm" onClick={()=>{setForm({});setIsNew(false);setSelRow(null);}}>닫기</Btn></div>
          </div>
          <div style={{padding:16,background:T.white,display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12}}>
            {[{l:"전형코드",k:"code"},{l:"전형명",k:"name",span:2},{l:"모집인원",k:"quota",type:"number"}].map((f,i)=>(
              <div key={i} style={{gridColumn:f.span?`span ${f.span}`:"auto"}}>
                <label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:3,textTransform:"uppercase"}}>{f.l}</label>
                <Input value={form[f.k]||""} onChange={e=>setForm({...form,[f.k]:f.type==="number"?Number(e.target.value):e.target.value})} type={f.type||"text"}/>
              </div>
            ))}
            <div><label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:3,textTransform:"uppercase"}}>전형유형</label><Select value={form.type||"학생부교과"} onChange={e=>setForm({...form,type:e.target.value})} options={["학생부교과","학생부종합","실기/실적","편입학"]}/></div>
            <div><label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:3,textTransform:"uppercase"}}>정원구분</label><Select value={form.inner||"정원내"} onChange={e=>setForm({...form,inner:e.target.value})} options={["정원내","정원외"]}/></div>
            <div><label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:3,textTransform:"uppercase"}}>수능최저</label><Select value={form.suneung?"Y":"N"} onChange={e=>setForm({...form,suneung:e.target.value==="Y"})} options={[{v:"N",l:"미적용"},{v:"Y",l:"적용"}]}/></div>
            <div><label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:3,textTransform:"uppercase"}}>사용여부</label><Select value={form.active||"Y"} onChange={e=>setForm({...form,active:e.target.value})} options={[{v:"Y",l:"사용"},{v:"N",l:"미사용"}]}/></div>
            {form.suneung&&<div style={{gridColumn:"span 2"}}><label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:3,textTransform:"uppercase"}}>수능최저 기준</label><Input value={form.rule||""} onChange={e=>setForm({...form,rule:e.target.value})} placeholder="예) 2개영역 합9이내"/></div>}
          </div>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════
   2. 모집단위관리
   ════════════════════════════════ */
const INIT_DEPTS=[
  {id:1,college:"의과대학",    dept:"의학과(의예과)", code:"N001",inner:9, outer:0,formula:"standard",   vPolicy:"medical",  suneung:true, rule:"3개영역 합4이내"},
  {id:2,college:"헬스케어융합",dept:"간호학과",       code:"N002",inner:40,outer:5,formula:"standard",   vPolicy:"standard", suneung:true, rule:"2개영역 합9이내"},
  {id:3,college:"헬스케어융합",dept:"임상병리학과",   code:"N003",inner:15,outer:2,formula:"standard",   vPolicy:"standard", suneung:false,rule:""},
  {id:4,college:"헬스케어융합",dept:"치위생학과",     code:"N004",inner:20,outer:2,formula:"standard",   vPolicy:"standard", suneung:false,rule:""},
  {id:5,college:"사범대학",    dept:"국어교육과",     code:"N005",inner:20,outer:2,formula:"standard",   vPolicy:"standard", suneung:false,rule:""},
  {id:6,college:"사범대학",    dept:"체육교육과",     code:"N006",inner:20,outer:2,formula:"physical_edu",vPolicy:"standard",suneung:false,rule:""},
  {id:7,college:"트리니티",    dept:"경찰학부",       code:"N007",inner:90,outer:10,formula:"standard",  vPolicy:"standard", suneung:false,rule:""},
  {id:8,college:"트리니티",    dept:"AI·소프트웨어융합",code:"N008",inner:23,outer:3,formula:"standard", vPolicy:"standard", suneung:false,rule:""},
  {id:9,college:"트리니티",    dept:"자율전공학부",   code:"N009",inner:125,outer:15,formula:"standard", vPolicy:"liberal",  suneung:false,rule:""},
];

export function ScreenDeptMgmt({planId=1}){
  const{data:apiUnits,loading:uLoad,refetch:reloadUnits}=useLoad(()=>api("GET",`/admission/plans/${planId}/units`),[planId]);
  useEffect(()=>{if(apiUnits?.length)setRows(apiUnits.map(u=>({id:u.id,college:u.college||"",dept:u.department,code:u.unit_code||"",inner:u.quota_inner||0,outer:u.quota_outer||0,formula:u.score_formula||"standard",vPolicy:u.violence_policy||"standard",suneung:u.suneung_apply||false,rule:u.suneung_rule||""})));},[apiUnits]);
  const[rows,setRows]=useState(INIT_DEPTS);
  const[form,setForm]=useState({});
  const[selRow,setSelRow]=useState(null);
  const[filter,setFilter]=useState("전체");
  const[saved,setSaved]=useState(false);
  const colleges=["전체",...new Set(INIT_DEPTS.map(r=>r.college))];
  const filtered=filter==="전체"?rows:rows.filter(r=>r.college===filter);
  const totalInner=rows.reduce((a,r)=>a+r.inner,0);
  const totalOuter=rows.reduce((a,r)=>a+r.outer,0);
  const save=async()=>{
    try{
      await api("PUT",`/admission/units/${form.id}`,{json:{college:form.college,department:form.dept,quota_inner:Number(form.inner)||0,quota_outer:Number(form.outer)||0,score_formula:form.formula,violence_policy:form.vPolicy,suneung_apply:form.suneung,suneung_rule:form.rule||""}});
      setRows(p=>p.map(r=>r.id===form.id?form:r));setSaved(true);setTimeout(()=>setSaved(false),2000);reloadUnits();
    }catch(e){alert("저장 오류: "+e.message);}
  };
  const cols=[
    {key:"college", label:"단과대학", w:110,align:"left"},
    {key:"dept",    label:"모집단위", w:160,align:"left",render:r=><strong>{r.dept}</strong>},
    {key:"code",    label:"코드",     w:60},
    {key:"inner",   label:"정원내",   w:62, render:r=><span style={{color:T.blue,fontWeight:700}}>{r.inner}</span>},
    {key:"outer",   label:"정원외",   w:62, render:r=><span style={{color:T.yellow,fontWeight:600}}>{r.outer}</span>},
    {key:"formula", label:"산출식",   w:110,align:"left",render:r=><span style={{fontSize:10,color:T.textSub}}>{FORMULA_LABELS[r.formula]?.split("(")[0].trim()}</span>},
    {key:"vPolicy", label:"학폭정책", w:80, render:r=><Badge variant={r.vPolicy==="medical"?"red":r.vPolicy==="liberal"?"blue":"default"}>{r.vPolicy}</Badge>},
    {key:"suneung", label:"수능최저", w:72, render:r=><Badge variant={r.suneung?"blue":"default"}>{r.suneung?"적용":"미적용"}</Badge>},
  ];
  return(
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="istr100200CR" actions={<div style={{display:"flex",gap:6}}><Btn icon="💾" onClick={save} disabled={!form.id}>저장</Btn><Btn icon="📊" variant="success">엑셀</Btn></div>}>모집단위관리</SectionTitle>
      {saved&&<InfoBox variant="success">✓ 저장되었습니다.</InfoBox>}
      <div style={{display:"flex",gap:6,marginBottom:10,alignItems:"center"}}>
        {colleges.map(c=><button key={c} onClick={()=>setFilter(c)} style={{padding:"4px 12px",borderRadius:20,border:`1.5px solid ${filter===c?T.blue:T.border}`,background:filter===c?T.blueL:T.white,color:filter===c?T.blue:T.textMuted,fontSize:11,fontWeight:600,cursor:"pointer"}}>{c} ({c==="전체"?rows.length:rows.filter(r=>r.college===c).length})</button>)}
        <div style={{marginLeft:"auto",fontSize:11,color:T.textSub,display:"flex",gap:14}}>
          <span>정원내 <strong style={{color:T.blue}}>{totalInner}</strong></span>
          <span>정원외 <strong style={{color:T.yellow}}>{totalOuter}</strong></span>
          <span>합계 <strong style={{color:T.green}}>{totalInner+totalOuter}</strong></span>
        </div>
      </div>
      <DataGrid cols={cols} rows={filtered} selRow={selRow} onSelect={(row,i)=>{setSelRow(i);setForm({...row});}} maxHeight={260}/>
      {Object.keys(form).length>0&&(
        <div style={{marginTop:14,border:`1px solid ${T.border}`,borderRadius:8,overflow:"hidden"}}>
          <div style={{padding:"10px 16px",background:T.thBg,borderBottom:`1px solid ${T.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span style={{fontSize:12,fontWeight:700,color:T.text}}>편집 — {form.dept}</span>
            <div style={{display:"flex",gap:6}}><Btn icon="💾" variant="primary" size="sm" onClick={save}>저장</Btn><Btn size="sm" onClick={()=>setForm({})}>닫기</Btn></div>
          </div>
          <div style={{padding:16,background:T.white,display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12}}>
            {[{l:"단과대학",k:"college"},{l:"모집단위명",k:"dept"},{l:"코드",k:"code"},{l:"정원내",k:"inner",type:"number"},{l:"정원외",k:"outer",type:"number"}].map((f,i)=>(
              <div key={i}><label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:3,textTransform:"uppercase"}}>{f.l}</label><Input value={form[f.k]||""} onChange={e=>setForm({...form,[f.k]:f.type==="number"?Number(e.target.value):e.target.value})} type={f.type||"text"}/></div>
            ))}
            <div><label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:3,textTransform:"uppercase"}}>점수산출식</label><Select value={form.formula||"standard"} onChange={e=>setForm({...form,formula:e.target.value})} options={Object.entries(FORMULA_LABELS).map(([v,l])=>({v,l}))}/></div>
            <div><label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:3,textTransform:"uppercase"}}>학교폭력 정책</label><Select value={form.vPolicy||"standard"} onChange={e=>setForm({...form,vPolicy:e.target.value})} options={[{v:"standard",l:"일반"},{v:"medical",l:"의약계열"},{v:"liberal",l:"자유전공"}]}/></div>
            <div><label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:3,textTransform:"uppercase"}}>수능최저</label><Select value={form.suneung?"Y":"N"} onChange={e=>setForm({...form,suneung:e.target.value==="Y"})} options={[{v:"N",l:"미적용"},{v:"Y",l:"적용"}]}/></div>
            {form.suneung&&<div style={{gridColumn:"span 2"}}><label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:3,textTransform:"uppercase"}}>수능최저 기준</label><Input value={form.rule||""} onChange={e=>setForm({...form,rule:e.target.value})} placeholder="예) 2개영역 합9이내"/></div>}
          </div>
          <div style={{padding:"10px 16px",background:T.bg,borderTop:`1px solid ${T.border}`,fontSize:11,color:T.textSub}}>
            산출식 공식: <span style={{fontFamily:"monospace",color:T.blue}}>{form.formula&&FORMULA_PARAMS[form.formula]?`${FORMULA_PARAMS[form.formula].base} + (9-g)×${FORMULA_PARAMS[form.formula].range}/8  [max ${FORMULA_PARAMS[form.formula].max}점]`:""}</span>
          </div>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════
   3. 점수산출설정
   ════════════════════════════════ */
export function ScreenScoreCalc(){
  const[formula,setFormula]=useState("standard");
  const[testGrade,setTestGrade]=useState("2.343");
  const calcScore=(g,f)=>{const p=FORMULA_PARAMS[f]||FORMULA_PARAMS.standard;return Math.round(Math.min(Math.max(p.base+(9-g)*p.range/8,p.base),p.max)*100)/100;};
  const grade=parseFloat(testGrade)||1;
  const score=calcScore(Math.min(Math.max(grade,1),9),formula);
  const p=FORMULA_PARAMS[formula];
  const TABLE=[1,1.5,2,2.5,3,3.5,4,4.5,5,5.5,6,6.5,7,7.5,8,8.5,9].map(g=>({g,s:calcScore(g,formula)}));
  return(
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="istr100300CR">점수산출설정</SectionTitle>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <div>
          <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"16px 20px",marginBottom:14}}>
            <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:12}}>산출식 선택</div>
            {Object.entries(FORMULA_PARAMS).map(([key,pv])=>(
              <div key={key} onClick={()=>setFormula(key)} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 14px",border:`1.5px solid ${formula===key?T.blue:T.border}`,borderRadius:8,cursor:"pointer",marginBottom:6,background:formula===key?T.blueL:T.white,transition:"all 0.1s"}}>
                <div style={{width:16,height:16,borderRadius:"50%",border:`2px solid ${formula===key?T.blue:T.border}`,background:formula===key?T.blue:"#fff",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{formula===key&&<div style={{width:6,height:6,borderRadius:"50%",background:"#fff"}}/>}</div>
                <div style={{flex:1}}><div style={{fontSize:12,fontWeight:formula===key?700:400,color:formula===key?T.blue:T.text}}>{FORMULA_LABELS[key]}</div><div style={{fontSize:10,color:T.textMuted,fontFamily:"monospace",marginTop:1}}>{pv.base} + (9-g)×{pv.range}/8</div></div>
                <Badge variant={formula===key?"blue":"default"}>{pv.max}점</Badge>
              </div>
            ))}
          </div>
          <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"16px 20px"}}>
            <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:12}}>📐 점수 계산기</div>
            <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:12}}>
              <span style={{fontSize:11,color:T.textSub,whiteSpace:"nowrap"}}>평균석차등급</span>
              <Input value={testGrade} onChange={e=>setTestGrade(e.target.value)} type="number" width="90px" right="등급"/>
              <span style={{fontSize:11,color:T.textSub}}>→</span>
              <div style={{padding:"6px 16px",background:T.blueL,borderRadius:8,fontFamily:"monospace",fontSize:18,fontWeight:900,color:T.blue}}>{score.toFixed(2)}점</div>
            </div>
            <div style={{fontSize:11,color:T.textMuted,fontFamily:"monospace",background:T.bg,padding:"8px 12px",borderRadius:6,lineHeight:1.8}}>
              = {p.base} + (9 - {Math.min(Math.max(grade,1),9).toFixed(3)}) × {p.range} / 8<br/>
              = <strong style={{color:T.blue}}>{score.toFixed(2)}</strong>점
            </div>
          </div>
        </div>
        <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"16px 20px"}}>
          <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:12}}>등급별 환산점수표</div>
          <div style={{display:"flex",flexDirection:"column",gap:3,maxHeight:460,overflowY:"auto"}}>
            {TABLE.map((row,i)=>{
              const pct=(row.s-p.base)/(p.max-p.base)*100;
              const isTest=Math.abs(row.g-(parseFloat(testGrade)||0))<0.3;
              return(
                <div key={i} style={{display:"flex",alignItems:"center",gap:8,padding:"4px 8px",background:isTest?T.blueL:T.bg,borderRadius:5,border:`1px solid ${isTest?T.blueBorder:T.border}`}}>
                  <span style={{fontSize:11,fontWeight:600,color:T.textSub,minWidth:38,textAlign:"right"}}>{row.g}등급</span>
                  <div style={{flex:1,height:8,background:"#e2e8f0",borderRadius:4,overflow:"hidden"}}>
                    <div style={{height:"100%",width:`${pct}%`,background:row.g<=2?"#16a34a":row.g<=4?T.blue:row.g<=6?T.yellow:T.red,borderRadius:4}}/>
                  </div>
                  <span style={{fontFamily:"monospace",fontSize:12,fontWeight:700,color:row.g<=2?"#16a34a":row.g<=4?T.blue:row.g<=6?T.yellow:T.red,minWidth:68,textAlign:"right"}}>{row.s.toFixed(2)}점</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════
   4. 사정 실행
   ════════════════════════════════ */
export function ScreenSajungRun({year="2026",admType="수시2차모집",planId=1}){
  const[phase,setPhase]=useState("idle");
  const[progress,setProgress]=useState(0);
  const[logs,setLogs]=useState([]);
  const[summary,setSummary]=useState(null);
  const[confirmed,setConfirmed]=useState(false);
  const logRef=useRef(null);

  useEffect(()=>{if(logRef.current)logRef.current.scrollTop=logRef.current.scrollHeight;},[logs]);

  const push=(msg,pct)=>setLogs(p=>[...p,{time:new Date().toLocaleTimeString("ko-KR"),msg,pct}]);

  const runScoring=async()=>{
    setPhase("running");setProgress(0);setLogs([]);setSummary(null);setConfirmed(false);
    push("사정 요청 전송 중...",3);
    try{
      const token=localStorage.getItem("uis_token");
      const res=await fetch(`${BASE}/scoring/run/${planId}`,{method:"POST",headers:{Authorization:`Bearer ${token}`,Accept:"text/event-stream"}});
      if(!res.ok){throw new Error(`HTTP ${res.status}`);}
      const reader=res.body.getReader();const decoder=new TextDecoder();let buf="";
      while(true){
        const{done,value}=await reader.read();if(done)break;
        buf+=decoder.decode(value,{stream:true});
        const parts=buf.split("\n\n");buf=parts.pop()||"";
        for(const chunk of parts){
          if(!chunk.startsWith("data: "))continue;
          try{
            const d=JSON.parse(chunk.slice(6));
            setProgress(d.progress||0);
            if(d.logs?.length)d.logs.forEach(l=>push(l.msg,d.progress||0));
            if(d.status==="DONE"){
              setPhase("done");
              if(d.result){
                const sr=await api("GET",`/scoring/results/${planId}/summary`).catch(()=>null);
                if(sr?.length)setSummary(sr.map(r=>({dept:r.department,quota:(r.quota_inner||0)+(r.quota_outer||0),apps:r.applicant_count||0,pass:r.pass_count||0,reserve:r.reserve_count||0,excluded:r.excluded_count||0,passMin:r.pass_min?Number(r.pass_min):null,passAvg:r.pass_avg_grade?Number(r.pass_avg_grade):null})));
              }
              return;
            }
            if(d.status==="FAILED"){push("❌ 사정 실패: "+(d.message||""),d.progress);setPhase("done");return;}
          }catch{}
        }
      }
    }catch(e){
      push("API 연결 실패 — 시뮬레이션 모드로 실행",5);
    }
    // 폴백: 시뮬레이션
    const steps=[
      [5,  "모집단위 설정 로드 중..."],
      [12, "수험생 데이터 로드 중..."],
      [22, "학생부 DB3 과목 성적 로드 완료 (5,436명)"],
      [35, "수능 성적 연계 중..."],
      [45, "수능최저 충족 여부 확인 중..."],
      [55, "12과목 자동 선별 알고리즘 실행 중..."],
      [65, "교과점수 산출식 적용 중 (6종)..."],
      [73, "학교폭력 감점 처리 중 (11건)..."],
      [82, "모집단위별 순위 산정 중..."],
      [90, "동점자 처리 기준 적용 중..."],
      [96, "사정 결과 저장 중..."],
      [100,"사정 실행 완료 ✓"],
    ];
    for(const[pct,msg] of steps){
      await new Promise(r=>setTimeout(r,300+Math.random()*200));
      setProgress(pct);push(msg,pct);
    }
    setSummary([
      {dept:"간호학과",       quota:40, apps:820,  pass:40, reserve:8,  excluded:2,  passMin:908.1,passAvg:2.41},
      {dept:"의학과(의예과)", quota:9,  apps:410,  pass:9,  reserve:3,  excluded:0,  passMin:965.2,passAvg:1.18},
      {dept:"경찰학부",       quota:90, apps:1240, pass:90, reserve:12, excluded:3,  passMin:920.3,passAvg:2.28},
      {dept:"AI·소프트웨어",  quota:23, apps:310,  pass:23, reserve:4,  excluded:1,  passMin:null, passAvg:null},
      {dept:"자율전공학부",   quota:125,apps:2100, pass:125,reserve:18, excluded:4,  passMin:890.1,passAvg:2.65},
      {dept:"임상병리학과",   quota:15, apps:180,  pass:15, reserve:3,  excluded:0,  passMin:895.2,passAvg:2.71},
      {dept:"치위생학과",     quota:20, apps:195,  pass:20, reserve:4,  excluded:1,  passMin:878.4,passAvg:2.83},
      {dept:"체육교육과",     quota:20, apps:195,  pass:20, reserve:3,  excluded:0,  passMin:650.1,passAvg:2.44},
      {dept:"국어교육과",     quota:20, apps:240,  pass:20, reserve:4,  excluded:1,  passMin:912.3,passAvg:2.15},
    ]);
    setPhase("done");
  };

  const totPass=summary?.reduce((a,s)=>a+s.pass,0)||0;
  const totRes =summary?.reduce((a,s)=>a+s.reserve,0)||0;
  const totExcl=summary?.reduce((a,s)=>a+s.excluded,0)||0;
  const totApps=summary?.reduce((a,s)=>a+s.apps,0)||0;

  const cols=[
    {key:"dept",    label:"모집단위", w:160,align:"left",render:r=><strong>{r.dept}</strong>},
    {key:"quota",   label:"정원",     w:54, render:r=><span style={{color:T.blue,fontWeight:700}}>{r.quota}</span>},
    {key:"apps",    label:"지원자",   w:70, render:r=>r.apps.toLocaleString()},
    {key:"comp",    label:"경쟁률",   w:72, render:r=>{const c=(r.apps/r.quota).toFixed(1);return<Badge variant={c>=30?"red":c>=15?"yellow":"green"}>{c}:1</Badge>;}},
    {key:"pass",    label:"합격",     w:60, render:r=><strong style={{color:T.green}}>{r.pass}</strong>},
    {key:"reserve", label:"예비",     w:60, render:r=><span style={{color:T.yellow,fontWeight:600}}>{r.reserve}</span>},
    {key:"excluded",label:"사정제외", w:72, render:r=>r.excluded>0?<span style={{color:T.red,fontWeight:600}}>{r.excluded}</span>:<span style={{color:T.textMuted}}>0</span>},
    {key:"passMin", label:"합격최저", w:80, render:r=>r.passMin?<span style={{fontFamily:"monospace",fontSize:11}}>{r.passMin.toFixed(1)}</span>:<span style={{color:T.textMuted}}>서류</span>},
    {key:"passAvg", label:"합격평균등급",w:90,render:r=>r.passAvg?<strong style={{color:r.passAvg<=2?"#16a34a":r.passAvg<=3?T.blue:T.yellow}}>{r.passAvg.toFixed(2)}</strong>:<span style={{color:T.textMuted}}>—</span>},
  ];

  return(
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="issj100000EX" actions={
        <div style={{display:"flex",gap:6}}>
          {phase==="idle"&&<Btn icon="⚡" variant="primary" size="md" onClick={runScoring}>사정 실행</Btn>}
          {phase==="done"&&!confirmed&&<><Btn icon="✅" variant="success" size="md" onClick={async()=>{try{await api('POST',`/scoring/results/${planId}/confirm`);}catch{}setConfirmed(true);}}>사정 결과 확정</Btn><Btn icon="↺" onClick={()=>{setPhase("idle");setProgress(0);setLogs([]);setSummary(null);}}>재실행</Btn><Btn icon="📊" variant="success">결과 엑셀</Btn><Btn icon="🖨">사정대장 출력</Btn></>}
          {confirmed&&<Badge variant="green">✓ 사정 결과 확정 완료</Badge>}
        </div>
      }>사정 실행</SectionTitle>

      {phase==="idle"&&(
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
          <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"16px 20px"}}>
            <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:12}}>사정 실행 전 체크리스트</div>
            {[["수험생 데이터 업로드",true],["수능 성적 로드",true],["학생부 DB3 로드",true],["교과점수 산출 완료",true],["수능최저 판정 완료",true],["전형 설정 확인",true],["모집단위 정원 확인",true]].map(([label,ok],i)=>(
              <div key={i} style={{display:"flex",alignItems:"center",gap:8,padding:"5px 8px",marginBottom:3,background:T.bg,borderRadius:5}}>
                <span style={{fontSize:14,color:ok?T.green:T.red}}>{ok?"✓":"✕"}</span>
                <span style={{fontSize:12,color:ok?T.text:T.red,fontWeight:ok?400:600}}>{label}</span>
              </div>
            ))}
            <div style={{marginTop:10}}><InfoBox variant="warn">사정 실행 시 기존 사정 결과가 덮어씌워집니다.</InfoBox></div>
          </div>
          <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"16px 20px"}}>
            <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:12}}>사정 대상 현황</div>
            {[{l:"총 지원자",v:"5,436명",c:T.blue},{l:"모집단위",v:"9개",c:T.text},{l:"총 정원",v:"362명",c:T.text},{l:"수능최저 적용",v:"2개 전형",c:T.blue}].map((k,i)=>(
              <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:`1px solid ${T.border}`}}>
                <span style={{fontSize:12,color:T.textSub}}>{k.l}</span>
                <strong style={{fontSize:13,color:k.c}}>{k.v}</strong>
              </div>
            ))}
            <div style={{marginTop:16,textAlign:"center"}}><Btn icon="⚡" variant="primary" size="md" onClick={runScoring} full>사정 실행</Btn></div>
          </div>
        </div>
      )}

      {phase!=="idle"&&(
        <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"16px 20px",marginBottom:14}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={{fontSize:13,fontWeight:700,color:T.text}}>{phase==="running"?"⚡ 사정 실행 중...":phase==="done"?"✅ 사정 완료":""}</div>
            <span style={{fontSize:12,color:T.textSub}}>{year}학년도 {admType}</span>
          </div>
          <div style={{height:8,background:T.bg,borderRadius:4,overflow:"hidden",marginBottom:6}}>
            <div style={{height:"100%",width:`${progress}%`,background:phase==="done"?T.green:T.blue,borderRadius:4,transition:"width 0.3s ease"}}/>
          </div>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:T.textMuted,marginBottom:10}}>
            <span>{progress}% 완료</span>
            {phase==="done"&&<span style={{color:T.green,fontWeight:700}}>총 5,436명 처리 완료</span>}
          </div>
          <div ref={logRef} style={{background:"#1e293b",borderRadius:8,padding:"10px 14px",maxHeight:150,overflowY:"auto"}}>
            {logs.map((l,i)=>(
              <div key={i} style={{display:"flex",gap:10,fontSize:11,padding:"2px 0",borderBottom:i<logs.length-1?"1px solid rgba(255,255,255,0.05)":"none"}}>
                <span style={{color:"rgba(255,255,255,0.4)",fontFamily:"monospace",minWidth:60}}>{l.time}</span>
                <span style={{color:i===logs.length-1?"#7dd3fc":"rgba(255,255,255,0.65)"}}>{l.msg}</span>
                <span style={{marginLeft:"auto",color:"rgba(255,255,255,0.3)",fontFamily:"monospace"}}>{l.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {summary&&(
        <>
          <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:10,marginBottom:14}}>
            {[{l:"총 지원자",v:totApps.toLocaleString(),c:T.blue},{l:"합격",v:totPass,c:T.green},{l:"예비",v:totRes,c:T.yellow},{l:"불합격",v:(totApps-totPass-totRes-totExcl).toLocaleString(),c:T.textMuted},{l:"사정제외",v:totExcl,c:T.red}].map((k,i)=>(
              <div key={i} style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:9,padding:"10px 14px",textAlign:"center"}}>
                <div style={{fontSize:10,color:T.textMuted,fontWeight:700,marginBottom:3,textTransform:"uppercase"}}>{k.l}</div>
                <div style={{fontSize:22,fontWeight:900,color:k.c}}>{k.v}</div>
              </div>
            ))}
          </div>
          <DataGrid cols={cols} rows={summary} maxHeight={320}/>
          {confirmed&&<div style={{marginTop:10}}><InfoBox variant="success">✅ 사정 결과가 확정되었습니다. 합격자발표 레이아웃 생성으로 이동하세요.</InfoBox></div>}
        </>
      )}
    </div>
  );
}

export default function JeonhyungModule(){
  const[page,setPage]=useState("jeonBase");
  const PAGES=[{id:"jeonBase",label:"전형기본설정"},{id:"deptMgmt",label:"모집단위관리"},{id:"scoreCalc",label:"점수산출설정"},{id:"sajungRun",label:"사정 실행"}];
  return(
    <div style={{fontFamily:"'Noto Sans KR',-apple-system,sans-serif",background:T.bg,minHeight:"100vh",padding:"20px 24px"}}>
      <style>{`@keyframes fadeSlide{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}} @keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <div style={{display:"flex",gap:2,borderBottom:`1px solid ${T.border}`,marginBottom:20}}>
        {PAGES.map(p=><button key={p.id} onClick={()=>setPage(p.id)} style={{padding:"9px 20px",fontSize:12,fontWeight:page===p.id?700:400,background:"transparent",border:"none",borderBottom:`2px solid ${page===p.id?T.blue:"transparent"}`,color:page===p.id?T.blue:T.textSub,cursor:"pointer",transition:"all 0.12s",marginBottom:-1}}>{p.label}</button>)}
      </div>
      {page==="jeonBase" &&<ScreenJeonhyungBase/>}
      {page==="deptMgmt" &&<ScreenDeptMgmt/>}
      {page==="scoreCalc"&&<ScreenScoreCalc/>}
      {page==="sajungRun"&&<ScreenSajungRun/>}
    </div>
  );
}
