import { useState, useCallback, useEffect, Suspense } from "react";
import * as AdminMod    from "./pages/admin_system_v2.jsx";
import * as ApplyMod    from "./pages/apply_data_module.jsx";
import * as JeonMod     from "./pages/jeonhyung_module.jsx";
import * as ResultsMod  from "./pages/results_module.jsx";
import * as RegMod      from "./pages/reg_detail_module.jsx";
import * as TuitionMod  from "./pages/tuition_module.jsx";
import * as TransMod    from "./pages/transfer_module.jsx";
import * as ScoreMod    from "./pages/score_module.jsx";
import * as LayoutMod   from "./pages/layout_module.jsx";

const MOD = {
  admin_system_v2:   AdminMod,
  apply_data_module: ApplyMod,
  jeonhyung_module:  JeonMod,
  results_module:    ResultsMod,
  reg_detail_module: RegMod,
  tuition_module:    TuitionMod,
  transfer_module:   TransMod,
  score_module:      ScoreMod,
  layout_module:     LayoutMod,
};
/* ═══════════════════════════════════════════════════════════════
   App_integrated.jsx — UIS 입학관리시스템 완전 통합 v2
   모든 모듈 동적 로드 + 실API 연동
   ═══════════════════════════════════════════════════════════════ */

const BASE="/api/v1";
async function api(method,path,opts={}){const token=localStorage.getItem("uis_token");const url=new URL(BASE+path,location.origin);if(opts.params)Object.entries(opts.params).forEach(([k,v])=>v!=null&&url.searchParams.set(k,String(v)));const headers=token?{Authorization:`Bearer ${token}`}:{};if(opts.json)headers["Content-Type"]="application/json";const res=await fetch(url.toString(),{method,headers,body:opts.json?JSON.stringify(opts.json):undefined});if(res.status===401){localStorage.removeItem("uis_token");localStorage.removeItem("uis_user");window.location.reload();return null;}if(!res.ok){const e=await res.json().catch(()=>({}));throw new Error(e.detail||`HTTP ${res.status}`);}if(res.status===204)return null;return res.json();}

const T={bg:"#f8fafc",white:"#fff",border:"#e2e8f0",text:"#0f172a",textSub:"#475569",textMuted:"#94a3b8",blue:"#2563eb",blueL:"#eff6ff",green:"#16a34a",red:"#dc2626",yellow:"#d97706"};
const THEMES={blue:{h:"linear-gradient(135deg,#1e3a5f,#1e40af)",a:"#3b82f6"},indigo:{h:"linear-gradient(135deg,#1e1b4b,#312e81)",a:"#6366f1"},emerald:{h:"linear-gradient(135deg,#022c22,#065f46)",a:"#10b981"},rose:{h:"linear-gradient(135deg,#4c0519,#881337)",a:"#f43f5e"},slate:{h:"linear-gradient(135deg,#0f172a,#1e293b)",a:"#64748b"}};

const MENU=[
  {id:"system",label:"시스템",icon:"⚙",groups:[
    {label:"기초정보관리",items:[{id:"schoolInfo",label:"학교기본정보관리"},{id:"sysYear",label:"시스템입시학년도관리"},{id:"user",label:"사용자관리"},{id:"program",label:"프로그램관리"}]},
  ]},
  {id:"jeonhyung",label:"전형관리",icon:"📋",groups:[
    {label:"전형설정",items:[{id:"jeonBase",label:"전형기본설정"},{id:"deptMgmt",label:"모집단위관리"},{id:"scoreCalc",label:"점수산출설정"}]},
  ]},
  {id:"apply",label:"원서접수",icon:"📝",groups:[
    {label:"원서관리",items:[{id:"applicant",label:"입학원서접수관리"},{id:"applyLoad",label:"원서파일 로드"},{id:"applyHist",label:"원서수정이력"},{id:"dupApply",label:"복수지원자 확인"}]},
  ]},
  {id:"score",label:"성적관리",icon:"📊",groups:[
    {label:"성적 로드",items:[{id:"suneungLoad",label:"수능 성적 로드"},{id:"hakbuLoad",label:"학생부 DB3 로드"},{id:"suneungCheck",label:"수능최저 충족 현황"},{id:"gradeCalc",label:"교과점수 산출 현황"}]},
  ]},
  {id:"sajung",label:"사정관리",icon:"⚡",groups:[
    {label:"사정",items:[{id:"sajungRun",label:"사정 실행"},{id:"sajung",label:"사정대장(확정용)"},{id:"passData",label:"합격자 사정자료"}]},
    {label:"합격자관리",items:[{id:"fillup",label:"충원합격관리"},{id:"nokchwi",label:"녹취증원파일생성"},{id:"passList",label:"합격불합격자명단출력"}]},
  ]},
  {id:"reg",label:"등록관리",icon:"🎓",groups:[
    {label:"등록",items:[{id:"regStatus",label:"등록현황관리"},{id:"feeStatus",label:"납부결과관리"},{id:"docStatus",label:"문서등록관리"},{id:"studentId",label:"학번부여"},{id:"refund",label:"환불관리"}]},
  ]},
  {id:"tuition",label:"등록금",icon:"💰",groups:[
    {label:"등록금",items:[{id:"tuitionSetup",label:"등록금책정관리"},{id:"schType",label:"장학금종류관리"},{id:"schStudent",label:"학생별장학금관리"},{id:"schStats",label:"장학금통계"}]},
  ]},
  {id:"stats",label:"통계",icon:"📈",groups:[
    {label:"통계",items:[{id:"competition",label:"경쟁률현황"},{id:"sajungStats",label:"사정결과통계"},{id:"passLayout",label:"합격자발표레이아웃"},{id:"regLayout",label:"등록레이아웃"}]},
  ]},
  {id:"transfer",label:"학적이관",icon:"🏫",groups:[
    {label:"이관",items:[{id:"hakjukExport",label:"학적이관"},{id:"hakjukCheck",label:"이관결과확인"}]},
  ]},
];

// ── 화면 라우터 ──────────────────────────────────────────────────
function Screen({id, ctx}){
  const{planId=1,year="2026",admType="수시2차모집",schoolCode="DEFAULT"}=ctx||{};

  // 성적관리
  if(id==="suneungLoad")  return<LazyScreen module="score_module"    name="ScreenSuneungLoad"  props={{planId}}/>;
  if(id==="hakbuLoad")    return<LazyScreen module="score_module"    name="ScreenHakbuLoad"    props={{planId}}/>;
  if(id==="suneungCheck") return<LazyScreen module="score_module"    name="ScreenSuneungCheck" props={{planId}}/>;
  if(id==="gradeCalc")    return<LazyScreen module="score_module"    name="ScreenGradeCalc"    props={{planId}}/>;

  // 전형/사정
  if(id==="jeonBase")   return<LazyScreen module="jeonhyung_module" name="ScreenJeonhyungBase" props={{planId}}/>;
  if(id==="deptMgmt")   return<LazyScreen module="jeonhyung_module" name="ScreenDeptMgmt"      props={{planId}}/>;
  if(id==="scoreCalc")  return<LazyScreen module="jeonhyung_module" name="ScreenScoreCalc"     props={{planId}}/>;
  if(id==="sajungRun")  return<LazyScreen module="jeonhyung_module" name="ScreenSajungRun"     props={{planId,year,admType}}/>;

  // 합격/통계
  if(id==="passData")    return<LazyScreen module="results_module" name="ScreenPassData"    props={{planId}}/>;
  if(id==="fillup")      return<LazyScreen module="results_module" name="ScreenFillUp"      props={{planId}}/>;
  if(id==="nokchwi")     return<LazyScreen module="results_module" name="ScreenNokchwi"     props={{planId}}/>;
  if(id==="passList")    return<LazyScreen module="results_module" name="ScreenPassList"    props={{planId}}/>;
  if(id==="competition") return<LazyScreen module="results_module" name="ScreenCompetition" props={{planId}}/>;
  if(id==="sajungStats") return<LazyScreen module="results_module" name="ScreenSajungStats" props={{planId}}/>;
  if(id==="regStatus")   return<LazyScreen module="results_module" name="ScreenRegStatus"   props={{planId}}/>;

  // 등록
  if(id==="studentId") return<LazyScreen module="reg_detail_module" name="ScreenStudentId" props={{planId}}/>;
  if(id==="feeStatus")  return<LazyScreen module="reg_detail_module" name="ScreenFeeStatus"  props={{planId}}/>;
  if(id==="docStatus")  return<LazyScreen module="reg_detail_module" name="ScreenDocStatus"  props={{planId}}/>;

  // 등록금/장학금
  if(id==="tuitionSetup") return<LazyScreen module="tuition_module" name="ScreenTuitionSetup"      props={{planId,schoolCode}}/>;
  if(id==="schType")      return<LazyScreen module="tuition_module" name="ScreenScholarshipType"   props={{planId}}/>;
  if(id==="schStudent")   return<LazyScreen module="tuition_module" name="ScreenScholarshipStudent" props={{planId}}/>;
  if(id==="schStats")     return<LazyScreen module="tuition_module" name="ScreenScholarshipStats"   props={{planId}}/>;

  // 학적이관
  if(id==="hakjukExport") return<LazyScreen module="transfer_module" name="ScreenHakjukExport" props={{planId,schoolCode}}/>;
  if(id==="hakjukCheck")  return<LazyScreen module="transfer_module" name="ScreenHakjukCheck"  props={{planId}}/>;

  // 시스템 (admin_system_v2 named exports)
  const adminMap={schoolInfo:"ScreenSchoolInfo",sysYear:"ScreenSysYear",user:"ScreenUser",applicant:"ScreenApplicants",sajung:"ScreenSajung"};
  if(adminMap[id]) return<LazyScreen module="admin_system_v2" name={adminMap[id]} props={{planId,year,admType}}/>;
  if(id==="program") return<LazyScreen module="admin_system_v2" name="default" props={{screenId:id,year,admType,planId}}/>;

  // 원서
  const applyMap={applyLoad:"ScreenApplyLoad",applyHist:"ScreenApplyHistory",dupApply:"ScreenDupApply"};
  if(applyMap[id]) return<LazyScreen module="apply_data_module" name={applyMap[id]} props={{planId}}/>;

  // 레이아웃 / 환불
  const layoutMap={passLayout:"ScreenPassLayout",regLayout:"ScreenRegLayout",refundLayout:"ScreenRefundLayout",refund:"ScreenRefundLayout"};
  if(layoutMap[id]) return<LazyScreen module="layout_module" name={layoutMap[id]} props={{planId}}/>;

  return<DevPlaceholder id={id}/>;
}

function LazyScreen({module, name, props}){
  const modObj = MOD[module];
  if(!modObj) return <DevPlaceholder id={`${module}/${name}`}/>;
  const Comp = name ? modObj[name] : modObj.default;
  if(!Comp) return <DevPlaceholder id={`${module}/${name}`}/>;
  return(
    <Suspense fallback={<div style={{padding:32,color:T.textMuted,textAlign:"center"}}>로딩 중...</div>}>
      <Comp {...(props||{})}/>
    </Suspense>
  );
}

function DevPlaceholder({id}){
  return(
    <div style={{textAlign:"center",padding:"48px",color:T.textMuted}}>
      <div style={{fontSize:32,marginBottom:8}}>🔧</div>
      <div style={{fontSize:13,fontWeight:600,color:T.text}}>개발 예정</div>
      <code style={{fontSize:11,marginTop:4,display:"block"}}>{id}</code>
    </div>
  );
}

// ── 로그인 화면 ─────────────────────────────────────────────────
function Login({onLogin}){
  const[f,setF]=useState({username:"",password:"",schoolCode:""});
  const[ld,setLd]=useState(false);const[err,setErr]=useState("");
  const go=async(e)=>{e?.preventDefault();if(!f.username||!f.password||!f.schoolCode){setErr("모든 항목 입력");return;}setLd(true);setErr("");
    try{const res=await fetch(`${BASE}/auth/login`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:f.username,password:f.password,school_code:f.schoolCode})});const d=await res.json();if(!res.ok)throw new Error(d.detail||"로그인 실패");onLogin({name:d.user?.full_name||f.username,role:d.user?.role,schoolCode:f.schoolCode,planId:1},d.access_token);}
    catch(e){
      // 백엔드 미연결 시 데모 mock 로그인 fallback
      if(f.username==="admin"&&f.password==="admin1234!"){
        onLogin({name:"관리자(데모)",role:"SUPER_ADMIN",schoolCode:f.schoolCode||"UIS",planId:1},"mock_demo_token");
      } else {
        setErr(e.message||"로그인 실패");
      }
    }
    finally{setLd(false);}};
  return(
    <div style={{minHeight:"100vh",background:"linear-gradient(135deg,#1e3a5f,#1e40af)",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Noto Sans KR',-apple-system,sans-serif"}}>
      <div style={{width:420,padding:"0 20px"}}>
        <div style={{textAlign:"center",marginBottom:28}}>
          <div style={{display:"inline-flex",alignItems:"center",gap:10,background:"rgba(255,255,255,0.12)",borderRadius:40,padding:"10px 20px",border:"1px solid rgba(255,255,255,0.2)",marginBottom:14}}>
            <div style={{width:30,height:30,background:"rgba(255,255,255,0.2)",borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:800,color:"#fff"}}>UIS</div>
            <span style={{fontSize:13,fontWeight:700,color:"#fff"}}>유이즈소프트</span>
          </div>
          <div style={{fontSize:22,fontWeight:900,color:"#fff"}}>입시관리시스템</div>
        </div>
        <div style={{background:"rgba(255,255,255,0.97)",borderRadius:20,boxShadow:"0 20px 60px rgba(0,0,0,0.3)",overflow:"hidden"}}>
          <div style={{padding:"28px 32px 22px"}}>
            <div style={{fontSize:15,fontWeight:800,color:T.text,marginBottom:18}}>로그인</div>
            {err&&<div style={{padding:"9px 12px",background:"#fef2f2",border:"1px solid #fecaca",borderRadius:7,fontSize:12,color:"#dc2626",marginBottom:12,fontWeight:600}}>⚠ {err}</div>}
            {[{l:"학교코드",k:"schoolCode",ph:"예) CKU",up:true},{l:"아이디",k:"username",ph:"아이디"},{l:"비밀번호",k:"password",ph:"비밀번호",tp:"password"}].map((fi,i)=>(
              <div key={i} style={{marginBottom:11}}>
                <label style={{display:"block",fontSize:10,fontWeight:700,color:T.textSub,marginBottom:4,textTransform:"uppercase"}}>{fi.l}</label>
                <input type={fi.tp||"text"} value={f[fi.k]} onChange={e=>setF({...f,[fi.k]:fi.up?e.target.value.toUpperCase():e.target.value})} placeholder={fi.ph} onKeyDown={e=>e.key==="Enter"&&go()} style={{width:"100%",height:40,padding:"0 13px",fontSize:13,borderRadius:8,border:"1.5px solid #e2e8f0",outline:"none",fontFamily:"inherit"}} onFocus={e=>e.target.style.borderColor="#2563eb"} onBlur={e=>e.target.style.borderColor="#e2e8f0"}/>
              </div>
            ))}
            <button onClick={go} disabled={ld} style={{width:"100%",height:44,background:ld?"#93c5fd":"#2563eb",color:"#fff",border:"none",borderRadius:10,fontSize:14,fontWeight:700,cursor:ld?"not-allowed":"pointer",marginTop:6,fontFamily:"inherit"}}>{ld?"로그인 중...":"로그인"}</button>
          </div>
          <div style={{padding:"8px 32px 14px",borderTop:"1px solid #f8fafc",fontSize:11,color:T.textMuted,display:"flex",justifyContent:"space-between"}}><span>비밀번호 분실 시 관리자 문의</span><span>v1.0.0</span></div>
        </div>
        <div style={{textAlign:"center",marginTop:12,fontSize:11,color:"rgba(255,255,255,0.3)"}}>© 2026 유이즈소프트 · 개인정보보호법 준수</div>
      </div>
    </div>
  );
}

// ── 메인 앱 ────────────────────────────────────────────────────
export default function UISApp(){
  const[user,setUser]=useState(()=>{try{return JSON.parse(localStorage.getItem("uis_user")||"null");}catch{return null;}});
  const[top,setTop]=useState("system");
  const[open,setOpen]=useState({"기초정보관리":true});
  const[tabs,setTabs]=useState([{id:"sysYear",label:"시스템입시학년도관리"}]);
  const[activeTab,setActiveTab]=useState("sysYear");
  const[collapsed,setCollapsed]=useState(false);
  const[plans,setPlans]=useState([]);
  const[planId,setPlanId]=useState(1);
  const themeColor=user?.themeColor||"blue";
  const theme=THEMES[themeColor];

  const login=(u,t)=>{localStorage.setItem("uis_token",t);localStorage.setItem("uis_user",JSON.stringify(u));setUser(u);};
  const logout=()=>{localStorage.removeItem("uis_token");localStorage.removeItem("uis_user");setUser(null);};

  useEffect(()=>{
    if(!user) return;
    api("GET","/admission/plans",{params:{school_code:user.schoolCode}}).then(r=>{if(r?.length){setPlans(r);if(r[0])setPlanId(r[0].id);}}).catch(()=>{});
  },[user?.schoolCode]);

  const openTab=useCallback((id,label)=>{setTabs(p=>p.find(t=>t.id===id)?p:[...p,{id,label}]);setActiveTab(id);},[]);
  const closeTab=(id,e)=>{e.stopPropagation();const idx=tabs.findIndex(t=>t.id===id);const next=tabs.filter(t=>t.id!==id);setTabs(next);if(activeTab===id&&next.length)setActiveTab(next[Math.max(0,idx-1)].id);};
  const curMenu=MENU.find(m=>m.id===top);
  const ctx={planId,year:"2026",admType:"수시2차모집",schoolCode:user?.schoolCode||"DEFAULT"};

  if(!user) return<Login onLogin={login}/>;

  return(
    <div style={{height:"100vh",display:"flex",flexDirection:"column",fontFamily:"'Noto Sans KR',-apple-system,sans-serif",background:T.bg}}>
      <style>{`@keyframes fadeSlide{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}} @keyframes spin{to{transform:rotate(360deg)}} ::-webkit-scrollbar{width:5px;height:5px} ::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:3px} input,select{font-family:'Noto Sans KR',-apple-system,sans-serif}`}</style>

      {/* 탑바 */}
      <header style={{height:44,background:theme.h,display:"flex",alignItems:"center",padding:"0 16px",gap:12,flexShrink:0,zIndex:50}}>
        <div style={{display:"flex",alignItems:"center",gap:8,color:"#fff",minWidth:160}}>
          <div style={{width:28,height:28,background:"rgba(255,255,255,0.2)",borderRadius:6,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:800}}>UIS</div>
          <div>
            <div style={{fontSize:12,fontWeight:700,opacity:0.95}}>{user.schoolCode}</div>
            <div style={{fontSize:9,opacity:0.6}}>입시관리시스템</div>
          </div>
        </div>
        {/* 플랜 선택 */}
        {plans.length>0&&(
          <select value={planId} onChange={e=>setPlanId(Number(e.target.value))}
            style={{height:28,padding:"0 8px",fontSize:11,borderRadius:6,border:"1px solid rgba(255,255,255,0.3)",background:"rgba(255,255,255,0.15)",color:"#fff",outline:"none",cursor:"pointer",maxWidth:200}}>
            {plans.map(p=><option key={p.id} value={p.id} style={{color:"#0f172a"}}>{p.name}</option>)}
          </select>
        )}
        <div style={{flex:1,display:"flex",justifyContent:"center",gap:2,overflowX:"auto"}}>
          {MENU.map(m=>(
            <button key={m.id} onClick={()=>setTop(m.id)} style={{padding:"5px 12px",background:top===m.id?"rgba(255,255,255,0.22)":"transparent",color:"rgba(255,255,255,0.85)",border:"none",borderRadius:6,fontSize:12,fontWeight:top===m.id?700:400,cursor:"pointer",whiteSpace:"nowrap",flexShrink:0}}>
              {m.icon} {m.label}
            </button>
          ))}
        </div>
        <div style={{display:"flex",alignItems:"center",gap:8,color:"rgba(255,255,255,0.75)",fontSize:11,minWidth:120,justifyContent:"flex-end"}}>
          <span>{user.name}</span>
          <button onClick={logout} style={{padding:"3px 10px",background:"rgba(255,255,255,0.15)",border:"none",borderRadius:5,color:"rgba(255,255,255,0.8)",fontSize:11,cursor:"pointer"}}>로그아웃</button>
        </div>
      </header>

      <div style={{flex:1,display:"flex",overflow:"hidden"}}>
        {/* 사이드바 */}
        <aside style={{width:collapsed?40:216,background:"#0f172a",flexShrink:0,overflowY:"auto",overflowX:"hidden",transition:"width 0.2s",display:"flex",flexDirection:"column"}}>
          <button onClick={()=>setCollapsed(!collapsed)} style={{padding:"8px",background:"none",border:"none",cursor:"pointer",color:"#475569",textAlign:"right",flexShrink:0,fontSize:11}}>
            {collapsed?"›":"‹"}
          </button>
          {!collapsed&&curMenu?.groups.map(g=>(
            <div key={g.label}>
              <button onClick={()=>setOpen(p=>({...p,[g.label]:!p[g.label]}))} style={{width:"100%",padding:"5px 12px",background:"none",border:"none",cursor:"pointer",color:"#64748b",fontSize:10,fontWeight:700,textAlign:"left",textTransform:"uppercase",letterSpacing:"0.07em",display:"flex",justifyContent:"space-between"}}>
                {g.label}<span>{open[g.label]?"▾":"▸"}</span>
              </button>
              {open[g.label]&&g.items.map(item=>(
                <button key={item.id} onClick={()=>openTab(item.id,item.label)}
                  style={{width:"100%",padding:"6px 14px 6px 18px",background:activeTab===item.id?"#1d4ed8":tabs.find(t=>t.id===item.id)?"rgba(255,255,255,0.05)":"transparent",border:"none",borderLeft:`3px solid ${activeTab===item.id?"#60a5fa":"transparent"}`,cursor:"pointer",color:activeTab===item.id?"#fff":tabs.find(t=>t.id===item.id)?"#93c5fd":"#94a3b8",fontSize:12,textAlign:"left",lineHeight:1.4,transition:"all 0.1s"}}>
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </aside>

        {/* 메인 콘텐츠 */}
        <main style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
          {/* 탭바 */}
          <div style={{display:"flex",background:"#e2e8f0",borderBottom:`1px solid ${T.border}`,overflowX:"auto",flexShrink:0,minHeight:34}}>
            {tabs.map(tab=>{
              const active=activeTab===tab.id;
              return(
                <div key={tab.id} onClick={()=>setActiveTab(tab.id)} style={{display:"flex",alignItems:"center",gap:5,padding:"5px 14px",fontSize:11,cursor:"pointer",background:active?T.white:"transparent",border:active?`1px solid ${T.border}`:"1px solid transparent",borderBottom:active?"1px solid "+T.white:"none",borderRadius:"4px 4px 0 0",marginBottom:active?-1:0,color:active?T.text:T.textMuted,fontWeight:active?600:400,whiteSpace:"nowrap",userSelect:"none",flexShrink:0}}>
                  {tab.label}
                  {tabs.length>1&&<span onClick={e=>closeTab(tab.id,e)} style={{fontSize:11,width:14,height:14,display:"flex",alignItems:"center",justifyContent:"center",borderRadius:3,color:T.textMuted,cursor:"pointer",lineHeight:1}} onMouseEnter={e=>{e.currentTarget.style.background="#fecaca";e.currentTarget.style.color=T.red;}} onMouseLeave={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.color=T.textMuted;}}>×</span>}
                </div>
              );
            })}
          </div>

          {/* 화면 */}
          <div style={{flex:1,overflow:"auto",padding:"20px 24px"}}>
            {tabs.map(tab=>(
              <div key={tab.id} style={{display:activeTab===tab.id?"block":"none"}}>
                <Screen id={tab.id} ctx={ctx}/>
              </div>
            ))}
            {tabs.length===0&&(
              <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"60vh",color:T.textMuted}}>
                <div style={{fontSize:48,marginBottom:12}}>👈</div>
                <div style={{fontSize:14,fontWeight:600}}>좌측 메뉴에서 화면을 선택하세요</div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
