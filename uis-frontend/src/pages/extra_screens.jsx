import { useState, useRef } from "react";

/* ════════════════════════════════════════════════════════════
   나머지 미구현 화면 완성
   ─ 출력물 관리 (인쇄 기능)
   ─ 프로그램관리 (메뉴 권한)
   ─ 입시기준관리 (코드관리)
   ─ 제출서류관리
   ─ 통계 대시보드 (메인 홈)
   ════════════════════════════════════════════════════════════ */

const T={bg:"#f8fafc",white:"#ffffff",border:"#e2e8f0",borderM:"#cbd5e1",text:"#0f172a",textSub:"#475569",textMuted:"#94a3b8",blue:"#2563eb",blueL:"#eff6ff",blueBorder:"#bfdbfe",green:"#16a34a",greenL:"#f0fdf4",red:"#dc2626",redL:"#fef2f2",yellow:"#d97706",yelL:"#fffbeb",orange:"#ea580c",orgL:"#fff7ed",purple:"#7c3aed",purL:"#f5f3ff",thBg:"#f1f5f9",rowSel:"#eff6ff"};

function Badge({children,variant="default"}){const v={default:{bg:"#f1f5f9",color:T.textSub},blue:{bg:T.blueL,color:T.blue},green:{bg:T.greenL,color:T.green},red:{bg:T.redL,color:T.red},yellow:{bg:T.yelL,color:T.yellow},orange:{bg:T.orgL,color:T.orange},purple:{bg:T.purL,color:T.purple}}[variant]||{bg:"#f1f5f9",color:T.textSub};return <span style={{display:"inline-flex",alignItems:"center",padding:"2px 9px",borderRadius:20,fontSize:11,fontWeight:600,background:v.bg,color:v.color,whiteSpace:"nowrap"}}>{children}</span>;}
function Btn({children,onClick,variant="ghost",size="sm",disabled,icon}){const v={primary:{bg:T.blue,color:"#fff",border:"#1d4ed8",hov:"#1d4ed8"},ghost:{bg:T.white,color:T.textSub,border:T.border,hov:T.bg},success:{bg:T.greenL,color:T.green,border:"#bbf7d0",hov:"#dcfce7"},danger:{bg:T.redL,color:T.red,border:"#fecaca",hov:"#fee2e2"}}[variant]||{bg:T.white,color:T.textSub,border:T.border,hov:T.bg};const[h,setH]=useState(false);const ss=size==="md"?{ht:34,px:"0 16px",fs:13}:{ht:30,px:"0 12px",fs:12};return<button onClick={onClick} disabled={disabled} onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)} style={{height:ss.ht,padding:ss.px,fontSize:ss.fs,fontWeight:600,background:h?v.hov:v.bg,color:v.color,border:`1px solid ${v.border}`,borderRadius:7,cursor:disabled?"not-allowed":"pointer",opacity:disabled?.5:1,display:"inline-flex",alignItems:"center",justifyContent:"center",gap:5,transition:"all 0.12s",whiteSpace:"nowrap",fontFamily:"inherit"}}>{icon&&<span>{icon}</span>}{children}</button>;}
function Input({value,onChange,placeholder,width,type="text",disabled,small}){const[f,setF]=useState(false);return<input type={type} value={value??""} onChange={onChange} placeholder={placeholder} disabled={disabled} onFocus={()=>setF(true)} onBlur={()=>setF(false)} style={{width:width||"100%",height:small?28:32,padding:"0 10px",fontSize:12,borderRadius:6,border:`1px solid ${f?T.blue:T.border}`,background:disabled?T.bg:T.white,color:T.text,outline:"none",fontFamily:"inherit",boxShadow:f?`0 0 0 3px ${T.blueL}`:"none",transition:"border-color 0.12s"}}/>;}
function Select({value,onChange,options,width,disabled,small}){const[f,setF]=useState(false);return<select value={value??""} onChange={onChange} disabled={disabled} onFocus={()=>setF(true)} onBlur={()=>setF(false)} style={{width:width||"100%",height:small?28:32,padding:"0 8px",fontSize:12,borderRadius:6,border:`1px solid ${f?T.blue:T.border}`,background:disabled?T.bg:T.white,color:T.text,outline:"none",cursor:"pointer",fontFamily:"inherit"}}>{options.map(o=><option key={o.v??o} value={o.v??o}>{o.l??o}</option>)}</select>;}
function SectionTitle({children,code,actions}){return<div style={{display:"flex",alignItems:"center",gap:8,marginBottom:16,paddingBottom:12,borderBottom:`1px solid ${T.border}`}}><div style={{width:3,height:18,background:T.blue,borderRadius:2}}/><h2 style={{fontSize:15,fontWeight:700,color:T.text}}>{children}</h2>{code&&<span style={{fontSize:11,color:T.textMuted,fontFamily:"monospace",background:T.bg,padding:"1px 6px",borderRadius:4,border:`1px solid ${T.border}`}}>{code}</span>}{actions&&<div style={{marginLeft:"auto",display:"flex",gap:6}}>{actions}</div>}</div>;}
function InfoBox({children,variant="info"}){const v={info:{bg:T.blueL,border:T.blueBorder,color:T.blue},warn:{bg:T.yelL,border:"#fde68a",color:T.yellow},success:{bg:T.greenL,border:"#bbf7d0",color:T.green}}[variant];return<div style={{padding:"10px 14px",background:v.bg,border:`1px solid ${v.border}`,borderRadius:8,fontSize:12,color:v.color,marginBottom:14,lineHeight:1.8}}>{children}</div>;}
function DataGrid({cols,rows,selRow,onSelect,maxHeight=280}){return<div style={{border:`1px solid ${T.border}`,borderRadius:8,overflow:"hidden"}}><div style={{overflowX:"auto",maxHeight}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}><thead><tr>{cols.map((c,i)=><th key={i} style={{padding:"8px 10px",background:T.thBg,borderBottom:`1px solid ${T.borderM}`,color:T.textSub,fontWeight:600,fontSize:10,textAlign:c.align||"center",whiteSpace:"nowrap",width:c.w,position:"sticky",top:0,zIndex:1,textTransform:"uppercase",letterSpacing:"0.04em"}}>{c.label}</th>)}</tr></thead><tbody>{rows.length===0?<tr><td colSpan={cols.length} style={{padding:"28px",textAlign:"center",color:T.textMuted}}><div style={{fontSize:22,marginBottom:6}}>📋</div>데이터가 없습니다</td></tr>:rows.map((row,ri)=><tr key={ri} onClick={()=>onSelect?.(row,ri)} style={{background:selRow===ri?T.rowSel:ri%2===0?T.white:"#f8fafc",borderBottom:`1px solid ${selRow===ri?"#bfdbfe":T.border}`,cursor:onSelect?"pointer":"default"}} onMouseEnter={e=>{if(selRow!==ri)e.currentTarget.style.background="#f0f4ff";}} onMouseLeave={e=>{e.currentTarget.style.background=selRow===ri?T.rowSel:ri%2===0?T.white:"#f8fafc";}}>{cols.map((c,ci)=><td key={ci} style={{padding:"6px 10px",textAlign:c.align||"center",fontSize:12,color:T.text}}>{c.render?c.render(row,ri):row[c.key]}</td>)}</tr>)}</tbody></table></div>{rows.length>0&&<div style={{padding:"5px 12px",background:T.bg,borderTop:`1px solid ${T.border}`,fontSize:11,color:T.textMuted}}>총 <strong style={{color:T.text}}>{rows.length}</strong>건</div>}</div>;}

/* ─────────────────────────────────────
   1. 출력물 관리 (인쇄 + 다운로드)
   ───────────────────────────────────── */
export function ScreenPrintMgmt() {
  const [selType, setSelType] = useState(null);
  const [preview, setPreview] = useState(false);
  const printRef = useRef();

  const PRINT_TYPES = [
    {id:"pass_list",      icon:"📋",label:"합격불합격자 명단",     desc:"전형별 합격/불합격/예비 명단 출력"},
    {id:"sajung_daejang", icon:"📊",label:"사정 대장 (확정용)",    desc:"모집단위별 전체 사정 결과"},
    {id:"notice_letter",  icon:"📬",label:"합격통지서",            desc:"합격자 개인별 합격통지서"},
    {id:"reg_guide",      icon:"📝",label:"등록 안내문",           desc:"등록금·서류 등록 안내"},
    {id:"scholarship_list",icon:"🎓",label:"장학금 현황표",        desc:"학생별 장학금 지급 현황"},
    {id:"competition",    icon:"📈",label:"경쟁률 현황표",         desc:"모집단위별 경쟁률 통계"},
    {id:"app_list",       icon:"👥",label:"지원자 명단",           desc:"전체 지원자 목록 (대입전형 제출용)"},
    {id:"student_id",     icon:"🎫",label:"학번 부여 현황",        desc:"최종 등록자 학번 목록"},
  ];

  const handlePrint = () => {
    const content = printRef.current?.innerHTML;
    if (!content) return;
    const w = window.open("", "_blank");
    w.document.write(`<!DOCTYPE html><html><head><title>UIS 출력</title><style>
      body{font-family:'Malgun Gothic',sans-serif;font-size:11pt;margin:15mm}
      table{width:100%;border-collapse:collapse}
      th,td{border:1px solid #ccc;padding:5px 8px}
      th{background:#2c5f8a;color:#fff}
      @media print{.no-print{display:none}}
    </style></head><body>${content}<script>window.print();window.close();</script></body></html>`);
    w.document.close();
  };

  return (
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="isop300100CR" actions={
        <div style={{display:"flex",gap:6}}>
          {selType&&<><Btn icon="👁" onClick={()=>setPreview(!preview)}>미리보기</Btn><Btn icon="🖨" variant="primary" onClick={handlePrint}>인쇄</Btn><Btn icon="⬇" variant="success">PDF 저장</Btn></>}
        </div>
      }>출력물 관리</SectionTitle>

      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:14}}>
        {PRINT_TYPES.map(p=>(
          <div key={p.id} onClick={()=>setSelType(p.id)}
            style={{background:T.white,border:`1.5px solid ${selType===p.id?T.blue:T.border}`,borderRadius:10,padding:"14px 16px",cursor:"pointer",transition:"all 0.12s",boxShadow:selType===p.id?`0 0 0 3px ${T.blueL}`:"none"}}
            onMouseEnter={e=>{if(selType!==p.id){e.currentTarget.style.borderColor="#94a3b8";}}}
            onMouseLeave={e=>{if(selType!==p.id){e.currentTarget.style.borderColor=T.border;}}}>
            <div style={{fontSize:24,marginBottom:8}}>{p.icon}</div>
            <div style={{fontSize:12,fontWeight:700,color:selType===p.id?T.blue:T.text,marginBottom:4}}>{p.label}</div>
            <div style={{fontSize:11,color:T.textMuted}}>{p.desc}</div>
          </div>
        ))}
      </div>

      {selType&&(
        <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"16px 20px",marginBottom:14}}>
          <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:12}}>출력 옵션</div>
          <div style={{display:"flex",gap:24,flexWrap:"wrap",marginBottom:12}}>
            {["수험번호","성명","모집단위","전형명","순위","전형총점","합격구분"].map(opt=>(
              <label key={opt} style={{display:"flex",alignItems:"center",gap:5,fontSize:12,cursor:"pointer"}}>
                <input type="checkbox" defaultChecked style={{accentColor:T.blue}}/>{opt}
              </label>
            ))}
          </div>
          <div style={{display:"flex",gap:20,flexWrap:"wrap"}}>
            {["모집단위별 페이지 구분","페이지 번호 표시","출력일시 표시"].map(opt=>(
              <label key={opt} style={{display:"flex",alignItems:"center",gap:5,fontSize:12,cursor:"pointer"}}>
                <input type="checkbox" defaultChecked style={{accentColor:T.blue}}/>{opt}
              </label>
            ))}
            <label style={{display:"flex",alignItems:"center",gap:5,fontSize:12,cursor:"pointer"}}>
              <input type="checkbox" style={{accentColor:T.red}}/><span style={{color:T.red}}>주민번호 포함 (보안 주의)</span>
            </label>
          </div>
        </div>
      )}

      {/* 인쇄 미리보기 */}
      {preview&&selType&&(
        <div style={{border:`2px solid ${T.border}`,borderRadius:10,overflow:"hidden"}}>
          <div style={{padding:"10px 16px",background:T.thBg,borderBottom:`1px solid ${T.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span style={{fontSize:12,fontWeight:700,color:T.text}}>미리보기</span>
            <button onClick={()=>setPreview(false)} style={{background:"none",border:"none",fontSize:18,cursor:"pointer",color:T.textMuted}}>×</button>
          </div>
          <div ref={printRef} style={{padding:"20px",background:T.white}}>
            <div style={{textAlign:"center",marginBottom:16,paddingBottom:12,borderBottom:"2px solid #0f172a"}}>
              <div style={{fontSize:18,fontWeight:800}}>2026학년도 수시2차모집</div>
              <div style={{fontSize:14,fontWeight:600,color:T.textSub,marginTop:4}}>
                {PRINT_TYPES.find(p=>p.id===selType)?.label}
              </div>
              <div style={{fontSize:11,color:T.textMuted,marginTop:4}}>출력일시: {new Date().toLocaleString("ko-KR")} · ○○대학교 입학처</div>
            </div>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
              <thead><tr style={{background:"#2c5f8a"}}>
                {["수험번호","성명","모집단위","전형명","순위","전형총점","합격구분"].map((h,i)=><th key={i} style={{padding:"6px 10px",color:"#fff",fontWeight:700,border:"1px solid #1e4a6e"}}>{h}</th>)}
              </tr></thead>
              <tbody>
                {[{e:"2026000002",n:"이준혁",d:"간호학과",j:"학생부교과 일반전형",r:"2위",s:"948.0",p:"합격"},
                  {e:"2026000004",n:"최수빈",d:"경찰학부",j:"학생부교과 일반전형",r:"1위",s:"971.0",p:"합격"},
                  {e:"2026000008",n:"윤나은",d:"AI·소프트웨어",j:"학생부종합 일반전형",r:"1위",s:"—",p:"합격"},
                ].map((r,i)=>(
                  <tr key={i} style={{background:i%2===0?"#fff":"#f8f8f8"}}>
                    {[r.e,r.n,r.d,r.j,r.r,r.s,r.p].map((v,j)=><td key={j} style={{padding:"5px 8px",border:"1px solid #ccc",textAlign:"center",color:v==="합격"?"#16a34a":v==="불합격"?"#dc2626":"#0f172a",fontWeight:v==="합격"||v==="불합격"?700:400}}>{v}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────
   2. 프로그램관리 (메뉴 권한)
   ───────────────────────────────────── */
export function ScreenProgram() {
  const [selRow, setSelRow] = useState(null);
  const MENUS = [
    {id:1,code:"isws100100CR",module:"원서접수관리",name:"입학원서접수관리",    role:"STAFF",  active:"Y"},
    {id:2,code:"isgj100900CR",module:"시스템기준관리",name:"시스템입시학년도관리",role:"ADMIN", active:"Y"},
    {id:3,code:"issj300300PR",module:"사정합격관리",name:"사정대장(확정용)",    role:"STAFF",  active:"Y"},
    {id:4,code:"istr100100CR",module:"전형관리",name:"전형기본설정",           role:"ADMIN",  active:"Y"},
    {id:5,code:"isrg100100CR",module:"등록관리",name:"등록현황 관리",           role:"STAFF",  active:"Y"},
    {id:6,code:"isop100100CR",module:"출력통계관리",name:"경쟁률 현황",         role:"READONLY",active:"Y"},
    {id:7,code:"istn100100CR",module:"등록금/장학금",name:"등록금 책정 관리",   role:"ADMIN",  active:"Y"},
    {id:8,code:"isly100100CR",module:"레이아웃생성",name:"합격자발표 레이아웃", role:"ADMIN",  active:"Y"},
    {id:9,code:"ishj100100CR",module:"학적이관관리",name:"학적 자료 내보내기",  role:"SUPER",  active:"Y"},
  ];
  const cols=[
    {key:"id",    label:"No",       w:44},
    {key:"code",  label:"프로그램코드",w:130,align:"left",render:r=><span style={{fontFamily:"monospace",fontSize:11}}>{r.code}</span>},
    {key:"module",label:"모듈명",   w:130,align:"left"},
    {key:"name",  label:"프로그램명",w:220,align:"left",render:r=><span style={{fontWeight:500}}>{r.name}</span>},
    {key:"role",  label:"최소권한", w:90, render:r=><Badge variant={r.role==="SUPER"?"purple":r.role==="ADMIN"?"blue":r.role==="STAFF"?"green":"default"}>{r.role}</Badge>},
    {key:"active",label:"사용",     w:54, render:r=><Badge variant={r.active==="Y"?"green":"red"}>{r.active}</Badge>},
  ];
  return(
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="isgj100300CR" actions={<div style={{display:"flex",gap:6}}><Btn icon="+" variant="primary">신규</Btn><Btn icon="💾" disabled={selRow===null}>저장</Btn><Btn icon="🗑" variant="danger" disabled={selRow===null}>삭제</Btn></div>}>프로그램관리</SectionTitle>
      <InfoBox>각 프로그램(화면)에 필요한 최소 권한을 설정합니다. SUPER_ADMIN은 모든 화면에 접근할 수 있습니다.</InfoBox>
      <DataGrid cols={cols} rows={MENUS} selRow={selRow} onSelect={(_,i)=>setSelRow(i)} maxHeight={400}/>
    </div>
  );
}

/* ─────────────────────────────────────
   3. 입시기준관리 (전형유형 코드)
   ───────────────────────────────────── */
export function ScreenAdmBase() {
  const [selRow, setSelRow] = useState(null);
  const [form, setForm] = useState({});
  const CODES = [
    {id:1,code:"01",name:"학생부교과",inner:"정원내",active:"Y",remark:""},
    {id:2,code:"02",name:"학생부종합",inner:"정원내",active:"Y",remark:""},
    {id:3,code:"03",name:"실기/실적",  inner:"정원내",active:"Y",remark:""},
    {id:4,code:"04",name:"농어촌학생", inner:"정원외",active:"Y",remark:""},
    {id:5,code:"05",name:"기초생활차상위",inner:"정원외",active:"Y",remark:""},
    {id:6,code:"06",name:"선취업후진학",inner:"정원외",active:"Y",remark:""},
    {id:7,code:"07",name:"특성화고졸업자",inner:"정원외",active:"Y",remark:""},
    {id:8,code:"08",name:"편입학",     inner:"편입",  active:"Y",remark:""},
  ];
  const cols=[
    {key:"id",    label:"No",      w:44},
    {key:"code",  label:"코드",    w:60},
    {key:"name",  label:"전형유형명",w:160,align:"left",render:r=><span style={{fontWeight:500}}>{r.name}</span>},
    {key:"inner", label:"정원구분", w:80, render:r=><Badge variant={r.inner==="정원내"?"blue":r.inner==="정원외"?"yellow":"purple"}>{r.inner}</Badge>},
    {key:"active",label:"사용",    w:54, render:r=><Badge variant={r.active==="Y"?"green":"red"}>{r.active}</Badge>},
    {key:"remark",label:"비고",    w:200,align:"left",render:r=>r.remark||<span style={{color:T.textMuted}}>—</span>},
  ];
  return(
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="isgj100200CR" actions={<div style={{display:"flex",gap:6}}><Btn icon="+" variant="primary">신규</Btn><Btn icon="💾" disabled={!form.code}>저장</Btn><Btn icon="🗑" variant="danger" disabled={!form.id}>삭제</Btn></div>}>입시기준관리</SectionTitle>
      <DataGrid cols={cols} rows={CODES} selRow={selRow} onSelect={(row,i)=>{setSelRow(i);setForm({...row});}} maxHeight={320}/>
      {Object.keys(form).length>0&&(
        <div style={{marginTop:12,border:`1px solid ${T.border}`,borderRadius:8,overflow:"hidden"}}>
          <div style={{padding:"10px 16px",background:T.thBg,borderBottom:`1px solid ${T.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span style={{fontSize:12,fontWeight:700,color:T.text}}>상세내용</span>
            <Btn icon="💾" variant="primary" size="sm">저장</Btn>
          </div>
          <div style={{padding:16,background:T.white,display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0 32px",maxWidth:560}}>
            {[{label:"코드",key:"code"},{label:"전형유형명",key:"name"}].map((f,i)=>(
              <div key={i} style={{marginBottom:10}}>
                <label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:3,textTransform:"uppercase"}}>{f.label}</label>
                <Input value={form[f.key]||""} onChange={e=>setForm({...form,[f.key]:e.target.value})}/>
              </div>
            ))}
            <div style={{marginBottom:10}}>
              <label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:3,textTransform:"uppercase"}}>정원구분</label>
              <Select value={form.inner||"정원내"} onChange={e=>setForm({...form,inner:e.target.value})} options={["정원내","정원외","편입"]}/>
            </div>
            <div style={{marginBottom:10}}>
              <label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:3,textTransform:"uppercase"}}>사용여부</label>
              <Select value={form.active||"Y"} onChange={e=>setForm({...form,active:e.target.value})} options={[{v:"Y",l:"사용"},{v:"N",l:"미사용"}]}/>
            </div>
            <div style={{gridColumn:"span 2",marginBottom:10}}>
              <label style={{display:"block",fontSize:10,fontWeight:600,color:T.textSub,marginBottom:3,textTransform:"uppercase"}}>비고</label>
              <Input value={form.remark||""} onChange={e=>setForm({...form,remark:e.target.value})}/>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────
   4. 제출서류관리
   ───────────────────────────────────── */
export function ScreenDocMgmt() {
  const [selRow, setSelRow] = useState(null);
  const [filter, setFilter] = useState("전체");

  const DOCS = [
    {no:1,examNo:"2026000001",name:"김서연", dept:"간호학과",      docs:{합격통지서:true,졸업증명서:true,성적증명서:true,수능성적확인서:true,주민등록초본:true,가족관계증명서:false},completeAt:"2025-12-15",status:"부분완료"},
    {no:2,examNo:"2026000002",name:"이준혁", dept:"간호학과",      docs:{합격통지서:true,졸업증명서:true,성적증명서:true,수능성적확인서:true,주민등록초본:true,가족관계증명서:true}, completeAt:"2025-12-15",status:"완료"},
    {no:3,examNo:"2026000004",name:"최수빈", dept:"경찰학부",      docs:{합격통지서:true,졸업증명서:true,성적증명서:false,수능성적확인서:true,주민등록초본:true,가족관계증명서:true}, completeAt:"2025-12-16",status:"부분완료"},
    {no:4,examNo:"2026000007",name:"오태양", dept:"경찰학부",      docs:{합격통지서:true,졸업증명서:true,성적증명서:true,수능성적확인서:true,주민등록초본:true,가족관계증명서:true}, completeAt:"2025-12-15",status:"완료"},
    {no:5,examNo:"2026000011",name:"강동원", dept:"간호학과",      docs:{합격통지서:true,졸업증명서:false,성적증명서:false,수능성적확인서:false,주민등록초본:false,가족관계증명서:false},completeAt:null,status:"미제출"},
    {no:6,examNo:"2026000012",name:"신지수", dept:"간호학과",      docs:{합격통지서:false,졸업증명서:false,성적증명서:false,수능성적확인서:false,주민등록초본:false,가족관계증명서:false},completeAt:null,status:"미제출"},
  ];

  const DOC_TYPES = ["합격통지서","졸업증명서","성적증명서","수능성적확인서","주민등록초본","가족관계증명서"];
  const filtered = filter==="전체"?DOCS:DOCS.filter(r=>r.status===filter);

  const cols=[
    {key:"no",    label:"No",      w:44},
    {key:"examNo",label:"수험번호", w:110,align:"left"},
    {key:"name",  label:"성명",    w:70},
    {key:"dept",  label:"모집단위",w:130,align:"left"},
    ...DOC_TYPES.map(dt=>({key:dt,label:dt.slice(0,4),w:70,render:r=>r.docs[dt]?<span style={{color:T.green,fontSize:14}}>✓</span>:<span style={{color:T.red,fontSize:14}}>✕</span>})),
    {key:"cnt",   label:"제출",    w:54,render:r=>{const c=Object.values(r.docs).filter(Boolean).length;return<span style={{color:c===DOC_TYPES.length?T.green:c>0?T.yellow:T.red,fontWeight:700}}>{c}/{DOC_TYPES.length}</span>;}},
    {key:"status",label:"상태",    w:80,render:r=><Badge variant={r.status==="완료"?"green":r.status==="부분완료"?"yellow":"red"}>{r.status}</Badge>},
    {key:"completeAt",label:"완료일시",w:100,render:r=>r.completeAt||<span style={{color:T.textMuted}}>—</span>},
  ];

  return(
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <SectionTitle code="isws700100CR" actions={
        <div style={{display:"flex",gap:6}}>
          <Btn icon="📱">미완료자 SMS</Btn>
          <Btn icon="📊" variant="success">엑셀</Btn>
        </div>
      }>제출서류 관리</SectionTitle>

      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:14}}>
        {[{label:"전체",val:DOCS.length,color:T.text},{label:"완료",val:DOCS.filter(r=>r.status==="완료").length,color:T.green},{label:"부분완료",val:DOCS.filter(r=>r.status==="부분완료").length,color:T.yellow},{label:"미제출",val:DOCS.filter(r=>r.status==="미제출").length,color:T.red}].map((k,i)=>(
          <div key={i} onClick={()=>setFilter(k.label==="전체"?"전체":k.label)} style={{background:T.white,border:`1px solid ${filter===k.label||filter===k.label?"":T.border}`,borderRadius:10,padding:"12px 16px",textAlign:"center",cursor:"pointer",borderColor:filter===k.label?k.color:T.border}}>
            <div style={{fontSize:10,color:T.textMuted,fontWeight:700,marginBottom:4,textTransform:"uppercase"}}>{k.label}</div>
            <div style={{fontSize:24,fontWeight:900,color:k.color}}>{k.val}</div>
          </div>
        ))}
      </div>
      <DataGrid cols={cols} rows={filtered} selRow={selRow} onSelect={(_,i)=>setSelRow(i)} maxHeight={340}/>
    </div>
  );
}

/* ─────────────────────────────────────
   5. 메인 대시보드
   ───────────────────────────────────── */
export function ScreenDashboard({ school = {}, onNavigate }) {
  const year = school.year || "2026";
  const admType = school.admType || "수시2차모집";

  const STATS = [
    {label:"총 지원자",   val:"5,436",    color:T.blue,   icon:"👥",  trend:"+12%"},
    {label:"평균 경쟁률", val:"16.3:1",   color:T.yellow, icon:"📊",  trend:"+2.1"},
    {label:"사정 완료",   val:"100%",      color:T.green,  icon:"✅",  trend:"완료"},
    {label:"최종 등록",   val:"287명",     color:T.green,  icon:"🎓",  trend:"94.2%"},
    {label:"장학금 총액", val:"6.0억원",   color:T.purple, icon:"💰",  trend:"수혜율 71%"},
    {label:"미납 대기",   val:"2명",       color:T.red,    icon:"⚠",   trend:"마감 D-2"},
  ];

  const QUICK_LINKS = [
    {id:"applicant",    icon:"📝", label:"원서접수관리",   color:T.blue},
    {id:"sajungRun",    icon:"⚡", label:"사정 실행",      color:T.orange},
    {id:"passData",     icon:"✅", label:"합격자 확인",    color:T.green},
    {id:"regStatus",    icon:"🗂", label:"등록현황",       color:T.purple},
    {id:"schStudent",   icon:"💰", label:"장학금 관리",    color:T.teal||T.green},
    {id:"passLayout",   icon:"🖥", label:"합격자발표 생성",color:T.blue},
    {id:"competition",  icon:"📈", label:"경쟁률 통계",    color:T.yellow},
    {id:"hakjukExport", icon:"🎓", label:"학적 이관",      color:T.textSub},
  ];

  return(
    <div style={{animation:"fadeSlide 0.2s ease"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:20}}>
        <div>
          <h1 style={{fontSize:20,fontWeight:800,color:T.text,marginBottom:4}}>{year}학년도 {admType}</h1>
          <div style={{fontSize:12,color:T.textMuted}}>현황 대시보드 — {new Date().toLocaleDateString("ko-KR",{year:"numeric",month:"long",day:"numeric",weekday:"long"})}</div>
        </div>
        <div style={{display:"flex",gap:6}}>
          <button style={{height:30,padding:"0 12px",background:T.white,color:T.textSub,border:`1px solid ${T.border}`,borderRadius:7,fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>🔄 새로고침</button>
        </div>
      </div>

      {/* KPI 카드 */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,marginBottom:20}}>
        {STATS.map((s,i)=>(
          <div key={i} style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"14px 18px",display:"flex",gap:14,alignItems:"center"}}>
            <div style={{width:48,height:48,borderRadius:12,background:s.color+"15",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0}}>
              {s.icon}
            </div>
            <div>
              <div style={{fontSize:10,color:T.textMuted,fontWeight:700,textTransform:"uppercase",marginBottom:3}}>{s.label}</div>
              <div style={{fontSize:22,fontWeight:900,color:s.color}}>{s.val}</div>
              <div style={{fontSize:11,color:T.textMuted,marginTop:1}}>{s.trend}</div>
            </div>
          </div>
        ))}
      </div>

      {/* 빠른 이동 */}
      <div style={{marginBottom:20}}>
        <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:10}}>빠른 이동</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8}}>
          {QUICK_LINKS.map((l,i)=>(
            <button key={i} onClick={()=>onNavigate?.(l.id)} style={{display:"flex",alignItems:"center",gap:10,padding:"12px 14px",background:T.white,border:`1px solid ${T.border}`,borderRadius:9,cursor:"pointer",fontFamily:"inherit",transition:"all 0.12s"}}
              onMouseEnter={e=>{e.currentTarget.style.borderColor=l.color;e.currentTarget.style.background=l.color+"0d";}}
              onMouseLeave={e=>{e.currentTarget.style.borderColor=T.border;e.currentTarget.style.background=T.white;}}>
              <span style={{fontSize:20}}>{l.icon}</span>
              <span style={{fontSize:12,fontWeight:600,color:T.text}}>{l.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 등록 진행 현황 */}
      <div style={{background:T.white,border:`1px solid ${T.border}`,borderRadius:10,padding:"16px 20px"}}>
        <div style={{fontSize:12,fontWeight:700,color:T.text,marginBottom:12}}>등록 진행 현황 (모집단위별)</div>
        {[
          {dept:"간호학과",       quota:40, final:38, fee:39, doc:40, total:40},
          {dept:"의학과(의예과)", quota:9,  final:9,  fee:9,  doc:9,  total:9},
          {dept:"경찰학부",       quota:90, final:86, fee:88, doc:90, total:90},
          {dept:"AI·소프트웨어",  quota:23, final:23, fee:23, doc:23, total:23},
          {dept:"자율전공학부",   quota:125,final:131,fee:131,doc:131,total:131},
        ].map((r,i)=>(
          <div key={i} style={{marginBottom:10}}>
            <div style={{display:"flex",justifyContent:"space-between",fontSize:11,marginBottom:4}}>
              <span style={{fontWeight:600,color:T.text}}>{r.dept}</span>
              <span style={{color:T.textMuted}}>정원 {r.quota}명 → 최종등록 <strong style={{color:r.final>=r.quota?T.green:T.yellow}}>{r.final}</strong>명</span>
            </div>
            <div style={{display:"flex",height:10,borderRadius:5,overflow:"hidden",background:T.bg}}>
              <div style={{width:`${(r.final/r.quota)*100}%`,background:r.final>=r.quota?T.green:T.yellow,transition:"width 0.5s"}}/>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* 탭 라우터 */
export default function ExtraScreens() {
  const [page, setPage] = useState("dashboard");
  const PAGES = [{id:"dashboard",label:"대시보드"},{id:"printMgmt",label:"출력물관리"},{id:"program",label:"프로그램관리"},{id:"admBase",label:"입시기준관리"},{id:"docMgmt",label:"제출서류관리"}];
  return(
    <div style={{fontFamily:"'Noto Sans KR',-apple-system,sans-serif",background:T.bg,minHeight:"100vh",padding:"20px 24px"}}>
      <style>{"@keyframes fadeSlide{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}"}</style>
      <div style={{display:"flex",gap:2,borderBottom:`1px solid ${T.border}`,marginBottom:20}}>
        {PAGES.map(p=><button key={p.id} onClick={()=>setPage(p.id)} style={{padding:"9px 20px",fontSize:12,fontWeight:page===p.id?700:400,background:"transparent",border:"none",borderBottom:`2px solid ${page===p.id?T.blue:"transparent"}`,color:page===p.id?T.blue:T.textSub,cursor:"pointer",transition:"all 0.12s",marginBottom:-1}}>{p.label}</button>)}
      </div>
      {page==="dashboard"  &&<ScreenDashboard/>}
      {page==="printMgmt"  &&<ScreenPrintMgmt/>}
      {page==="program"    &&<ScreenProgram/>}
      {page==="admBase"    &&<ScreenAdmBase/>}
      {page==="docMgmt"    &&<ScreenDocMgmt/>}
    </div>
  );
}
