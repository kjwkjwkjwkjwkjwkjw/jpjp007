import { useState, useEffect, useRef, useMemo, useCallback } from "react";
function useLoad(fn,deps=[]){const[data,setData]=useState(null);const[loading,setLoading]=useState(false);const[error,setError]=useState(null);const run=useCallback(async()=>{setLoading(true);setError(null);try{setData(await fn());}catch(e){setError(e.message);}finally{setLoading(false);}},deps);useEffect(()=>{run();},[run]);return{data,loading,error,refetch:run,setData};}

/* ═══════════════════════════════════════════════════════════
   UIS 대학입학 관리 시스템 — 통합 대시보드
   가톨릭관동대학교 2026학년도 수시
   ═══════════════════════════════════════════════════════════ */

// ── 색상 토큰
const T = {
  navy:    "#0B2E52",  navyD: "#071E36",  navyL: "#133D6B",
  blue:    "#1557A8",  blueL: "#EBF3FF",  blueLB: "#BFDBFE",
  sky:     "#0EA5E9",  skyL:  "#E0F2FE",
  green:   "#047857",  greenL:"#D1FAE5",  greenM: "#059669",
  yellow:  "#B45309",  yelL:  "#FEF3C7",
  red:     "#B91C1C",  redL:  "#FEE2E2",
  orange:  "#C2410C",  orgL:  "#FFEDD5",
  purple:  "#6D28D9",  purL:  "#EDE9FE",
  slate:   "#475569",  slateL:"#F8FAFC",
  border:  "#C5D5EA",  bg:    "#F2F6FB",
  white:   "#FFFFFF",  text:  "#1A2B3C",  muted: "#64849A",
};

// ── 샘플 데이터
const DEPTS = ["간호학과","의학과(의예과)","경찰학부","AI·소프트웨어융합","자율전공학부","임상병리학과","국어교육과","체육교육과"];
const JEONHYUNG = ["학생부교과 일반전형","학생부교과 지역인재전형","학생부종합 일반전형","실기전형","기회균형전형"];

function makeApplicants() {
  const statuses = ["FINAL","FEE_PAID","DOC_DONE","PASS","RESERVE","CANCEL_REQ","REFUNDED","FAIL"];
  const weights  = [18, 12, 8, 15, 10, 6, 4, 27];
  return Array.from({length:132}, (_,i) => {
    let s="FAIL", r=Math.random()*100, acc=0;
    for(let j=0;j<weights.length;j++){acc+=weights[j];if(r<acc){s=statuses[j];break;}}
    const dept = DEPTS[Math.floor(Math.random()*DEPTS.length)];
    const score = +(700 + Math.random()*300).toFixed(1);
    return {
      id:i+1, examNo:`2026${String(i+1).padStart(5,"0")}`,
      name:`지원자${i+1}`, dept, score,
      rank: s==="FAIL"||s==="RESERVE"||s==="CANCEL_REQ"||s==="REFUNDED" ? null : Math.floor(Math.random()*30)+1,
      status: s, jeonhyung: JEONHYUNG[Math.floor(Math.random()*JEONHYUNG.length)],
      docAt: ["DOC_DONE","FEE_PAID","FINAL","CANCEL_REQ","REFUNDED"].includes(s) ? "12.15" : null,
      feeAt: ["FEE_PAID","FINAL"].includes(s) ? "02.03" : null,
    };
  });
}

const APPLICANTS = makeApplicants();

const TIMELINE_EVENTS = [
  {date:"9.08",  label:"원서접수 시작",  done:true,  type:"start"},
  {date:"9.12",  label:"원서접수 마감",  done:true,  type:"end"},
  {date:"10.15", label:"실기고사",        done:true,  type:"exam"},
  {date:"11.03", label:"최초합격 발표",  done:true,  type:"pass"},
  {date:"12.15", label:"문서등록 시작",  done:true,  type:"reg"},
  {date:"12.17", label:"문서등록 마감",  done:false, type:"reg"},
  {date:"12.24", label:"충원등록 마감",  done:false, type:"fill"},
  {date:"2.03",  label:"등록금 납부",    done:false, type:"fee"},
];

const DEPT_STATS = DEPTS.map(d => {
  const all = APPLICANTS.filter(a => a.dept===d);
  const final = all.filter(a=>["FINAL","FEE_PAID"].includes(a.status)).length;
  const quota = {간호학과:40,  "의학과(의예과)":9, 경찰학부:90, "AI·소프트웨어융합":23,
    자율전공학부:125, 임상병리학과:15, 국어교육과:20, 체육교육과:20}[d]||20;
  const scores = all.filter(a=>a.score).map(a=>a.score).sort((a,b)=>b-a);
  return {dept:d, total:all.length, final, quota,
    competition: all.length>0 ? (all.length/quota).toFixed(1) : "0",
    cutoff: scores[quota-1] ? scores[quota-1].toFixed(1) : "-",
    avg: scores.length ? (scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(1) : "-"};
});

// ── 아이콘 SVG
const Icon = {
  dashboard: ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>,
  settings:  ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 0-14.14 0M4.93 19.07a10 10 0 0 0 14.14 0"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/></svg>,
  scoring:   ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22,12 18,12 15,21 9,3 6,12 2,12"/></svg>,
  results:   ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  analytics: ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
  bell:      ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  upload:    ()=><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16,16 12,12 8,16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/></svg>,
  check:     ()=><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20,6 9,17 4,12"/></svg>,
  ai:        ()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z"/><path d="M12 8v8M8 12h8"/></svg>,
  logout:    ()=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16,17 21,12 16,7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
};

// ── 공통 스타일 유틸
const pill = (color, bg, text) => ({
  display:"inline-flex", alignItems:"center", gap:4,
  padding:"2px 9px", borderRadius:20,
  fontSize:11, fontWeight:700, color, background:bg,
  whiteSpace:"nowrap",
});

const STATUS_META = {
  FINAL:     {label:"최종등록",    color:T.green,  bg:T.greenL, dot:"#16a34a"},
  FEE_PAID:  {label:"등록금납부",  color:T.purple, bg:T.purL,   dot:"#7c3aed"},
  DOC_DONE:  {label:"문서등록",    color:T.blue,   bg:T.blueL,  dot:"#1d4ed8"},
  PASS:      {label:"합격대기",    color:T.sky,    bg:T.skyL,   dot:"#0284c7"},
  RESERVE:   {label:"예비",        color:T.yellow, bg:T.yelL,   dot:"#d97706"},
  CANCEL_REQ:{label:"포기신청",    color:T.orange, bg:T.orgL,   dot:"#ea580c"},
  REFUNDED:  {label:"환불완료",    color:T.slate,  bg:T.slateL, dot:"#94a3b8"},
  FAIL:      {label:"불합격",      color:T.red,    bg:T.redL,   dot:"#dc2626"},
};

// ── 숫자 카운터 훅
function useCounter(target, duration=1200) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let start=null;
    const step = ts => {
      if(!start) start=ts;
      const p = Math.min((ts-start)/duration, 1);
      setVal(Math.floor(p * target));
      if(p<1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target]);
  return val;
}

// ── 스파크라인 SVG
function Sparkline({data, color, height=36, width=120}) {
  if(!data?.length) return null;
  const mn=Math.min(...data), mx=Math.max(...data), range=mx-mn||1;
  const pts = data.map((v,i)=>{
    const x=(i/(data.length-1))*width;
    const y=height-((v-mn)/range)*(height-4)-2;
    return `${x},${y}`;
  }).join(" ");
  const area = `0,${height} ${pts} ${width},${height}`;
  return (
    <svg width={width} height={height} style={{display:"block"}}>
      <defs>
        <linearGradient id={`sg${color.replace("#","")}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3"/>
          <stop offset="100%" stopColor={color} stopOpacity="0.02"/>
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#sg${color.replace("#","")})`}/>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

// ── 도넛 차트
function Donut({segments, size=80, stroke=10}) {
  const r = (size-stroke)/2, cx=size/2, cy=size/2;
  const circ = 2*Math.PI*r;
  let offset=0;
  const total=segments.reduce((a,s)=>a+s.value,0)||1;
  return (
    <svg width={size} height={size}>
      {segments.map((seg,i)=>{
        const dash=(seg.value/total)*circ;
        const gap=circ-dash;
        const el=(
          <circle key={i} cx={cx} cy={cy} r={r}
            fill="none" stroke={seg.color} strokeWidth={stroke}
            strokeDasharray={`${dash} ${gap}`}
            strokeDashoffset={-offset}
            transform={`rotate(-90 ${cx} ${cy})`}
            style={{transition:"stroke-dasharray 0.8s ease"}}
          />
        );
        offset+=dash;
        return el;
      })}
      <circle cx={cx} cy={cy} r={r-stroke/2} fill="white" opacity="0.05"/>
    </svg>
  );
}

// ── 미니 바차트
function MiniBar({value, max, color, height=6}) {
  const pct = Math.min((value/max)*100, 100);
  return (
    <div style={{height, background:"rgba(0,0,0,0.08)", borderRadius:3, overflow:"hidden", flex:1}}>
      <div style={{height:"100%", width:`${pct}%`, background:color, borderRadius:3, transition:"width 1s ease"}}/>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   PAGES
   ═══════════════════════════════════════════════════════════ */

// ─── 홈 대시보드
function PageHome() {
  const totalApps  = useCounter(APPLICANTS.length);
  const totalFinal = useCounter(APPLICANTS.filter(a=>["FINAL","FEE_PAID"].includes(a.status)).length);
  const totalPass  = useCounter(APPLICANTS.filter(a=>a.status==="PASS").length);
  const totalFail  = useCounter(APPLICANTS.filter(a=>a.status==="FAIL").length);

  const sparkData = [820,841,863,879,892,901,918,932,947,958,971,985,APPLICANTS.length];
  const registrationSparkData = [0,0,4,12,23,38,45,50,56,APPLICANTS.filter(a=>["FINAL","FEE_PAID"].includes(a.status)).length];

  const statusCounts = Object.entries(STATUS_META).map(([key,meta])=>({
    label:meta.label, value:APPLICANTS.filter(a=>a.status===key).length,
    color:meta.dot,
  }));

  const recentActivity = [
    {time:"02·03 10:12", name:"이준혁", dept:"간호학과",   action:"등록금 납부 확인",  color:T.purple},
    {time:"02·03 09:45", name:"김서연", dept:"간호학과",   action:"최종등록 확정",     color:T.green},
    {time:"02·03 09:30", name:"오태양", dept:"경찰학부",   action:"등록금 납부 확인",  color:T.purple},
    {time:"12·20 10:00", name:"강동원", dept:"간호학과",   action:"충원합격 발표",     color:T.sky},
    {time:"12·17 15:30", name:"한소희", dept:"간호학과",   action:"환불 처리 완료",    color:T.orange},
    {time:"12·16 14:20", name:"송예린", dept:"AI·소프트웨어융합","action":"문서등록 완료", color:T.blue},
    {time:"12·15 11:05", name:"박지민", dept:"간호학과",   action:"등록포기 신청",     color:T.red},
  ];

  const kpiCards = [
    {label:"총 지원자",  val:totalApps,  sub:"132개 원서 접수",       color:T.blue,   spark:sparkData,        icon:"📋"},
    {label:"최종등록",   val:totalFinal, sub:`등록률 ${Math.round(totalFinal/APPLICANTS.length*100)}%`, color:T.green,  spark:registrationSparkData, icon:"🎓"},
    {label:"합격 대기",  val:totalPass,  sub:"문서등록 진행 중",      color:T.sky,    spark:null,             icon:"⏳"},
    {label:"불합격",     val:totalFail,  sub:"사정 제외 포함",        color:T.red,    spark:null,             icon:"✕"},
  ];

  return (
    <div style={{display:"flex", flexDirection:"column", gap:20}}>

      {/* KPI 카드 4개 */}
      <div style={{display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12}}>
        {kpiCards.map((k,i)=>(
          <div key={i} style={{
            background:T.white, borderRadius:14, padding:"18px 20px",
            border:`1.5px solid ${T.border}`,
            boxShadow:"0 2px 12px rgba(11,46,82,0.06)",
            display:"flex", flexDirection:"column", gap:10,
            transition:"transform 0.15s, box-shadow 0.15s",
          }}
            onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-2px)"; e.currentTarget.style.boxShadow="0 8px 24px rgba(11,46,82,0.12)";}}
            onMouseLeave={e=>{e.currentTarget.style.transform=""; e.currentTarget.style.boxShadow="0 2px 12px rgba(11,46,82,0.06)";}}
          >
            <div style={{display:"flex", justifyContent:"space-between", alignItems:"flex-start"}}>
              <div>
                <div style={{fontSize:11, fontWeight:700, color:T.muted, letterSpacing:"0.06em", marginBottom:6}}>{k.label}</div>
                <div style={{fontSize:34, fontWeight:900, color:k.color, fontVariantNumeric:"tabular-nums"}}>{k.val}</div>
                <div style={{fontSize:11, color:T.muted, marginTop:3}}>{k.sub}</div>
              </div>
              <div style={{fontSize:22, opacity:0.7}}>{k.icon}</div>
            </div>
            {k.spark && <Sparkline data={k.spark} color={k.color} width={140}/>}
          </div>
        ))}
      </div>

      {/* 중간 행: 상태 분포 + 타임라인 + 최근 활동 */}
      <div style={{display:"grid", gridTemplateColumns:"1fr 1.4fr 1fr", gap:12}}>

        {/* 상태 도넛 */}
        <div style={{background:T.white, borderRadius:14, padding:"18px 20px", border:`1.5px solid ${T.border}`}}>
          <div style={{fontSize:13, fontWeight:700, color:T.navy, marginBottom:14}}>현황 분포</div>
          <div style={{display:"flex", alignItems:"center", gap:16}}>
            <Donut segments={statusCounts.filter(s=>s.value>0)} size={90} stroke={12}/>
            <div style={{display:"flex", flexDirection:"column", gap:5, flex:1}}>
              {statusCounts.filter(s=>s.value>0).map((s,i)=>(
                <div key={i} style={{display:"flex", alignItems:"center", gap:6}}>
                  <div style={{width:7, height:7, borderRadius:"50%", background:s.color, flexShrink:0}}/>
                  <div style={{fontSize:11, color:T.muted, flex:1}}>{s.label}</div>
                  <div style={{fontSize:12, fontWeight:700, color:T.text}}>{s.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 전형 타임라인 */}
        <div style={{background:T.white, borderRadius:14, padding:"18px 20px", border:`1.5px solid ${T.border}`}}>
          <div style={{fontSize:13, fontWeight:700, color:T.navy, marginBottom:14}}>전형 일정</div>
          <div style={{position:"relative", paddingLeft:16}}>
            <div style={{position:"absolute", left:6, top:0, bottom:0, width:2, background:`linear-gradient(to bottom, ${T.green}, ${T.border})`}}/>
            {TIMELINE_EVENTS.map((ev,i)=>(
              <div key={i} style={{display:"flex", alignItems:"center", gap:10, marginBottom:10, position:"relative"}}>
                <div style={{
                  position:"absolute", left:-13, width:14, height:14, borderRadius:"50%",
                  background: ev.done ? T.green : T.border,
                  border:`2px solid ${ev.done ? T.greenM : T.border}`,
                  display:"flex", alignItems:"center", justifyContent:"center",
                  boxShadow: ev.done ? `0 0 0 3px ${T.greenL}` : "none",
                }}>
                  {ev.done && <div style={{width:5, height:5, borderRadius:"50%", background:"white"}}/>}
                </div>
                <div style={{fontSize:10, color:T.muted, fontWeight:700, minWidth:32}}>{ev.date}</div>
                <div style={{fontSize:12, fontWeight: ev.done ? 600 : 400, color: ev.done ? T.text : T.muted}}>{ev.label}</div>
                {ev.done && <div style={{marginLeft:"auto", fontSize:10, color:T.green}}>완료</div>}
              </div>
            ))}
          </div>
        </div>

        {/* 최근 활동 */}
        <div style={{background:T.white, borderRadius:14, padding:"18px 20px", border:`1.5px solid ${T.border}`}}>
          <div style={{fontSize:13, fontWeight:700, color:T.navy, marginBottom:14}}>⚡ 최근 처리 이력</div>
          <div style={{display:"flex", flexDirection:"column", gap:0}}>
            {recentActivity.map((ev,i)=>(
              <div key={i} style={{display:"flex", gap:8, padding:"7px 0", borderBottom:i<recentActivity.length-1?`1px solid ${T.bg}`:"none"}}>
                <div style={{width:6, height:6, borderRadius:"50%", background:ev.color, marginTop:5, flexShrink:0}}/>
                <div style={{flex:1}}>
                  <div style={{fontSize:11, fontWeight:700, color:T.text}}>{ev.name} <span style={{fontWeight:400, color:T.muted}}>({ev.dept})</span></div>
                  <div style={{fontSize:10, color:ev.color, fontWeight:600}}>{ev.action}</div>
                </div>
                <div style={{fontSize:9, color:T.muted, flexShrink:0, marginTop:2}}>{ev.time}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 하단: 모집단위별 현황 테이블 */}
      <div style={{background:T.white, borderRadius:14, border:`1.5px solid ${T.border}`, overflow:"hidden"}}>
        <div style={{padding:"16px 20px 12px", borderBottom:`1px solid ${T.bg}`, display:"flex", justifyContent:"space-between", alignItems:"center"}}>
          <div style={{fontSize:13, fontWeight:700, color:T.navy}}>모집단위별 등록 현황</div>
          <div style={{fontSize:11, color:T.muted}}>2026학년도 수시 · 학생부교과 일반전형 기준</div>
        </div>
        <div style={{overflowX:"auto"}}>
          <table style={{width:"100%", borderCollapse:"collapse", fontSize:12}}>
            <thead>
              <tr style={{background:T.bg}}>
                {["모집단위","정원","지원","경쟁률","등록완료","등록률","합격선","평균점수","진행"].map(h=>(
                  <th key={h} style={{padding:"9px 14px", textAlign:"left", fontSize:10, fontWeight:700, color:T.muted, whiteSpace:"nowrap"}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DEPT_STATS.map((d,i)=>{
                const regRate = Math.round(d.final/d.quota*100);
                return (
                  <tr key={i} style={{borderBottom:`1px solid ${T.bg}`}}>
                    <td style={{padding:"10px 14px", fontWeight:600, color:T.text}}>{d.dept}</td>
                    <td style={{padding:"10px 14px", color:T.blue, fontWeight:700}}>{d.quota}</td>
                    <td style={{padding:"10px 14px"}}>{d.total}</td>
                    <td style={{padding:"10px 14px"}}>
                      <span style={{...pill(Number(d.competition)>=5?T.red:T.yellow, Number(d.competition)>=5?T.redL:T.yelL)}}>
                        {d.competition}:1
                      </span>
                    </td>
                    <td style={{padding:"10px 14px", fontWeight:700, color:T.green}}>{d.final}</td>
                    <td style={{padding:"10px 14px", minWidth:100}}>
                      <div style={{display:"flex", alignItems:"center", gap:8}}>
                        <MiniBar value={d.final} max={d.quota} color={regRate>=80?T.green:regRate>=50?T.sky:T.yellow}/>
                        <span style={{fontSize:11, fontWeight:700, color:regRate>=80?T.green:T.yellow, minWidth:30}}>{regRate}%</span>
                      </div>
                    </td>
                    <td style={{padding:"10px 14px", fontWeight:600, color:T.navy}}>{d.cutoff}</td>
                    <td style={{padding:"10px 14px", color:T.muted}}>{d.avg}</td>
                    <td style={{padding:"10px 14px"}}>
                      {regRate>=100
                        ? <span style={pill(T.green, T.greenL)}>✓ 완료</span>
                        : <span style={pill(T.blue, T.blueL)}>진행 중</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── 모집요강 세팅 (축약)
function PageSettings() {
  const [selJ, setSelJ] = useState(null);
  const jList = [
    {id:1, name:"학생부교과 일반전형",    cat:"학생부교과", total:1000, inner:795, active:true,  elements:[{n:"교과",r:100,s:1000}]},
    {id:2, name:"학생부교과 지역인재전형",cat:"학생부교과", total:1000, inner:283, active:true,  elements:[{n:"교과",r:100,s:1000}]},
    {id:3, name:"학생부종합 일반전형",    cat:"학생부종합", total:1000, inner:58,  active:true,  elements:[{n:"서류",r:100,s:1000}]},
    {id:4, name:"운동선수출신전형",        cat:"학생부교과", total:1000, inner:10,  active:true,  elements:[{n:"교과",r:98.54,s:900},{n:"출결",r:1.46,s:100}]},
    {id:5, name:"실기전형",               cat:"실기/실적",  total:1000, inner:101, active:true,  elements:[{n:"실기",r:52.38,s:300},{n:"교과",r:47.62,s:700}]},
    {id:6, name:"체육특기자전형",         cat:"실기/실적",  total:1000, inner:41,  active:true,  elements:[{n:"실적",r:93.24,s:800},{n:"교과",r:6.29,s:180},{n:"출결",r:0.47,s:20}]},
    {id:7, name:"농어촌학생전형(정원외)",  cat:"학생부교과", total:1000, inner:52,  active:false, elements:[{n:"교과",r:100,s:1000}]},
  ];
  const catColor = {학생부교과:T.blue, 학생부종합:T.purple, "실기/실적":T.green};
  return (
    <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:16}}>
      {/* 전형 목록 */}
      <div>
        <div style={{fontSize:14, fontWeight:700, color:T.navy, marginBottom:12}}>전형 목록 <span style={{fontSize:11, color:T.muted, fontWeight:400}}>클릭하면 상세 편집</span></div>
        <div style={{display:"flex", flexDirection:"column", gap:8}}>
          {jList.map(j=>(
            <div key={j.id} onClick={()=>setSelJ(selJ?.id===j.id?null:j)}
              style={{
                background:T.white, borderRadius:11, padding:"14px 16px",
                border:`1.5px solid ${selJ?.id===j.id?T.blue:T.border}`,
                cursor:"pointer", transition:"all 0.15s",
                opacity: j.active ? 1 : 0.55,
              }}>
              <div style={{display:"flex", justifyContent:"space-between", alignItems:"flex-start"}}>
                <div>
                  <div style={{display:"flex", gap:6, marginBottom:5}}>
                    <span style={pill(catColor[j.cat]||T.blue, T.blueL)}>{j.cat}</span>
                    {!j.active && <span style={pill(T.red, T.redL)}>비활성</span>}
                  </div>
                  <div style={{fontSize:13, fontWeight:700, color:T.text, marginBottom:6}}>{j.name}</div>
                  <div style={{display:"flex", gap:6, flexWrap:"wrap"}}>
                    {j.elements.map((el,i)=>(
                      <span key={i} style={{fontSize:10, background:T.bg, borderRadius:4, padding:"2px 8px", color:T.muted}}>
                        {el.n} {el.r}% ({el.s}점)
                      </span>
                    ))}
                  </div>
                </div>
                <div style={{textAlign:"right"}}>
                  <div style={{fontSize:22, fontWeight:900, color:T.navy}}>{j.total}</div>
                  <div style={{fontSize:9, color:T.muted}}>만점</div>
                  <div style={{fontSize:11, color:T.green, marginTop:4}}>정원 {j.inner}명</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 오른쪽: 상세 편집 or 점수 테이블 */}
      <div>
        {selJ ? (
          <div style={{background:T.white, borderRadius:14, padding:"20px", border:`1.5px solid ${T.blue}`}}>
            <div style={{fontSize:14, fontWeight:700, color:T.blue, marginBottom:14}}>✏ {selJ.name} 편집</div>
            {[
              {label:"전형 총점", val:selJ.total, unit:"점"},
              {label:"정원내 모집인원", val:selJ.inner, unit:"명"},
              {label:"전형 구분", val:selJ.cat, unit:""},
            ].map((row,i)=>(
              <div key={i} style={{display:"flex", justifyContent:"space-between", padding:"10px 0", borderBottom:`1px solid ${T.bg}`}}>
                <span style={{fontSize:12, color:T.muted}}>{row.label}</span>
                <span style={{fontSize:13, fontWeight:700, color:T.text}}>{row.val}{row.unit}</span>
              </div>
            ))}
            <div style={{marginTop:14}}>
              <div style={{fontSize:11, fontWeight:700, color:T.muted, marginBottom:8}}>전형요소</div>
              {selJ.elements.map((el,i)=>(
                <div key={i} style={{display:"flex", gap:8, alignItems:"center", marginBottom:8}}>
                  <span style={{...pill(T.blue, T.blueL), minWidth:40}}>{el.n}</span>
                  <div style={{flex:1, height:8, background:T.bg, borderRadius:4, overflow:"hidden"}}>
                    <div style={{height:"100%", width:`${el.r}%`, background:T.blue, borderRadius:4}}/>
                  </div>
                  <span style={{fontSize:12, fontWeight:700, color:T.navy, minWidth:55}}>{el.r}% / {el.s}점</span>
                </div>
              ))}
            </div>
            <button onClick={()=>setSelJ(null)} style={{marginTop:14, width:"100%", background:T.blue, color:"#fff", border:"none", borderRadius:8, padding:"9px 0", fontWeight:700, cursor:"pointer"}}>저장</button>
          </div>
        ) : (
          <div>
            <div style={{fontSize:14, fontWeight:700, color:T.navy, marginBottom:12}}>점수 산출식 미리보기</div>
            {[
              {name:"일반 모집단위",  base:700, range:300, max:1000, color:T.blue},
              {name:"체육교육과",     base:490, range:210, max:700,  color:T.green},
              {name:"스포츠레저학",   base:420, range:180, max:600,  color:T.purple},
              {name:"스포츠지도학",   base:126, range:54,  max:180,  color:T.orange},
            ].map((f,fi)=>{
              const grades = [1,2,3,4,5,6,7,8,9];
              const scores = grades.map(g=>+(f.base+(9-g)*f.range/8).toFixed(1));
              return (
                <div key={fi} style={{background:T.white, borderRadius:11, padding:"14px 16px", border:`1.5px solid ${T.border}`, marginBottom:10}}>
                  <div style={{display:"flex", justifyContent:"space-between", marginBottom:10}}>
                    <span style={{fontSize:12, fontWeight:700, color:T.text}}>{f.name}</span>
                    <span style={{fontSize:11, color:T.muted}}>만점 {f.max}점</span>
                  </div>
                  <div style={{display:"flex", gap:4}}>
                    {grades.map((g,i)=>(
                      <div key={g} style={{flex:1, textAlign:"center"}}>
                        <div style={{fontSize:9, color:T.muted, marginBottom:3}}>{g}등급</div>
                        <div style={{
                          background: i===0 ? f.color : T.bg,
                          color: i===0 ? "#fff" : T.text,
                          borderRadius:4, padding:"3px 0",
                          fontSize:10, fontWeight:700,
                        }}>{scores[i]}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── 사정 실행
function PageScoring() {
  const [phase, setPhase] = useState("ready");
  const [progress, setProgress] = useState(0);
  const [filterDept, setFilterDept] = useState("전체");
  const [search, setSearch] = useState("");

  const runScoring = async () => {
    setPhase("running"); setProgress(0);
    for(let i=0;i<=100;i+=4){
      await new Promise(r=>setTimeout(r,60));
      setProgress(i);
    }
    setProgress(100);
    setPhase("done");
  };

  const topApplicants = useMemo(()=>{
    let list = [...APPLICANTS].filter(a=>!["FAIL"].includes(a.status));
    if(filterDept!=="전체") list=list.filter(a=>a.dept===filterDept);
    if(search) list=list.filter(a=>a.examNo.includes(search)||a.name.includes(search));
    return list.sort((a,b)=>b.score-a.score).slice(0,20);
  },[filterDept, search]);

  const deptQuotas = {간호학과:40,"의학과(의예과)":9,경찰학부:90,"AI·소프트웨어융합":23,자율전공학부:125,임상병리학과:15,국어교육과:20,체육교육과:20};
  const getDeptRank = (a) => {
    const dList = APPLICANTS.filter(x=>x.dept===a.dept&&x.score).sort((x,y)=>y.score-x.score);
    return dList.findIndex(x=>x.id===a.id)+1;
  };

  return (
    <div style={{display:"flex", flexDirection:"column", gap:16}}>
      {/* 컨트롤 패널 */}
      <div style={{background:T.white, borderRadius:14, padding:"20px 24px", border:`1.5px solid ${T.border}`}}>
        <div style={{display:"flex", alignItems:"center", justifyContent:"space-between"}}>
          <div>
            <div style={{fontSize:15, fontWeight:700, color:T.navy}}>자동 사정 엔진</div>
            <div style={{fontSize:12, color:T.muted, marginTop:2}}>
              전체 {APPLICANTS.length}명 · 모집단위별 교과점수 산출식 자동 적용 · 동점자 처리 포함
            </div>
          </div>
          {phase==="ready" && (
            <button onClick={runScoring} style={{
              background:`linear-gradient(135deg, ${T.navy}, ${T.blue})`,
              color:"#fff", border:"none", borderRadius:9, padding:"11px 28px",
              fontWeight:800, fontSize:14, cursor:"pointer",
              boxShadow:`0 4px 20px ${T.blue}55`,
            }}>⚡ 사정 실행</button>
          )}
          {phase==="running" && (
            <div style={{textAlign:"center"}}>
              <div style={{fontSize:13, fontWeight:700, color:T.blue, marginBottom:6}}>사정 중... {progress}%</div>
              <div style={{width:200, height:8, background:T.bg, borderRadius:4, overflow:"hidden"}}>
                <div style={{height:"100%", width:`${progress}%`, background:`linear-gradient(90deg, ${T.blue}, ${T.sky})`, borderRadius:4, transition:"width 0.1s"}}/>
              </div>
            </div>
          )}
          {phase==="done" && (
            <div style={{display:"flex", gap:10, alignItems:"center"}}>
              <span style={pill(T.green, T.greenL)}>✓ 사정 완료 ({APPLICANTS.length}명)</span>
              <button onClick={()=>setPhase("ready")} style={{background:T.bg, color:T.muted, border:`1px solid ${T.border}`, borderRadius:7, padding:"6px 12px", fontSize:12, cursor:"pointer"}}>재실행</button>
            </div>
          )}
        </div>

        {/* 사정 통계 */}
        <div style={{display:"grid", gridTemplateColumns:"repeat(5,1fr)", gap:10, marginTop:16}}>
          {[
            {label:"사정 완료",   val:APPLICANTS.length,           color:T.blue},
            {label:"합격권",      val:APPLICANTS.filter(a=>["FINAL","FEE_PAID","PASS","DOC_DONE"].includes(a.status)).length, color:T.green},
            {label:"예비",        val:APPLICANTS.filter(a=>a.status==="RESERVE").length, color:T.yellow},
            {label:"불합격",      val:APPLICANTS.filter(a=>a.status==="FAIL").length, color:T.red},
            {label:"사정제외",    val:0, color:T.slate},
          ].map((s,i)=>(
            <div key={i} style={{background:T.bg, borderRadius:9, padding:"12px 14px", textAlign:"center"}}>
              <div style={{fontSize:10, color:T.muted, fontWeight:600, marginBottom:4}}>{s.label}</div>
              <div style={{fontSize:24, fontWeight:900, color:s.color}}>{s.val}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 필터 + 결과 테이블 */}
      <div style={{background:T.white, borderRadius:14, border:`1.5px solid ${T.border}`, overflow:"hidden"}}>
        <div style={{padding:"14px 20px", borderBottom:`1px solid ${T.bg}`, display:"flex", gap:10, alignItems:"center"}}>
          <input
            style={{border:`1.5px solid ${T.border}`, borderRadius:7, padding:"7px 12px", fontSize:12, outline:"none", width:180}}
            placeholder="🔍 수험번호·성명"
            value={search} onChange={e=>setSearch(e.target.value)}
          />
          <select
            style={{border:`1.5px solid ${T.border}`, borderRadius:7, padding:"7px 12px", fontSize:12, outline:"none"}}
            value={filterDept} onChange={e=>setFilterDept(e.target.value)}
          >
            <option value="전체">전체 모집단위</option>
            {DEPTS.map(d=><option key={d}>{d}</option>)}
          </select>
          <div style={{marginLeft:"auto", fontSize:11, color:T.muted}}>{topApplicants.length}건</div>
        </div>
        <div style={{overflowX:"auto"}}>
          <table style={{width:"100%", borderCollapse:"collapse", fontSize:12}}>
            <thead>
              <tr style={{background:T.navy}}>
                {["모집단위내 순위","수험번호","성명","모집단위","전형명","전형총점","상태"].map(h=>(
                  <th key={h} style={{padding:"10px 14px", textAlign:"left", fontSize:10, fontWeight:700, color:"rgba(255,255,255,0.75)", whiteSpace:"nowrap"}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {topApplicants.map((a,i)=>{
                const deptRank = getDeptRank(a);
                const quota = deptQuotas[a.dept]||20;
                const isPass = deptRank<=quota;
                const sm = STATUS_META[a.status];
                return (
                  <tr key={a.id} style={{borderBottom:`1px solid ${T.bg}`, background: i%2===0?T.white:T.slateL}}>
                    <td style={{padding:"9px 14px"}}>
                      <div style={{width:28, height:28, borderRadius:"50%", background:isPass?T.green:T.bg, color:isPass?"#fff":T.muted, display:"flex", alignItems:"center", justifyContent:"center", fontWeight:800, fontSize:12}}>
                        {deptRank}
                      </div>
                    </td>
                    <td style={{padding:"9px 14px", fontFamily:"monospace", fontSize:11, color:T.muted}}>{a.examNo}</td>
                    <td style={{padding:"9px 14px", fontWeight:700}}>{a.name}</td>
                    <td style={{padding:"9px 14px"}}><span style={pill(T.blue, T.blueL)}>{a.dept}</span></td>
                    <td style={{padding:"9px 14px", fontSize:11, color:T.muted}}>{a.jeonhyung}</td>
                    <td style={{padding:"9px 14px", fontWeight:800, fontSize:14, color:isPass?T.green:T.text}}>{a.score}</td>
                    <td style={{padding:"9px 14px"}}><span style={pill(sm?.color||T.muted, sm?.bg||T.bg)}>{sm?.label||a.status}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── 합격자 관리
function PageResults() {
  const [tab, setTab] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const tabs = ["최초합격", "문서등록", "등록금 납부", "충원 관리", "등록포기·환불"];

  const passList = APPLICANTS.filter(a=>["PASS","DOC_DONE","FEE_PAID","FINAL","CANCEL_REQ","REFUNDED","PASS_UPGRADE"].includes(a.status))
    .sort((a,b)=>b.score-a.score).slice(0,15);

  const selected = passList.find(a=>a.id===selectedId);

  const actionLabel = (status) => ({
    PASS:"문서등록",DOC_DONE:"납부확인",FEE_PAID:"최종확정",
    FINAL:"학번부여",CANCEL_REQ:"환불처리",
  }[status]||null);

  const actionColor = (status) => ({
    PASS:T.blue,DOC_DONE:T.purple,FEE_PAID:T.green,
    FINAL:T.navy,CANCEL_REQ:T.orange,
  }[status]||T.muted);

  return (
    <div style={{display:"flex", flexDirection:"column", gap:16}}>
      {/* 상단 KPI */}
      <div style={{display:"grid", gridTemplateColumns:"repeat(5,1fr)", gap:10}}>
        {[
          {label:"최초합격",   val:APPLICANTS.filter(a=>["PASS","DOC_DONE","FEE_PAID","FINAL"].includes(a.status)).length, color:T.green,  bg:T.greenL},
          {label:"문서등록",   val:APPLICANTS.filter(a=>["DOC_DONE","FEE_PAID","FINAL"].includes(a.status)).length, color:T.blue,   bg:T.blueL},
          {label:"등록금납부", val:APPLICANTS.filter(a=>["FEE_PAID","FINAL"].includes(a.status)).length, color:T.purple, bg:T.purL},
          {label:"최종등록",   val:APPLICANTS.filter(a=>a.status==="FINAL").length, color:T.green,  bg:T.greenL},
          {label:"포기·환불",  val:APPLICANTS.filter(a=>["CANCEL_REQ","REFUNDED"].includes(a.status)).length, color:T.orange, bg:T.orgL},
        ].map((s,i)=>(
          <div key={i} style={{background:s.bg, borderRadius:11, padding:"14px 16px", border:`1px solid ${s.color}22`}}>
            <div style={{fontSize:10, fontWeight:700, color:s.color, marginBottom:4}}>{s.label}</div>
            <div style={{fontSize:28, fontWeight:900, color:s.color}}>{s.val}</div>
          </div>
        ))}
      </div>

      {/* 탭 */}
      <div style={{display:"flex", gap:0, background:T.white, borderRadius:12, border:`1.5px solid ${T.border}`, overflow:"hidden"}}>
        {tabs.map((t,i)=>(
          <button key={i} onClick={()=>setTab(i)} style={{
            flex:1, padding:"11px 8px", border:"none",
            background: tab===i ? T.blue : "transparent",
            color: tab===i ? "#fff" : T.muted,
            fontWeight: tab===i ? 700 : 400,
            fontSize:12, cursor:"pointer", transition:"all 0.15s",
          }}>{t}</button>
        ))}
      </div>

      {/* 합격자 목록 */}
      <div style={{display:"grid", gridTemplateColumns: selected ? "1fr 340px" : "1fr", gap:12}}>
        <div style={{background:T.white, borderRadius:14, border:`1.5px solid ${T.border}`, overflow:"hidden"}}>
          <table style={{width:"100%", borderCollapse:"collapse", fontSize:12}}>
            <thead>
              <tr style={{background:T.navy}}>
                {["순위","수험번호","성명","모집단위","점수","상태","문서등록","등록금","처리"].map(h=>(
                  <th key={h} style={{padding:"10px 12px", textAlign:"left", fontSize:10, fontWeight:700, color:"rgba(255,255,255,0.75)", whiteSpace:"nowrap"}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {passList.map((a,i)=>{
                const sm = STATUS_META[a.status];
                const act = actionLabel(a.status);
                const isSelected = a.id===selectedId;
                return (
                  <tr key={a.id} onClick={()=>setSelectedId(isSelected?null:a.id)}
                    style={{borderBottom:`1px solid ${T.bg}`, background:isSelected?T.blueL: i%2===0?T.white:T.slateL, cursor:"pointer"}}>
                    <td style={{padding:"9px 12px"}}>
                      <div style={{width:26, height:26, borderRadius:"50%", background:T.blue, color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:800, fontSize:11}}>{i+1}</div>
                    </td>
                    <td style={{padding:"9px 12px", fontFamily:"monospace", fontSize:10, color:T.muted}}>{a.examNo}</td>
                    <td style={{padding:"9px 12px", fontWeight:700}}>{a.name}</td>
                    <td style={{padding:"9px 12px"}}><span style={pill(T.blue, T.blueL)}>{a.dept}</span></td>
                    <td style={{padding:"9px 12px", fontWeight:700, color:T.navy}}>{a.score}</td>
                    <td style={{padding:"9px 12px"}}><span style={pill(sm?.color||T.muted, sm?.bg||T.bg)}>{sm?.label||a.status}</span></td>
                    <td style={{padding:"9px 12px", fontSize:11, color:a.docAt?T.green:T.muted}}>{a.docAt||"—"}</td>
                    <td style={{padding:"9px 12px", fontSize:11, color:a.feeAt?T.purple:T.muted}}>{a.feeAt||"—"}</td>
                    <td style={{padding:"9px 12px"}}>
                      {act && (
                        <button onClick={e=>{e.stopPropagation();}} style={{
                          background:actionColor(a.status), color:"#fff",
                          border:"none", borderRadius:5, padding:"3px 9px",
                          fontSize:10, fontWeight:700, cursor:"pointer",
                        }}>{act}</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* 상세 패널 */}
        {selected && (
          <div style={{background:T.white, borderRadius:14, padding:"20px", border:`1.5px solid ${T.blue}`}}>
            <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14}}>
              <div style={{fontSize:14, fontWeight:800, color:T.navy}}>{selected.name}</div>
              <button onClick={()=>setSelectedId(null)} style={{background:"none", border:"none", fontSize:18, cursor:"pointer", color:T.muted}}>×</button>
            </div>
            {[
              {label:"수험번호", val:selected.examNo},
              {label:"모집단위", val:selected.dept},
              {label:"전형",     val:selected.jeonhyung},
              {label:"전형총점", val:`${selected.score}점`},
              {label:"문서등록", val:selected.docAt||"미완료"},
              {label:"등록금",   val:selected.feeAt||"미납"},
              {label:"현재상태", val:<span style={pill(STATUS_META[selected.status]?.color||T.muted, STATUS_META[selected.status]?.bg||T.bg)}>{STATUS_META[selected.status]?.label||selected.status}</span>},
            ].map((row,i)=>(
              <div key={i} style={{display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 0", borderBottom:`1px solid ${T.bg}`}}>
                <span style={{fontSize:11, color:T.muted}}>{row.label}</span>
                <span style={{fontSize:12, fontWeight:600, color:T.text}}>{row.val}</span>
              </div>
            ))}
            <div style={{marginTop:14, display:"flex", flexDirection:"column", gap:6}}>
              {["문서등록 확인","등록금 납부 확인","최종등록 확정","등록포기 접수"].map((label,i)=>(
                <button key={i} style={{
                  background: i===2?T.green: i===3?T.redL: T.blueL,
                  color: i===2?"#fff": i===3?T.red: T.blue,
                  border: i===3?`1px solid ${T.red}33`:"none",
                  borderRadius:7, padding:"8px 0",
                  fontSize:12, fontWeight:700, cursor:"pointer",
                }}>{label}</button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── 분석 리포트
function PageAnalytics() {
  const maxComp = Math.max(...DEPT_STATS.map(d=>parseFloat(d.competition)));
  const svgW=320, svgH=160, barW=30, gap=10;
  const scores = APPLICANTS.map(a=>a.score).sort((a,b)=>a-b);
  const histBuckets = Array.from({length:10},(_,i)=>{
    const lo=700+i*30, hi=700+(i+1)*30;
    return {lo, hi, count:scores.filter(s=>s>=lo&&s<hi).length};
  });
  const histMax=Math.max(...histBuckets.map(b=>b.count));

  return (
    <div style={{display:"flex", flexDirection:"column", gap:14}}>
      {/* 상단 요약 */}
      <div style={{display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10}}>
        {[
          {label:"평균 전형총점",  val:`${(APPLICANTS.reduce((a,b)=>a+b.score,0)/APPLICANTS.length).toFixed(1)}점`, color:T.blue},
          {label:"최고점",          val:`${Math.max(...APPLICANTS.map(a=>a.score)).toFixed(1)}점`,                  color:T.green},
          {label:"합격선 (평균)",   val:`${(DEPT_STATS.reduce((a,d)=>a+parseFloat(d.cutoff||0),0)/DEPT_STATS.filter(d=>d.cutoff!=="-").length).toFixed(1)}점`, color:T.purple},
          {label:"평균 경쟁률",     val:`${(DEPT_STATS.reduce((a,d)=>a+parseFloat(d.competition),0)/DEPT_STATS.length).toFixed(1)}:1`, color:T.yellow},
        ].map((s,i)=>(
          <div key={i} style={{background:T.white, borderRadius:11, padding:"14px 16px", border:`1.5px solid ${T.border}`}}>
            <div style={{fontSize:10, color:T.muted, fontWeight:700, marginBottom:4}}>{s.label}</div>
            <div style={{fontSize:26, fontWeight:900, color:s.color}}>{s.val}</div>
          </div>
        ))}
      </div>

      <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:14}}>
        {/* 경쟁률 차트 */}
        <div style={{background:T.white, borderRadius:14, padding:"18px 20px", border:`1.5px solid ${T.border}`}}>
          <div style={{fontSize:13, fontWeight:700, color:T.navy, marginBottom:14}}>모집단위별 경쟁률</div>
          <div style={{display:"flex", flexDirection:"column", gap:8}}>
            {DEPT_STATS.sort((a,b)=>parseFloat(b.competition)-parseFloat(a.competition)).map((d,i)=>{
              const comp=parseFloat(d.competition);
              const pct=(comp/maxComp)*100;
              const col=comp>=5?T.red:comp>=3?T.yellow:T.green;
              return (
                <div key={i} style={{display:"flex", alignItems:"center", gap:10}}>
                  <div style={{fontSize:11, color:T.text, minWidth:110, fontWeight:500}}>{d.dept}</div>
                  <div style={{flex:1, height:10, background:T.bg, borderRadius:5, overflow:"hidden"}}>
                    <div style={{height:"100%", width:`${pct}%`, background:col, borderRadius:5, transition:"width 1s"}}/>
                  </div>
                  <span style={{...pill(col, col+"22"), minWidth:40}}>{d.competition}:1</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 점수 분포 히스토그램 */}
        <div style={{background:T.white, borderRadius:14, padding:"18px 20px", border:`1.5px solid ${T.border}`}}>
          <div style={{fontSize:13, fontWeight:700, color:T.navy, marginBottom:14}}>전형총점 분포</div>
          <svg width="100%" height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} preserveAspectRatio="none">
            {histBuckets.map((b,i)=>{
              const bh=(b.count/histMax)*(svgH-30);
              const x=i*(barW+gap)+gap;
              const y=svgH-30-bh;
              const col = b.lo >= 900 ? T.green : b.lo >= 800 ? T.blue : T.sky;
              return (
                <g key={i}>
                  <rect x={x} y={y} width={barW} height={bh} fill={col} rx={3} opacity="0.85"/>
                  <text x={x+barW/2} y={svgH-14} textAnchor="middle" fontSize="8" fill={T.muted}>{b.lo}</text>
                  {b.count>0&&<text x={x+barW/2} y={y-3} textAnchor="middle" fontSize="8" fill={col} fontWeight="bold">{b.count}</text>}
                </g>
              );
            })}
          </svg>
          <div style={{fontSize:10, color:T.muted, textAlign:"center"}}>점수 구간별 지원자 수</div>
        </div>
      </div>

      {/* 상세 통계 테이블 */}
      <div style={{background:T.white, borderRadius:14, border:`1.5px solid ${T.border}`, overflow:"hidden"}}>
        <div style={{padding:"14px 20px", borderBottom:`1px solid ${T.bg}`, fontSize:13, fontWeight:700, color:T.navy}}>
          모집단위별 상세 통계
        </div>
        <table style={{width:"100%", borderCollapse:"collapse", fontSize:12}}>
          <thead>
            <tr style={{background:T.bg}}>
              {["모집단위","정원","지원","경쟁률","평균점","합격선","최고점","최저점","등록","등록률"].map(h=>(
                <th key={h} style={{padding:"8px 14px", textAlign:"left", fontSize:10, fontWeight:700, color:T.muted}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DEPT_STATS.map((d,i)=>{
              const dApps = APPLICANTS.filter(a=>a.dept===d.dept);
              const scores_ = dApps.map(a=>a.score).sort((a,b)=>b-a);
              const regRate = Math.round(d.final/d.quota*100);
              return (
                <tr key={i} style={{borderBottom:`1px solid ${T.bg}`, background:i%2===0?T.white:T.slateL}}>
                  <td style={{padding:"9px 14px", fontWeight:600}}>{d.dept}</td>
                  <td style={{padding:"9px 14px", color:T.blue, fontWeight:700}}>{d.quota}</td>
                  <td style={{padding:"9px 14px"}}>{d.total}</td>
                  <td style={{padding:"9px 14px"}}><span style={pill(parseFloat(d.competition)>=5?T.red:T.yellow, parseFloat(d.competition)>=5?T.redL:T.yelL)}>{d.competition}:1</span></td>
                  <td style={{padding:"9px 14px"}}>{d.avg}</td>
                  <td style={{padding:"9px 14px", fontWeight:700, color:T.red}}>{d.cutoff}</td>
                  <td style={{padding:"9px 14px", color:T.green, fontWeight:600}}>{scores_[0]?.toFixed(1)||"-"}</td>
                  <td style={{padding:"9px 14px", color:T.muted}}>{scores_.slice(-1)[0]?.toFixed(1)||"-"}</td>
                  <td style={{padding:"9px 14px", fontWeight:700, color:T.green}}>{d.final}</td>
                  <td style={{padding:"9px 14px"}}>
                    <div style={{display:"flex", alignItems:"center", gap:6}}>
                      <MiniBar value={d.final} max={d.quota} color={regRate>=80?T.green:T.sky}/>
                      <span style={{fontSize:11, fontWeight:700, color:regRate>=80?T.green:T.blue}}>{regRate}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   메인 레이아웃
   ═══════════════════════════════════════════════════════════ */
export default function UISApp({ planId=1 }) {
  const [page, setPage] = useState("dashboard");
  const [notif, setNotif] = useState(3);
  const [time, setTime] = useState(new Date());

  // 실API - 대시보드 KPI
  const {data:kpiData} = useLoad(() => Promise.all([
    api("GET", `/scoring/results/${planId}/summary`).catch(()=>null),
    api("GET", "/registration/status", {params:{plan_id:planId}}).catch(()=>null),
    api("GET", "/reports/competition",  {params:{plan_id:planId}}).catch(()=>null),
  ]).then(([summary, regStatus, comp]) => ({summary, regStatus, comp})), [planId]);

  const totalApps  = kpiData?.comp?.reduce((a,r)=>a+(r.applicant_count||0),0) || 5436;
  const totalPass  = kpiData?.summary?.reduce((a,r)=>a+(r.pass_count||0),0) || 287;
  const totalFinal = kpiData?.regStatus?.reduce((a,r)=>a+(r.final||0),0) || 0;
  const avgComp    = kpiData?.comp?.length
    ? (kpiData.comp.reduce((a,r)=>a+Number(r.competition_rate||0),0)/kpiData.comp.length).toFixed(1)
    : "15.0";

  useEffect(()=>{
    const t=setInterval(()=>setTime(new Date()), 60000);
    return ()=>clearInterval(t);
  },[]);

  const navItems = [
    {id:"dashboard", label:"대시보드",    Icon:Icon.dashboard},
    {id:"settings",  label:"모집요강 관리",Icon:Icon.settings},
    {id:"scoring",   label:"자동 사정",    Icon:Icon.scoring},
    {id:"results",   label:"합격자 관리",  Icon:Icon.results},
    {id:"analytics", label:"분석·리포트",  Icon:Icon.analytics},
  ];

  const pageTitle = {
    dashboard:"대시보드",
    settings:"모집요강 설정",
    scoring:"자동 사정 엔진",
    results:"합격자 관리",
    analytics:"분석 리포트",
  };

  return (
    <div style={{display:"flex", height:"100vh", fontFamily:"'Noto Sans KR','Apple SD Gothic Neo',sans-serif", background:T.bg, overflow:"hidden"}}>

      {/* ── 사이드바 */}
      <div style={{
        width:220, flexShrink:0,
        background:`linear-gradient(180deg, ${T.navyD} 0%, ${T.navy} 60%, ${T.navyL} 100%)`,
        display:"flex", flexDirection:"column",
        boxShadow:"4px 0 24px rgba(7,30,54,0.35)",
      }}>
        {/* 로고 */}
        <div style={{padding:"22px 20px 18px", borderBottom:"1px solid rgba(255,255,255,0.08)"}}>
          <div style={{display:"flex", alignItems:"center", gap:10, marginBottom:4}}>
            <div style={{
              width:34, height:34, borderRadius:9,
              background:`linear-gradient(135deg, ${T.sky}, ${T.blue})`,
              display:"flex", alignItems:"center", justifyContent:"center",
              fontWeight:900, fontSize:14, color:"#fff",
              boxShadow:"0 4px 12px rgba(14,165,233,0.4)",
            }}>UIS</div>
            <div>
              <div style={{fontSize:13, fontWeight:800, color:"#fff", lineHeight:1.2}}>입학관리</div>
              <div style={{fontSize:10, color:"rgba(255,255,255,0.5)"}}>시스템</div>
            </div>
          </div>
          <div style={{
            marginTop:10, background:"rgba(255,255,255,0.08)",
            borderRadius:7, padding:"7px 10px",
          }}>
            <div style={{fontSize:10, color:"rgba(255,255,255,0.5)"}}>가톨릭관동대학교</div>
            <div style={{fontSize:11, fontWeight:700, color:"rgba(255,255,255,0.9)"}}>2026학년도 수시</div>
          </div>
        </div>

        {/* 네비게이션 */}
        <nav style={{padding:"14px 10px", flex:1}}>
          {navItems.map(item=>{
            const active=page===item.id;
            return (
              <button key={item.id} onClick={()=>setPage(item.id)}
                style={{
                  width:"100%", display:"flex", alignItems:"center", gap:10,
                  padding:"10px 12px", borderRadius:9, marginBottom:3,
                  border:"none", background: active?"rgba(255,255,255,0.14)":"transparent",
                  color: active?"#fff":"rgba(255,255,255,0.55)",
                  fontWeight: active ? 700 : 400, fontSize:13,
                  cursor:"pointer", textAlign:"left", transition:"all 0.15s",
                  boxShadow: active ? "inset 0 0 0 1px rgba(255,255,255,0.15)" : "none",
                }}
                onMouseEnter={e=>{ if(!active) e.currentTarget.style.background="rgba(255,255,255,0.07)"; }}
                onMouseLeave={e=>{ if(!active) e.currentTarget.style.background="transparent"; }}
              >
                <span style={{opacity: active?1:0.7}}><item.Icon/></span>
                {item.label}
                {item.id==="results" && notif>0 && (
                  <div style={{marginLeft:"auto", background:T.red, color:"#fff", borderRadius:10, minWidth:18, height:18, display:"flex", alignItems:"center", justifyContent:"center", fontSize:10, fontWeight:700, padding:"0 5px"}}>{notif}</div>
                )}
              </button>
            );
          })}
        </nav>

        {/* 하단: 사용자 정보 */}
        <div style={{padding:"14px 14px 18px", borderTop:"1px solid rgba(255,255,255,0.08)"}}>
          <div style={{display:"flex", alignItems:"center", gap:9, marginBottom:12}}>
            <div style={{width:32, height:32, borderRadius:"50%", background:`linear-gradient(135deg, ${T.blue}, ${T.sky})`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, fontWeight:700, color:"#fff"}}>김</div>
            <div>
              <div style={{fontSize:12, fontWeight:700, color:"#fff"}}>김지웅</div>
              <div style={{fontSize:10, color:"rgba(255,255,255,0.45)"}}>SCHOOL_ADMIN</div>
            </div>
          </div>
          <div style={{display:"flex", gap:6}}>
            <div style={{flex:1, background:"rgba(255,255,255,0.07)", borderRadius:7, padding:"6px 8px", textAlign:"center", cursor:"pointer"}}>
              <div style={{fontSize:10, color:"rgba(255,255,255,0.5)"}}>AI 분석</div>
            </div>
            <div style={{background:"rgba(255,255,255,0.07)", borderRadius:7, padding:"6px 9px", cursor:"pointer", display:"flex", alignItems:"center"}}>
              <Icon.logout/>
            </div>
          </div>
        </div>
      </div>

      {/* ── 메인 영역 */}
      <div style={{flex:1, display:"flex", flexDirection:"column", overflow:"hidden"}}>

        {/* 상단 헤더 바 */}
        <div style={{
          height:52, flexShrink:0,
          background:T.white, borderBottom:`1.5px solid ${T.border}`,
          display:"flex", alignItems:"center", justifyContent:"space-between",
          padding:"0 24px",
          boxShadow:"0 2px 8px rgba(11,46,82,0.05)",
        }}>
          <div style={{display:"flex", alignItems:"center", gap:10}}>
            <div style={{fontSize:16, fontWeight:800, color:T.navy}}>{pageTitle[page]}</div>
            <div style={{fontSize:11, color:T.muted}}>/ 2026학년도 수시 운영 중</div>
          </div>
          <div style={{display:"flex", alignItems:"center", gap:12}}>
            {/* 실시간 상태 */}
            <div style={{display:"flex", alignItems:"center", gap:6, background:T.greenL, borderRadius:20, padding:"4px 12px"}}>
              <div style={{width:7, height:7, borderRadius:"50%", background:T.green, boxShadow:`0 0 0 3px ${T.greenL}`}}/>
              <span style={{fontSize:11, fontWeight:700, color:T.green}}>LIVE · 운영 중</span>
            </div>
            {/* 시간 */}
            <div style={{fontSize:11, color:T.muted, fontVariantNumeric:"tabular-nums"}}>
              {time.toLocaleDateString("ko-KR", {month:"short", day:"numeric"})} {time.toLocaleTimeString("ko-KR", {hour:"2-digit", minute:"2-digit"})}
            </div>
            {/* 알림 */}
            <div style={{position:"relative", cursor:"pointer"}} onClick={()=>setNotif(0)}>
              <Icon.bell/>
              {notif>0 && (
                <div style={{position:"absolute", top:-4, right:-4, width:14, height:14, background:T.red, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:8, fontWeight:800, color:"#fff"}}>{notif}</div>
              )}
            </div>
          </div>
        </div>

        {/* 페이지 콘텐츠 */}
        <div style={{flex:1, overflowY:"auto", padding:"20px 24px"}}>
          {page==="dashboard" && <PageHome/>}
          {page==="settings"  && <PageSettings/>}
          {page==="scoring"   && <PageScoring/>}
          {page==="results"   && <PageResults/>}
          {page==="analytics" && <PageAnalytics/>}
        </div>

        {/* 하단 상태 바 */}
        <div style={{
          height:32, flexShrink:0,
          background:T.navy,
          display:"flex", alignItems:"center",
          padding:"0 18px", gap:20,
        }}>
          {[
            {dot:T.green,  label:`등록완료 ${APPLICANTS.filter(a=>["FINAL","FEE_PAID"].includes(a.status)).length}명`},
            {dot:T.yellow, label:`예비대기 ${APPLICANTS.filter(a=>a.status==="RESERVE").length}명`},
            {dot:T.sky,    label:`충원합격 ${APPLICANTS.filter(a=>a.status==="PASS_UPGRADE").length}명`},
            {dot:T.orange, label:`포기신청 ${APPLICANTS.filter(a=>a.status==="CANCEL_REQ").length}명`},
          ].map((s,i)=>(
            <div key={i} style={{display:"flex", alignItems:"center", gap:5}}>
              <div style={{width:5, height:5, borderRadius:"50%", background:s.dot}}/>
              <span style={{fontSize:10, color:"rgba(255,255,255,0.6)", fontWeight:500}}>{s.label}</span>
            </div>
          ))}
          <div style={{marginLeft:"auto", fontSize:10, color:"rgba(255,255,255,0.35)"}}>
            UIS v1.0 · 유이즈소프트 · 가톨릭관동대학교 2026학년도
          </div>
        </div>
      </div>
    </div>
  );
}
