import React,{useState,useEffect,useMemo} from "react";
import {useNavigate} from "react-router-dom";
import api from "./api";
import "./analytics.css";

// ── helpers ──────────────────────────────────────────────────
function spark(data,w,h){
  const mn=Math.min(...data),mx=Math.max(...data),r=mx-mn||1;
  return data.map((v,i)=>`${i?"L":"M"}${((i/(data.length-1))*w).toFixed(1)},${(h-4-((v-mn)/r)*(h-10)).toFixed(1)}`).join(" ");
}
function sparkArea(data,w,h){return `${spark(data,w,h)} L${w},${h} L0,${h} Z`}

// ── mock data ────────────────────────────────────────────────
const SID="pp-1-6653af2e-17c4f8b3e4a2c6d7e8f9a0b1";
const STIME="2026-11-26 14:32:18.104";
const ER_DATA=[2.1,3.4,8.2,12.1,9.5,11.2,15.9,18.3,14.1,10.2,8.8,13.1,15.9];
const LAT_DATA=[0.8,1.2,1.5,2.1,1.8,2.3,1.9,2.4,2.1,1.7,1.9,2.1,2.3];
const TP_DATA=[2.8,3.1,2.9,3.4,2.7,3.2,2.8,3.0,2.9,3.1,2.8,3.0,2.8];
const WF=[
  {name:"pc-workstation",op:"Create ICMP Request",region:"us-east-1",d:0,len:320,s:"success"},
  {name:"switch-core",op:"Forward Frame (L2)",region:"us-east-1",d:45,len:210,s:"success"},
  {name:"router-gateway",op:"IP Lookup & Route",region:"us-east-1",d:120,len:180,s:"success"},
  {name:"firewall-edge",op:"ACL Check",region:"us-east-1",d:200,len:300,s:"success"},
  {name:"router-border",op:"Border Route",region:"us-east-1",d:320,len:650,s:"error"},
  {name:"nat-translate",op:"NAT Translation",region:"us-east-2",d:350,len:620,s:"slow"},
  {name:"router-eu-west",op:"Route Lookup",region:"eu-west-1",d:650,len:470,s:"success"},
  {name:"proxy-cache",op:"Cache Check",region:"eu-west-1",d:570,len:1530,s:"error"},
  {name:"gateway-eu",op:"Forward Packet",region:"eu-west-1",d:880,len:1050,s:"slow"},
  {name:"router-eu-central",op:"Route to Target",region:"eu-central-1",d:1050,len:1950,s:"success"},
  {name:"switch-target",op:"Forward to Host",region:"eu-central-1",d:2100,len:290,s:"success"},
  {name:"server-web",op:"Receive & Process",region:"eu-central-1",d:2300,len:360,s:"success"},
];
const ERR_TYPES=[
  {type:"500 Server Error",count:4,pct:57.1,color:"#ff3b5c"},
  {type:"Timeout",count:2,pct:28.6,color:"#00d4ff"},
  {type:"Validation Error",count:1,pct:14.3,color:"#ffa500"},
];
const ERR_REGIONS=[
  {region:"us-east-1",rate:8.7},{region:"us-east-2",rate:12.3},
  {region:"eu-west-1",rate:18.9},{region:"eu-central-1",rate:24.6},
];
const TOP_DEV=[
  {name:"router-border",rate:32.1,color:"#ff3b5c"},
  {name:"proxy-cache",rate:28.7,color:"#ff3b5c"},
  {name:"nat-translate",rate:12.4,color:"#ffa500"},
  {name:"router-eu-central",rate:7.8,color:"#ffa500"},
  {name:"server-web",rate:3.1,color:"#00d4ff"},
];
const ROUTE=[
  {name:"pc-workstation",id:"a1b2c3d4",region:"us-east-1"},
  {name:"router-border",id:"b2c3d4e5",region:"us-east-1"},
  {name:"proxy-cache",id:"c3d4e5f6",region:"eu-west-1"},
  {name:"server-web",id:"d4e5f607",region:"eu-central-1"},
];
const DEMO_DEVS=[
  {id:"pc1",name:"PC-1",type:"pc",x:12,y:35},{id:"pc2",name:"PC-2",type:"pc",x:12,y:65},
  {id:"r1",name:"Router-1",type:"router",x:38,y:50},{id:"r2",name:"Router-2",type:"router",x:62,y:28},
  {id:"fw",name:"Firewall",type:"router",x:62,y:72},{id:"srv1",name:"Server-1",type:"server",x:88,y:50},
];
const DEMO_LINKS=[["pc1","r1"],["pc2","r1"],["r1","r2"],["r1","fw"],["r2","srv1"],["fw","srv1"]];

export default function Analytics({topology,trace}){
  const navigate=useNavigate();
  const [timeRange,setTimeRange]=useState("Last 15 minutes");
  const [autoRefresh,setAutoRefresh]=useState(true);
  const [now,setNow]=useState(new Date());
  const [activeTab,setActiveTab]=useState("OVERVIEW");
  const [live,setLive]=useState(null);
  const [loading,setLoading]=useState(true);
  const [closedPanels,setClosedPanels]=useState(new Set());
  const [showLogs,setShowLogs]=useState(false);
  const [copied,setCopied]=useState(false);

  useEffect(()=>{if(!autoRefresh)return;const t=setInterval(()=>setNow(new Date()),1000);return()=>clearInterval(t)},[autoRefresh]);

  const fetchAnalytics=async()=>{
    try{const r=await api.get("/analytics");setLive(r.data)}
    catch{/* server offline — keep showing mock */}
    finally{setLoading(false)}
  };
  useEffect(()=>{fetchAnalytics()},[]);
  useEffect(()=>{if(!autoRefresh)return;const t=setInterval(fetchAnalytics,15000);return()=>clearInterval(t)},[autoRefresh]);

  // merge live data over mock fallbacks
  const sid        = live?.sessionId       ?? SID;
  const stime      = live?.startTime       ?? STIME;
  const status     = live?.status          ?? "ERROR";
  const summary    = live?.summary         ?? {devices:12,hops:48,errors:7,duration:"2.34s",errorRate:15.9};
  const erSeries   = live?.errorRateSeries?.length ? live.errorRateSeries : ER_DATA;
  const latSeries  = live?.latencySeries?.length   ? live.latencySeries   : LAT_DATA;
  const tpSeries   = live?.throughputSeries?.length? live.throughputSeries: TP_DATA;
  const wfRows     = live?.waterfall?.length        ? live.waterfall       : WF;
  const errTypes   = live?.errorsByType?.length     ? live.errorsByType    : ERR_TYPES;
  const errSegs    = live?.errorsBySegment?.length  ? live.errorsBySegment : ERR_REGIONS;
  const topDev     = live?.topDevices?.length       ? live.topDevices      : TOP_DEV;
  const corrPath   = live?.correlationPath?.length  ? live.correlationPath : ROUTE;

  const latestHop   = live?.latestHop     ?? null;
  const errNodeIdx  = live?.errorNodeIndex ?? (corrPath.length > 2 ? corrPath.length - 2 : -1);

  const deviceCount=topology?.devices?.length ?? summary.devices;
  const totalSpan=Math.max(1,...wfRows.map(w=>(w.d||0)+(w.len||0)));

  // derived hop detail — real data first, fallback to mock for empty state
  const detailHop = latestHop ?? (wfRows.find(r=>r.s==="error") ?? wfRows.find(r=>r.s==="slow") ?? wfRows[wfRows.length-1]);

  // chart ticks — 5 real timestamps relative to now
  const ticks = [14,10,6,3,0].map(m=>{
    const t=new Date(now.getTime()-m*60000);
    return t.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"});
  });

  // delta from first→last in each series
  const erDelta  = erSeries.length>1 ? +(erSeries[erSeries.length-1]-erSeries[0]).toFixed(1) : 0;
  const latDelta = latSeries.length>1 ? +(((latSeries[latSeries.length-1]-latSeries[0])/(latSeries[0]||1))*100).toFixed(1) : 0;
  const tpDelta  = tpSeries.length>1  ? +(((tpSeries[tpSeries.length-1]-tpSeries[0])/(tpSeries[0]||1))*100).toFixed(1)   : 0;

  // dynamic y-axis ceiling for segment chart
  const segMax = Math.max(30,...errSegs.map(r=>r.rate));

  // tab definitions — key is stable, label is dynamic
  const tabDefs=[
    ["OVERVIEW","OVERVIEW"],
    ["TAGS",`TAGS (${wfRows.length*5})`],
    ["LOGS",`LOGS (${wfRows.length})`],
    ["EVENTS","EVENTS (3)"],
  ];

  // helpers for panel close/open
  const closePanel=k=>setClosedPanels(s=>new Set([...s,k]));
  const openPanel=k=>setClosedPanels(s=>{const n=new Set(s);n.delete(k);return n});

  // donut slices — always uses live errTypes
  const r=36,cx=50,cy=50,sw=14,circ=2*Math.PI*r;
  const donutSlices=useMemo(()=>{let acc=0;return errTypes.map(e=>{const dash=e.pct/100*circ;const s={...e,dash,offset:-acc};acc+=dash;return s});},[errTypes]);

  return(
    <div className="an-shell">
      {/* ── HEADER ── */}
      <div className="an-header">
        <div className="an-header-left">
          <div className="an-trace-id">
            <button className="an-back-btn" onClick={()=>navigate("/")}>← BACK TO LAB</button>
            <span className="an-label">SESSION ID</span>
            <span className="an-mono">{sid}</span>
            <button className="an-copy-btn" title="Copy" onClick={()=>navigator.clipboard?.writeText(sid)}>⧉</button>
          </div>
          <div className="an-meta-row">
            <span className="an-meta-item"><span className="an-label">START TIME</span><span>{stime}</span></span>
            <span className="an-meta-item"><span className="an-label">DURATION</span><span className="an-cyan">{summary.duration}</span></span>
            <span className="an-meta-item"><span className="an-label">STATUS</span><span className={status==="OK"?"an-error-badge" :"an-error-badge"} style={status==="OK"?{color:"#00ff88",borderColor:"rgba(0,255,136,.4)",background:"rgba(0,255,136,.1)"}:{}}>{status}</span></span>
          </div>
        </div>
        <div className="an-header-center">
          <div className="an-title-glow">PACKETPLAY ANALYTICS</div>
          <div className="an-subtitle">MONITOR &nbsp;·&nbsp; ANALYZE &nbsp;·&nbsp; TRACE &nbsp;·&nbsp; RESOLVE</div>
        </div>
        <div className="an-header-right">
          <div className="an-time-row">
            <span className="an-clock-icon">◷</span>
            <span className="an-time-display">{now.toLocaleTimeString("en-GB")} UTC<br/><small>{now.toLocaleDateString("en-GB")}</small></span>
          </div>
          <div className="an-controls">
            <select className="an-select" value={timeRange} onChange={e=>setTimeRange(e.target.value)}>
              <option>Last 15 minutes</option><option>Last 1 hour</option><option>Last 24 hours</option>
            </select>
            <div className="an-refresh-toggle">
              <span className="an-label">AUTO-REFRESH</span>
              <button className={`an-toggle ${autoRefresh?"on":"off"}`} onClick={()=>setAutoRefresh(r=>!r)}>
                <span className="an-dot"/>{autoRefresh?"ON":"OFF"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── MAIN 3-COL ── */}
      <div className="an-main">
        {/* LEFT */}
        <div className="an-left">
          <div className="an-panel">
            <div className="an-panel-head">◉ TRACE SUMMARY</div>
            <div className="an-summary-grid">
              <div><span className="an-label">DEVICES</span><span className="an-val">{deviceCount}</span></div>
              <div><span className="an-label">HOPS</span><span className="an-val">{summary.hops}</span></div>
              <div><span className="an-label">ERRORS</span><span className="an-val an-error-val">{summary.errors}</span></div>
              <div><span className="an-label">DURATION</span><span className="an-val">{summary.duration}</span></div>
            </div>
            <div className="an-donut-inline">
              <svg viewBox="0 0 100 100" className="an-donut-sm">
                <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(0,212,255,.07)" strokeWidth={sw}/>
                <g transform={`rotate(-90 ${cx} ${cy})`}>
                  {donutSlices.map((s,i)=>(
                    <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={s.color} strokeWidth={sw}
                      strokeDasharray={`${s.dash} ${circ}`} strokeDashoffset={s.offset}/>
                  ))}
                </g>
                <text x={cx} y={cy-5} className="an-donut-pct" textAnchor="middle" dominantBaseline="middle">{summary.errorRate}%</text>
                <text x={cx} y={cy+10} className="an-donut-sub" textAnchor="middle" dominantBaseline="middle">ERROR RATE</text>
              </svg>
              <div className="an-donut-change"><span className="an-err-delta">{erDelta>=0?`↑ ${erDelta}`:`↓ ${Math.abs(erDelta)}`}%</span> vs 15m ago</div>
            </div>
          </div>
          <div className="an-panel an-chart-panel">
            <div className="an-panel-head">ERROR RATE (15M)</div>
            <div className="an-chart-label"><span className="an-err-pct">{summary.errorRate}%</span></div>
            <MiniChart data={erSeries} color="#ff3b5c" areaColor="rgba(255,59,92,.14)"/>
            <div className="an-chart-ticks">{ticks.map((t,i)=><span key={i}>{t}</span>)}</div>
          </div>
          <div className="an-panel an-chart-panel">
            <div className="an-panel-head">LATENCY (P99)<span className={`an-change ${latDelta>=0?"up":""}`} style={latDelta<0?{color:"#00ff88"}:{}}>{latDelta>=0?"↑":"↓"} {Math.abs(latDelta)}% vs 15m ago</span></div>
            <div className="an-chart-label"><span className="an-cyan-val">{latSeries[latSeries.length-1]??0}s</span></div>
            <MiniChart data={latSeries} color="#00d4ff" areaColor="rgba(0,212,255,.1)"/>
            <div className="an-chart-ticks">{ticks.map((t,i)=><span key={i}>{t}</span>)}</div>
          </div>
          <div className="an-panel an-chart-panel">
            <div className="an-panel-head">THROUGHPUT (RPS)<span className={`an-change`} style={{color:tpDelta>=0?"#ff3b5c":"#00ff88"}}>{tpDelta>=0?"↑":"↓"} {Math.abs(tpDelta)}% vs 15m ago</span></div>
            <div className="an-chart-label"><span className="an-cyan-val">{tpSeries[tpSeries.length-1]??0}</span></div>
            <BarSpark data={tpSeries} color="#00d4ff"/>
            <div className="an-chart-ticks">{ticks.map((t,i)=><span key={i}>{t}</span>)}</div>
          </div>
        </div>

        {/* CENTER */}
        <div className="an-center">
          <div className="an-panel an-waterfall-panel">
            <div className="an-panel-head">
              ◈ PACKET JOURNEY WATERFALL
              <span className="an-span-count">{wfRows.length} HOPS</span>
              <div className="an-wf-controls">
                <span className="an-wf-pill">VIEW Waterfall</span>
                <span className="an-wf-pill">GROUP BY Device</span>
                <span className="an-wf-pill">TIMELINE Auto</span>
              </div>
            </div>
            <div className="an-wf-cols">
              <span>DEVICE / OPERATION</span>
              <div className="an-wf-timeline-header">
                {Array.from({length:6},(_,i)=>{const ms=Math.round((totalSpan/5)*i);return <span key={i}>{ms>=1000?`${(ms/1000).toFixed(1)}s`:`${ms}ms`}</span>;})}
              </div>
            </div>
            {wfRows.length===0&&<div style={{padding:"24px",color:"rgba(0,212,255,.35)",fontSize:"11px",textAlign:"center"}}>No traces yet — go to the lab and trace a packet.</div>}
            <div className="an-waterfall">
              {wfRows.map((row,i)=>{
                const left=(row.d/totalSpan)*100;
                const width=Math.max((row.len/totalSpan)*100,0.5);
                return(
                  <div key={i} className={`an-wf-row ${row.s}`}>
                    <div className="an-wf-info">
                      <span className="an-wf-name">{row.name}</span>
                      <span className="an-wf-op">{row.op}</span>
                      <span className="an-wf-region">{row.region}</span>
                    </div>
                    <div className="an-wf-bar-track">
                      <div className="an-wf-bar" style={{marginLeft:`${left}%`,width:`${width}%`}}>
                        <span className="an-wf-ms">{row.len}ms</span>
                      </div>
                      {row.s==="error"&&<span className="an-wf-err-mark" style={{left:`${left+width}%`}}>⚠</span>}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="an-wf-legend">
              <span className="an-leg success">■ Successful</span>
              <span className="an-leg slow">■ Slow (p95)</span>
              <span className="an-leg error">■ Error</span>
              <span className="an-leg critical">— Critical Path</span>
            </div>
          </div>
        </div>

        {/* RIGHT */}
        <div className="an-right">
          {closedPanels.has("map")
            ?<div className="an-panel an-panel-collapsed" onClick={()=>openPanel("map")}><div className="an-panel-head" style={{marginBottom:0,borderBottom:"none",cursor:"pointer"}}>◉ NETWORK TOPOLOGY MAP<span style={{marginLeft:"auto",color:"#00d4ff"}}>+ expand</span></div></div>
            :<div className="an-panel">
              <div className="an-panel-head">◉ NETWORK TOPOLOGY MAP <span className="an-close" onClick={()=>closePanel("map")}>✕</span></div>
              <TopologyMap topology={topology}/>
            </div>}
          {closedPanels.has("errors")
            ?<div className="an-panel an-panel-collapsed" onClick={()=>openPanel("errors")}><div className="an-panel-head" style={{marginBottom:0,borderBottom:"none",cursor:"pointer"}}>ERRORS BY TYPE<span style={{marginLeft:"auto",color:"#00d4ff"}}>+ expand</span></div></div>
            :<div className="an-panel">
              <div className="an-panel-head">ERRORS BY TYPE <span className="an-close" onClick={()=>closePanel("errors")}>✕</span></div>
              <div className="an-errors-row">
                <ErrDonut types={errTypes} cx={cx} cy={cy} r={r} sw={sw} circ={circ}/>
                <div className="an-errors-list">
                  {errTypes.map(e=>(
                    <div key={e.type} className="an-err-row">
                      <span className="an-err-dot-c" style={{background:e.color}}/>
                      <span className="an-err-name">{e.type}</span>
                      <span className="an-err-count">{e.count}</span>
                      <span className="an-err-pct2">({e.pct}%)</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>}
          {closedPanels.has("loss")
            ?<div className="an-panel an-panel-collapsed" onClick={()=>openPanel("loss")}><div className="an-panel-head" style={{marginBottom:0,borderBottom:"none",cursor:"pointer"}}>PACKET LOSS BY SEGMENT<span style={{marginLeft:"auto",color:"#00d4ff"}}>+ expand</span></div></div>
            :<div className="an-panel">
              <div className="an-panel-head">PACKET LOSS BY SEGMENT <span className="an-close" onClick={()=>closePanel("loss")}>✕</span></div>
              <div className="an-region-chart">
                <div className="an-rbc-axis"><span>{segMax}%</span><span>{(segMax*0.67)|0}%</span><span>{(segMax*0.33)|0}%</span><span>0%</span></div>
                <div className="an-rbc-bars">
                  {errSegs.map(rg=>(
                    <div key={rg.region} className="an-rbc-col">
                      <div className="an-rbc-bar" style={{height:`${Math.min(100,(rg.rate/segMax)*100)}%`,background:rg.rate>segMax*0.67?"#ff3b5c":rg.rate>segMax*0.33?"#ffa500":"#00d4ff"}}>
                        <span className="an-rbc-val">{rg.rate}%</span>
                      </div>
                      <span className="an-rbc-label">{rg.region}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>}
        </div>
      </div>

      {/* ── BOTTOM ROW ── */}
      <div className="an-bottom">
        <div className="an-panel">
          <div className="an-panel-head">TOP DEVICES BY ERROR RATE</div>
          <div className="an-td-cols"><span>DEVICE</span><span>ERROR RATE</span></div>
          {topDev.length===0&&<div style={{color:"rgba(0,212,255,.35)",fontSize:"10px",padding:"8px 0"}}>No trace data yet.</div>}
          {topDev.map(d=>(
            <div key={d.name} className="an-td-row">
              <span className="an-td-name">{d.name}</span>
              <div className="an-td-bar-wrap"><div className="an-td-bar" style={{width:`${(d.rate/35)*100}%`,background:d.color}}/></div>
              <span className="an-td-rate">{d.rate}%</span>
            </div>
          ))}
        </div>
        <div className="an-panel">
          <div className="an-panel-head">
            HOP DETAILS
            <div className="an-tabs">
              {tabDefs.map(([key,label])=>(
                <span key={key} className={`an-tab ${activeTab===key?"active":""}`} onClick={()=>setActiveTab(key)}>{label}</span>
              ))}
            </div>
          </div>
          {detailHop ? <>
          {activeTab==="OVERVIEW"&&<>
          <div className="an-hop-title">
            <span className="an-hop-svc">◈ {detailHop.name}</span>
            <span className="an-hop-op">→ {detailHop.op}</span>
            <span className="an-error-badge" style={detailHop.s==="success"||detailHop.status==="success"?{color:"#00ff88",borderColor:"rgba(0,255,136,.4)",background:"rgba(0,255,136,.08)"}:{}}>{(detailHop.s??detailHop.status??"—").toUpperCase()}</span>
          </div>
          <div className="an-hop-meta">
            <div>
              <div className="an-hop-row"><span>DEVICE</span><span>{detailHop.name}</span></div>
              <div className="an-hop-row"><span>OPERATION</span><span>{detailHop.op}</span></div>
              <div className="an-hop-row"><span>START OFFSET</span><span>{detailHop.delay??detailHop.d??0}ms</span></div>
              <div className="an-hop-row"><span>DURATION</span><span style={{color:"#00d4ff"}}>{detailHop.duration??`${detailHop.len}ms`}</span></div>
              <div className="an-hop-row"><span>STATUS CODE</span><span style={{color:(detailHop.s??detailHop.status)==="error"?"#ff3b5c":"#00ff88"}}>{(detailHop.s??detailHop.status)==="error"?500:200}</span></div>
              {(detailHop.s??detailHop.status)==="error"&&<div className="an-hop-row"><span>ERROR</span><span style={{color:"#ff3b5c"}}>{detailHop.error??"High latency / no response"}</span></div>}
            </div>
            <div>
              <div className="an-tags-head">TAGS</div>
              <div className="an-tag-row"><span>net.protocol</span><span>TCP/IP</span></div>
              <div className="an-tag-row"><span>device.type</span><span>{detailHop.type??"unknown"}</span></div>
              <div className="an-tag-row"><span>hop.status</span><span>{detailHop.s??detailHop.status}</span></div>
              <div className="an-tag-row"><span>component</span><span>{detailHop.name}</span></div>
              <div className="an-tag-row"><span>duration.ms</span><span>{detailHop.len??detailHop.durationMs??0}</span></div>
              <button className="an-btn-view" onClick={()=>setShowLogs(v=>!v)}>{showLogs?"HIDE LOGS ↑":"VIEW LOGS ↓"}</button>
              {showLogs&&<div style={{marginTop:"10px",borderTop:"1px solid rgba(0,212,255,.1)",paddingTop:"8px",maxHeight:"120px",overflowY:"auto"}}>
                {wfRows.map((row,i)=><div key={i} style={{fontFamily:"monospace",fontSize:"9px",color:row.s==="error"?"#ff3b5c":row.s==="slow"?"#ffa500":"rgba(0,212,255,.55)",lineHeight:"1.7",whiteSpace:"nowrap"}}>T+{row.d}ms [{(row.s??"ok").toUpperCase()}] {row.name} → {row.op}</div>)}
              </div>}
            </div>
          </div>
          </>}
          {activeTab==="TAGS"&&<div style={{overflowY:"auto",maxHeight:"200px"}}>
            {wfRows.map((row,i)=><div key={i} style={{borderBottom:"1px solid rgba(0,212,255,.05)",paddingBottom:"6px",marginBottom:"6px"}}>
              <div className="an-tag-row" style={{color:"rgba(0,212,255,.5)",marginBottom:"2px"}}><span style={{fontWeight:600}}>{row.name}</span></div>
              <div className="an-tag-row"><span>operation</span><span>{row.op}</span></div>
              <div className="an-tag-row"><span>delay</span><span>{row.d}ms</span></div>
              <div className="an-tag-row"><span>duration</span><span>{row.len}ms</span></div>
              <div className="an-tag-row"><span>status</span><span style={{color:row.s==="error"?"#ff3b5c":row.s==="slow"?"#ffa500":"#00ff88"}}>{row.s}</span></div>
            </div>)}
          </div>}
          {activeTab==="LOGS"&&<div style={{overflowY:"auto",maxHeight:"200px"}}>
            {wfRows.map((row,i)=><div key={i} style={{fontFamily:"monospace",fontSize:"9px",color:row.s==="error"?"#ff3b5c":row.s==="slow"?"#ffa500":"rgba(0,212,255,.55)",lineHeight:"1.9",whiteSpace:"nowrap"}}>T+{row.d}ms [{(row.s??"ok").toUpperCase().padEnd(7)}] {row.name} → {row.op}</div>)}
          </div>}
          {activeTab==="EVENTS"&&<div style={{fontSize:"11px"}}>
            {[
              {t:"Trace initiated",c:"#00d4ff"},
              {t:`Path computed via BFS (${wfRows.length} hops)`,c:"#00d4ff"},
              {t:`Trace ${wfRows.some(r=>r.s==="error")?"completed with errors":status==="OK"?"completed successfully":"completed"}`,c:wfRows.some(r=>r.s==="error")?"#ff3b5c":"#00ff88"},
            ].map((ev,i)=><div key={i} className="an-hop-row" style={{marginBottom:"8px"}}><span style={{color:"rgba(0,212,255,.4)",minWidth:"20px",fontFamily:"monospace"}}>{i+1}.</span><span style={{color:ev.c}}>{ev.t}</span></div>)}
          </div>}
          </> : <div style={{padding:"16px",color:"rgba(0,212,255,.35)",fontSize:"10px"}}>No trace data — run a packet trace in the lab.</div>}
        </div>
        <div className="an-panel">
          <div className="an-panel-head">ROUTE CORRELATION PATH</div>
          <div className="an-rp-flow">
            {corrPath.map((node,i)=>(
              <React.Fragment key={node.id}>
                <div className={`an-rp-node ${i===errNodeIdx?"an-rp-active":""}`}>
                  <div className="an-rp-name">{node.name}</div>
                  <div className="an-rp-region">{node.region}</div>
                  <span className="an-label">Correlation ID</span>
                  <div className="an-mono-sm">{node.id}</div>
                </div>
                {i<corrPath.length-1&&<span className="an-rp-arrow">→</span>}
              </React.Fragment>
            ))}
          </div>
          <div className="an-full-chain">
            <span className="an-label">FULL CORRELATION ID CHAIN</span>
            <div className="an-chain-row">
              {corrPath.map((n,i)=>(
                <React.Fragment key={n.id}>
                  <span className="an-chain-id">{n.id}</span>
                  {i<corrPath.length-1&&<span className="an-chain-arrow">›</span>}
                </React.Fragment>
              ))}
              <button className="an-copy-btn" onClick={()=>{navigator.clipboard?.writeText(corrPath.map(n=>n.id).join(" › "));setCopied(true);setTimeout(()=>setCopied(false),1800);}}>{copied?"✓":"⧉"}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ErrDonut({types,cx,cy,r,sw,circ}){
  let acc=0;
  const slices=types.map(e=>{const dash=e.pct/100*circ;const s={...e,dash,offset:-acc};acc+=dash;return s});
  const total=types.reduce((s,e)=>s+e.count,0);
  return(
    <svg viewBox="0 0 100 100" className="an-donut-errors">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(0,212,255,.05)" strokeWidth={sw}/>
      <g transform={`rotate(-90 ${cx} ${cy})`}>
        {slices.map((s,i)=>(
          <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={s.color} strokeWidth={sw}
            strokeDasharray={`${s.dash} ${circ}`} strokeDashoffset={s.offset}/>
        ))}
      </g>
      <text x={cx} y={cy-5} className="an-donut-total" textAnchor="middle" dominantBaseline="middle">{total}</text>
      <text x={cx} y={cy+10} className="an-donut-sub" textAnchor="middle" dominantBaseline="middle">TOTAL</text>
    </svg>
  );
}

function MiniChart({data,color,areaColor,h=52}){
  const w=200;
  const mn=Math.min(...data),mx=Math.max(...data),rng=mx-mn||1;
  const pts=data.map((v,i)=>({x:(i/(data.length-1))*w,y:h-4-((v-mn)/rng)*(h-10)}));
  const line=pts.map((p,i)=>`${i?"L":"M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area=`${line} L${w},${h} L0,${h} Z`;
  const last=pts[pts.length-1];
  return(
    <svg className="an-mini-chart" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <path d={area} fill={areaColor}/>
      <path d={line} fill="none" stroke={color} strokeWidth="1.5"/>
      <circle cx={last.x} cy={last.y} r="3" fill={color}/>
    </svg>
  );
}

function BarSpark({data,color,h=52}){
  const w=200,max=Math.max(...data),bw=w/data.length-2;
  return(
    <svg className="an-mini-chart" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      {data.map((v,i)=>{
        const bh=(v/max)*(h-6);
        return <rect key={i} x={i*(w/data.length)+1} y={h-bh-3} width={bw} height={bh} fill={color} opacity="0.65"/>;
      })}
    </svg>
  );
}

function TopologyMap({topology}){
  const devices=topology?.devices??DEMO_DEVS;
  const links=topology?.links??DEMO_LINKS;
  const typeColor={pc:"#00d4ff",router:"#ffa500",server:"#00ff88"};
  const vw=200,vh=130;
  const xs=devices.map(d=>d.x),ys=devices.map(d=>d.y);
  const mnX=Math.min(...xs),mxX=Math.max(...xs),mxY=Math.max(...ys),mnY=Math.min(...ys);
  const rX=mxX-mnX||1,rY=mxY-mnY||1;
  const nx=d=>((d.x-mnX)/rX)*(vw-40)+20;
  const ny=d=>((d.y-mnY)/rY)*(vh-30)+15;
  return(
    <svg className="an-map-svg" viewBox={`0 0 ${vw} ${vh}`}>
      {[0.33,0.66].map(f=>(
        <React.Fragment key={f}>
          <line x1={0} y1={vh*f} x2={vw} y2={vh*f} stroke="rgba(0,212,255,.05)" strokeWidth="0.5"/>
          <line x1={vw*f} y1={0} x2={vw*f} y2={vh} stroke="rgba(0,212,255,.05)" strokeWidth="0.5"/>
        </React.Fragment>
      ))}
      {links.map(([a,b],i)=>{
        const A=devices.find(d=>d.id===a),B=devices.find(d=>d.id===b);
        return A&&B?<line key={i} x1={nx(A)} y1={ny(A)} x2={nx(B)} y2={ny(B)} stroke="rgba(0,212,255,.28)" strokeWidth="0.8"/>:null;
      })}
      {devices.map(d=>{
        const c=typeColor[d.type]||"#00d4ff";
        return(
          <g key={d.id}>
            <circle cx={nx(d)} cy={ny(d)} r={9} fill="none" stroke={c} strokeWidth="0.5" opacity="0.35"/>
            <circle cx={nx(d)} cy={ny(d)} r={5} fill={c} opacity="0.9"/>
            <text x={nx(d)} y={ny(d)+14} className="an-map-label" textAnchor="middle">{d.name}</text>
          </g>
        );
      })}
      <text x={vw*0.12} y={vh-4} className="an-map-region">us-east-1</text>
      <text x={vw*0.62} y={vh-4} className="an-map-region">eu-west-1</text>
    </svg>
  );
}
