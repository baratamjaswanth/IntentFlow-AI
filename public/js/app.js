const $=s=>document.querySelector(s);let ME=null,TK=localStorage.getItem('if_tk'),signup=false;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n);
function applyTheme(theme){document.documentElement.dataset.theme=theme==='light'?'light':'dark'}
function toast(m,bad){const t=document.createElement('div');t.className='toast';t.style.borderColor=bad?'var(--bad)':'var(--ok)';t.textContent=m;$('#toast').append(t);setTimeout(()=>t.remove(),3800)}
async function api(u,o={}){const r=await fetch('/api/'+u,{method:o.method||'GET',headers:{'Content-Type':'application/json',Authorization:'Bearer '+TK},body:o.body?JSON.stringify(o.body):undefined});
  const j=await r.json().catch(()=>({}));if(r.status===401&&TK){logout()}return {ok:r.ok,status:r.status,d:j}}
function setMode(s){signup=s;$('#nm').hidden=!s;$('#go').textContent=s?'Create account':'Log in';$('#at').textContent=s?'Create your workspace':'Welcome back';$('#sw').textContent=s?'I already have an account':'Create an account'}
$('#sw').onclick=e=>{e.preventDefault();setMode(!signup)};if(location.search.includes('signup')){setMode(true);$('#email').value='';$('#pw').value=''}
$('#go').onclick=async()=>{const body={email:$('#email').value,password:$('#pw').value,name:$('#name').value,org:$('#org').value};
  const r=await fetch('/api/'+(signup?'register':'login'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json();
  if(!r.ok)return toast(j.error,1);TK=j.token;localStorage.setItem('if_tk',TK);boot()};
function logout(){api('logout',{method:'POST'});localStorage.removeItem('if_tk');TK=null;$('#app').hidden=true;$('#auth').hidden=false}
$('#out').onclick=logout;
async function boot(){if(!TK)return;const r=await api('me');if(!r.ok)return;ME=r.d;$('#auth').hidden=true;$('#app').hidden=false;
  const pref=await api('settings');if(pref.ok)applyTheme(pref.d.theme);
  $('#who').innerHTML=esc(ME.user.name)+'<br><span class="tag t-OK">'+ME.user.role+'</span> · '+esc(ME.org.name);go('dash')}
document.querySelectorAll('.side a[data-v]').forEach(a=>a.onclick=()=>go(a.dataset.v));
let viewTimer=null;
function go(v){if(viewTimer){clearInterval(viewTimer);viewTimer=null}document.querySelectorAll('.side a[data-v]').forEach(a=>a.classList.toggle('on',a.dataset.v===v));({dash,work,builder,approvals,settings,hist,team,bill,rep,data,monitor})[v]()}
const tag=s=>'<span class="tag t-'+s+'">'+s+'</span>',when=t=>new Date(t).toLocaleString();
async function dash(){const [dr,ir,sr,mr]=await Promise.all([api('dashboard'),api('ai/insights'),api('ai/summary'),api('ai/monitor')]);
  if(!dr.ok||!ir.ok||!sr.ok||!mr.ok)return toast(dr.d.error||ir.d.error||sr.d.error||mr.d.error||'Could not load dashboard',1);
  const d=dr.d,insights=ir.d,summary=sr.d,active=mr.d.filter(e=>e.status==='RUNNING'),pct=Math.min(100,d.usage.used/d.usage.limit*100);
  $('#view').innerHTML=`<h2>Dashboard</h2><p class="sub">Overview of your workflow activity</p><div class="grid mb">
  <div class="card"><div class="stat">${d.total}</div><p>Total workflows</p></div><div class="card"><div class="stat" style="color:var(--ok)">${d.success}</div><p>Successful</p></div>
  <div class="card"><div class="stat" style="color:var(--bad)">${d.failed}</div><p>Failed</p></div><div class="card"><div class="stat" style="color:var(--warn)">${d.denied}</div><p>Blocked by permissions</p></div>
  <div class="card"><div class="stat grad">${d.minutesSaved}m</div><p>Time saved</p></div></div>
  <div class="grid mb">${[['Failed today',d.snap.todayFailed+' / '+d.snap.todayCount,'var(--bad)'],['Revenue today',money(d.snap.todayRevenue),'var(--ok)'],['Failure rate',d.snap.failRate+'%','var(--warn)'],['Inactive 90d',d.snap.inactive,'var(--tx)'],['Low stock',d.snap.lowStock,'var(--tx)']].map(x=>`<div class="card"><div class="stat" style="color:${x[2]}">${x[1]}</div><p>${x[0]}</p></div>`).join('')}</div>
  <div class="card mb"><h3>Execution analytics</h3><div class="bars">${[['Successful',d.success,'var(--ok)'],['Failed',d.failed,'var(--bad)'],['Permission blocked',d.denied,'var(--warn)']].map(x=>`<div class="barrow"><span>${x[0]}</span><i><b style="width:${d.total?Math.max(3,x[1]/d.total*100):0}%;background:${x[2]}"></b></i><strong>${x[1]}</strong></div>`).join('')}</div><p class="sub" style="text-align:left;margin:12px 0 0">Pending approvals: ${d.pendingApprovals}</p></div>
  <div class="grid mb"><div class="card"><h3>AI revenue forecast</h3><p>Next 7 days: <b>${money(insights.forecast.total)}</b> · trend ${esc(insights.forecast.direction)}</p><p class="sub" style="text-align:left;margin:8px 0 0">Linear projection from the last ${insights.periodDays} days of successful payments.</p></div>
  <div class="card"><h3>Unusual activity</h3><p>${insights.anomalies.length?insights.anomalies.map(a=>esc(a.date)+': '+a.failedPayments+' failed payments (baseline '+a.baseline+')').join('<br>'):'No unusual daily failure spikes detected.'}
  ${insights.unusualTransactions.length?'<br>'+insights.unusualTransactions.map(a=>'Payment '+esc(a.id)+': '+money(a.amount)+' ('+esc(a.status)+')').join('<br>'):'<br>No high-value transaction outliers detected.'}</p></div></div>
  <div class="grid mb"><div class="card"><h3>Recommended actions</h3>${insights.recommendations.map(x=>`<p>${esc(x.title)} · ${esc(x.reason)} <button class="btn sm" data-ai-command="${esc(x.command)}">Open</button></p>`).join('')}</div>
  <div class="card"><h3>Today’s AI activity summary</h3><p>${summary.success} succeeded · ${summary.failed} failed · ${summary.denied} blocked · ${summary.pendingApprovals} approvals pending</p>${summary.recent.length?`<p class="sub" style="text-align:left;margin:8px 0 0">${summary.recent.slice(0,3).map(e=>esc(e.text)+' — '+esc(e.status)).join('<br>')}</p>`:'<p class="sub" style="text-align:left;margin:8px 0 0">No workflows run today.</p>'}</div></div>
  ${active.length?`<div class="card mb"><h3>Live workflow monitor</h3>${active.map(e=>`<p>${esc(e.text)} · ${e.progress.completed}/${e.progress.total} steps · ${esc(e.progress.currentAction||'starting')}</p>`).join('')}</div>`:''}
  <div class="card mb"><b>Plan usage</b> <span class="sub">${d.usage.used} / ${d.usage.limit} this month</span><div class="bar"><i style="width:${pct}%"></i></div></div>
  <div class="card mb"><h3>Quick task</h3><div class="row"><input id="q" placeholder="Find all failed payments today" style="flex:1;min-width:220px"><button class="btn p" id="qg">Plan it →</button></div></div>
  <div class="card"><h3>Recent activity</h3>${d.recent.length?`<div class="scroll"><table><tr><th>Request</th><th>User</th><th>When</th><th>Status</th></tr>${d.recent.map(e=>`<tr><td>${esc(e.text)}</td><td>${esc(e.userName)}</td><td>${when(e.ts)}</td><td>${tag(e.status)}</td></tr>`).join('')}</table></div>`:'<p class="sub">No workflows yet. Run your first one!</p>'}</div>`;
  $('#qg').onclick=()=>{const v=$('#q').value;go('work');if(v){$('#in').value=v;plan()}};
  document.querySelectorAll('[data-ai-command]').forEach(b=>b.onclick=()=>{const command=b.dataset.aiCommand;go('work');$('#in').value=command;plan()})}
let PLAN=null;
function work(){PLAN=null;$('#view').innerHTML=`<h2>AI Command Center</h2><p class="sub">Type or speak a request, attach a report for analysis, and monitor the approved workflow.</p>
  <div class="card mb"><label>Command language</label><div class="row"><select id="language" style="max-width:180px"><option value="auto">Auto-detect</option><option value="en">English</option><option value="te">Telugu</option><option value="hi">Hindi</option></select><button class="btn" id="voiceCommand">🎙 Speak command</button></div>
  <textarea id="in" rows="2" placeholder="e.g. Generate today's sales report"></textarea>
  <div class="row"><button class="btn p" id="pl">Understand &amp; plan</button>${['Find failed payments today','Generate last month sales report','Compare sales across three months','Find customers who have not purchased in 90 days','Compare my top products','Show top customers by spend','Sync failed payments with the gateway'].map(x=>`<button class="btn sm ex">${x}</button>`).join('')}</div></div>
  <div class="card mb"><h3>AI document analyzer</h3><p class="sub" style="text-align:left;margin:6px 0 12px">Analyze PDF, XLSX, CSV or TSV locally on this server (maximum 4 MB). Files are not retained.</p>
  <input id="docFile" type="file" accept=".pdf,.xlsx,.csv,.tsv"><input id="docQuestion" placeholder="Ask a question about the document (e.g. which product has the highest sales?)"><button class="btn" id="analyzeDoc">Analyze document</button><div id="docResult"></div></div><div id="out2"></div>`;
  $('#pl').onclick=plan;$('#voiceCommand').onclick=()=>startVoice('#in','#language',plan);
  $('#analyzeDoc').onclick=analyzeUpload;
  document.querySelectorAll('.ex').forEach(b=>b.onclick=()=>{$('#in').value=b.textContent;plan()})}
function startVoice(inputSelector,languageSelector,onResult){
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Recognition)return toast('Voice recognition is not available in this browser. You can type the command instead.',1);
  const recognition=new Recognition(),language=$(languageSelector)?.value||'auto';
  recognition.lang=({te:'te-IN',hi:'hi-IN',en:'en-IN'})[language]||'en-IN';recognition.interimResults=false;recognition.maxAlternatives=1;
  recognition.onresult=event=>{const transcript=event.results[0][0].transcript;$(inputSelector).value=transcript;if(onResult)onResult()};
  recognition.onerror=event=>toast('Voice recognition failed: '+event.error,1);recognition.start();toast('Listening…')
}
async function analyzeUpload(){
  const file=$('#docFile').files[0];if(!file)return toast('Choose a PDF, XLSX, CSV or TSV file first',1);
  if(file.size>4*1024*1024)return toast('Documents must be 4 MB or smaller',1);
  $('#docResult').innerHTML='<p class="sub">Analyzing document locally…</p>';
  const bytes=new Uint8Array(await file.arrayBuffer());let binary='';
  for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000));
  const result=await api('documents/analyze',{method:'POST',body:{fileName:file.name,data:btoa(binary),question:$('#docQuestion').value}});
  if(!result.ok){$('#docResult').innerHTML='';return toast(result.d.error||'Document analysis failed',1)}
  const report=result.d.report;
  $('#docResult').innerHTML=`<div class="card mb"><h3>${esc(report.title)}</h3><p>${esc(report.summary)}</p>${result.d.answer?`<p><b>Answer:</b> ${esc(result.d.answer)}</p>`:''}
  ${result.d.statistics.length?`<div class="scroll"><table><tr><th>Numeric field</th><th>Count</th><th>Total</th><th>Average</th><th>Min</th><th>Max</th></tr>${result.d.statistics.map(s=>`<tr><td>${esc(s.column)}</td><td>${s.count}</td><td>${money(s.sum)}</td><td>${money(s.average)}</td><td>${money(s.min)}</td><td>${money(s.max)}</td></tr>`).join('')}</table></div>`:''}${rpt(report)}</div>`;
}
async function plan(){const text=$('#in').value.trim();if(!text)return toast('Type a request first',1);$('#out2').innerHTML='<div class="card">Understanding your request…</div>';
  const r=await api('intent',{method:'POST',body:{text,language:$('#language').value}});if(!r.ok)return toast(r.d.error,1);
  if(r.d.clarify){$('#out2').innerHTML=`<div class="card"><h3 class="warn">I need clarification</h3><p class="sub" style="text-align:left">${esc(r.d.clarify)}</p></div>`;return}
  PLAN=r.d;renderPlan()}
function renderPlan(){const blocked=PLAN.blocked.length;
  $('#out2').innerHTML=`<div class="card"><div class="row"><h3>${esc(PLAN.title)}</h3><span class="tag t-OK">intent: ${PLAN.intent}</span></div>
  <p class="sub" style="text-align:left;margin:8px 0">Parameters: ${Object.entries(PLAN.params).map(([k,v])=>`<b>${k}</b>=${esc(v)}`).join(' · ')}</p>
  <div class="flow" id="flow">${PLAN.steps.map((s,i)=>(i?'<span class="arrow">→</span>':'')+`<div class="node" id="n${i}"><b>${i+1}. ${esc(s.action)}</b><br><small>${esc(s.description)}<br>${esc(s.reason||'')}</small></div>`).join('')}</div>
  <p class="sub" style="text-align:left">Planner: ${PLAN.planner==='gemini'?'Gemini function call, validated against approved actions':'built-in rules'} · Every action is checked against permissions and verified after execution.</p>
  <p>${blocked?`<span class="tag t-DENIED">Permission: blocked for your role (${PLAN.blocked.join(', ')})</span>`:'<span class="tag t-OK">Permission: all steps allowed</span>'}</p><br>
  <p class="sub" style="text-align:left">${PLAN.outputFormat==='pdf'?'PDF output selected; save the completed report as PDF.':''}${PLAN.optimization?esc(PLAN.optimization.summary):''}</p>
  <div class="row"><button class="btn p" id="ex">▶ Execute workflow</button><button class="btn" id="optimizePlan">Optimize steps</button></div>
  <div class="row" style="margin-top:14px"><input id="modify" placeholder="Try: remove successful payments and generate PDF instead"><button class="btn" id="modifyPlan">Update in plain English</button></div></div><div id="res"></div>`;
  $('#ex').onclick=run;$('#modifyPlan').onclick=async()=>{const instruction=$('#modify').value.trim();if(!instruction)return toast('Describe a plan change first',1);
    const r=await api('modify-plan',{method:'POST',body:{planId:PLAN.id,instruction}});if(!r.ok)return toast(r.d.error,1);PLAN=r.d;renderPlan();toast('Workflow plan updated')};
  $('#optimizePlan').onclick=async()=>{const r=await api('optimize-plan',{method:'POST',body:{planId:PLAN.id}});if(!r.ok)return toast(r.d.error,1);PLAN=r.d;renderPlan();toast(PLAN.optimization.summary)}}
async function watchExecution(id,nodes){
  for(let i=0;i<240;i++){
    const r=await api('ai/monitor/'+id);if(!r.ok)throw new Error(r.d.error||'Could not monitor execution');
    const e=r.d;
    e.agents.forEach((agent,index)=>{if(nodes[index]){nodes[index].classList.remove('run','OK','FAILED','DENIED','REPLAYED');if(agent.status==='RUNNING')nodes[index].classList.add('run');else if(agent.status==='SUCCESS'||agent.status==='REPLAYED')nodes[index].classList.add('OK');else if(agent.status==='FAILED'||agent.status==='DENIED')nodes[index].classList.add(agent.status)}});
    $('#res').innerHTML=`<div class="card"><h3>Agent monitor · ${esc(e.status)}</h3><p>${e.progress.completed}/${e.progress.total} steps verified · ${esc(e.progress.currentAction||'Finishing')}</p>${e.agents.map(a=>`<p>${esc(a.name)} — ${tag(a.status)}${a.result?' · '+esc(a.result):''}</p>`).join('')}</div>`;
    if(e.status!=='RUNNING')return e;
    await new Promise(resolve=>setTimeout(resolve,200));
  }
  throw new Error('Execution monitor timed out');
}
async function run(){$('#ex').disabled=true;$('#optimizePlan').disabled=true;const nodes=PLAN.steps.map((_,i)=>$('#n'+i));
  const r=await api('ai/run',{method:'POST',body:{planId:PLAN.id}});
  if(r.status===202&&r.d.approvalRequired){toast('Sent for admin approval');$('#res').innerHTML='<div class="card">This workflow needs an admin approval. Track it in Approvals.</div>';$('#ex').disabled=false;return}
  if(!r.ok){toast(r.d.error,1);$('#ex').disabled=false;$('#optimizePlan').disabled=false;return}
  try{
    const e=await watchExecution(r.d.executionId,nodes);
    toast(e.status==='SUCCESS'?'Workflow completed and verified':'Workflow '+e.status.toLowerCase(),e.status!=='SUCCESS');
    $('#res').innerHTML=`<div class="card" style="margin-top:20px"><h3>Result ${tag(e.status)}</h3>${logTable(e)}
    ${e.advice?`<p class="warn" style="margin-top:12px">💡 Suggested recovery: ${esc(e.advice)}</p>`:''}
    ${e.status==='FAILED'?`<button class="btn" id="recoverRun">Recover from last verified step</button>`:''}
    ${e.report?`<h3 style="margin-top:20px">${esc(e.report.title)}</h3><p class="sub" style="text-align:left">${esc(e.report.summary)}</p>${rpt(e.report)}<br><button class="btn p" onclick="csv('${e.id}')">⬇ Export CSV</button> <button class="btn" onclick="pdf('${e.id}')">Save PDF</button>`:''}</div>`;
    if(e.status==='FAILED')$('#recoverRun').onclick=()=>recoverExecution(e.id);
  }catch(error){toast(error.message,1)}
  $('#ex').disabled=false;$('#optimizePlan').disabled=false;
}
async function recoverExecution(id){
  const r=await api('ai/recover/'+id,{method:'POST',body:{}});if(!r.ok)return toast(r.d.error,1);
  const result=await watchExecution(r.d.executionId,PLAN.steps.map((_,i)=>$('#n'+i)));
  toast(result.status==='SUCCESS'?'Recovery completed and verified':'Recovery '+result.status.toLowerCase(),result.status!=='SUCCESS');
}
const logTable=e=>`<div class="scroll"><table><tr><th>Action</th><th>Status</th><th>Details</th></tr>${e.log.map(l=>`<tr><td>${l.action}</td><td>${tag(l.status)}</td><td>${esc(l.msg)}${l.verified?' · verified':''}</td></tr>`).join('')}</table></div>`;
const rpt=r=>`<div class="scroll"><table><tr>${r.columns.map(c=>`<th>${esc(c)}</th>`).join('')}</tr>${r.rows.slice(0,50).map(x=>`<tr>${x.map((v,i)=>`<td>${esc(/amount|price|spend|revenue/i.test(r.columns[i])&&typeof v==='number'?money(v):v)}</td>`).join('')}</tr>`).join('')}</table></div>`+(r.rows.length>50?`<p class="sub">Showing 50 of ${r.rows.length}. Export CSV for all rows.</p>`:'');
async function csv(id){const r=await fetch('/api/executions/'+id+'/csv',{headers:{Authorization:'Bearer '+TK}});if(!r.ok)return toast((await r.json()).error,1);
  const a=document.createElement('a');a.href=URL.createObjectURL(await r.blob());a.download='report-'+id+'.csv';a.click()}
async function pdf(id){
  const r=await api('executions/'+id);if(!r.ok||!r.d.report)return toast(r.d.error||'No report to print',1);
  const pop=window.open('','_blank');if(!pop)return toast('Allow pop-ups to save the report as PDF',1);
  const report=r.d.report,head=report.columns.map(c=>`<th>${esc(c)}</th>`).join('');
  const rows=report.rows.map(row=>`<tr>${row.map((v,i)=>`<td>${esc(/amount|price|spend|revenue/i.test(report.columns[i])&&typeof v==='number'?money(v):v)}</td>`).join('')}</tr>`).join('');
  pop.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(report.title)}</title><style>body{font:14px Arial,sans-serif;padding:28px;color:#172033}h1{font-size:22px}p{color:#4b5563}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{text-align:left;padding:8px;border:1px solid #d5d9e2}th{background:#f0f3f8}@media print{body{padding:0}}</style></head><body><h1>${esc(report.title)}</h1><p>${esc(report.summary||'')}</p><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></body></html>`);
  pop.document.close();pop.focus();setTimeout(()=>pop.print(),250);
}
async function hist(){const l=(await api('executions')).d;$('#view').innerHTML=`<h2>Execution History</h2><p class="sub">Full audit trail${ME.user.role==='admin'?' for the organization':' of your workflows'}</p>
  <div class="card"><div class="scroll"><table><tr><th>Request</th><th>User</th><th>Date</th><th>Status</th><th></th></tr>${l.map(e=>`<tr><td>${esc(e.text)}</td><td>${esc(e.userName)}</td><td>${when(e.ts)}</td><td>${tag(e.status)}</td><td><button class="btn sm" onclick="detail('${e.id}')">Logs</button>${e.hasReport?` <button class="btn sm" onclick="csv('${e.id}')">CSV</button> <button class="btn sm" onclick="pdf('${e.id}')">PDF</button>`:''}</td></tr>`).join('')||'<tr><td colspan=5>Nothing here yet</td></tr>'}</table></div></div><div id="det"></div>`}
async function detail(id){const e=(await api('executions/'+id)).d;$('#det').innerHTML=`<div class="card" style="margin-top:20px"><h3>${esc(e.text)}</h3>${logTable(e)}${e.advice?`<p class="warn">💡 ${esc(e.advice)}</p>`:''}${e.report?rpt(e.report):''}</div>`;$('#det').scrollIntoView({behavior:'smooth'})}
async function monitor(poll){
  const r=await api('ai/monitor');if(!r.ok)return toast(r.d.error||'Could not load agent monitor',1);
  const executions=r.d,active=executions.filter(e=>e.status==='RUNNING');
  $('#view').innerHTML=`<h2>AI Agent Monitor</h2><p class="sub">Live status, elapsed time, verified steps and recovery options for your workflows.</p>
  ${active.length?`<div class="card mb"><h3>Running now</h3>${active.map(e=>`<p><b>${esc(e.text)}</b> · ${e.progress?.completed||0}/${e.progress?.total||e.agents?.length||0} completed · ${esc(e.progress?.currentAction||'Starting')}</p>${(e.agents||[]).map(a=>`<p>${esc(a.name)} — ${tag(a.status)}${a.result?' · '+esc(a.result):''}</p>`).join('')}</div>`).join('')}`:'<div class="card mb">No workflows are running right now.</div>'}
  <div class="card"><h3>Recent agent runs</h3>${executions.length?executions.map(e=>`<div class="card mb"><div class="row"><b>${esc(e.text)}</b>${tag(e.status)}</div><p class="sub" style="text-align:left;margin:6px 0">${when(e.ts)} · ${e.durationMs||0} ms · ${e.progress?.completed||e.log?.filter(l=>l.verified).length||0}/${e.progress?.total||e.agents?.length||e.log?.length||0} verified steps</p>
  ${(e.agents||e.log||[]).map(a=>`<p>${esc(a.name||a.action)} — ${tag(a.status)}${a.result||a.msg?' · '+esc(a.result||a.msg):''}</p>`).join('')}
  ${e.status==='FAILED'?`<button class="btn sm" data-recover-run="${e.id}">Recover safely</button>`:''}</div>`).join(''):'<p class="sub">No workflow agent runs yet.</p>'}</div>`;
  document.querySelectorAll('[data-recover-run]').forEach(button=>button.onclick=async()=>{const result=await api('ai/recover/'+button.dataset.recoverRun,{method:'POST',body:{}});
    if(!result.ok)return toast(result.d.error,1);toast('Safe recovery started');monitor()});
  if(!poll)viewTimer=setInterval(()=>monitor(true),1500);
}
let WF_ACTIONS=[],WORKFLOWS=[],WORKFLOW_SCHEDULES=[],BUILDER=null;
async function builder(){
  const [wr,ar,sr]=await Promise.all([api('workflows'),api('workflow-actions'),api('schedules')]);
  if(!wr.ok||!ar.ok||!sr.ok)return toast(wr.d.error||ar.d.error||sr.d.error||'Could not load workflow builder',1);
  WORKFLOWS=wr.d;WF_ACTIONS=ar.d;WORKFLOW_SCHEDULES=sr.d;BUILDER={id:null,version:0,name:'',description:'',steps:[],drag:-1};renderBuilder();
}
function renderBuilder(){
  const admin=ME.user.role==='admin',selected=BUILDER.id||'';
  $('#view').innerHTML=`<h2>Visual Workflow Builder</h2><p class="sub">Create reusable workflows from approved actions. Drag steps to reorder; changes are versioned.</p>
  <div class="card mb"><div class="row"><select id="wfSelect" style="flex:1"><option value="">New workflow</option>${WORKFLOWS.map(w=>`<option value="${w.id}" ${selected===w.id?'selected':''}>${esc(w.name)} · v${w.version}</option>`).join('')}</select><button class="btn sm" id="wfVersions" ${!BUILDER.id?'disabled':''}>Versions</button></div>
  <label>Workflow name</label><input id="wfName" value="${esc(BUILDER.name)}" placeholder="e.g. Daily payment review" ${admin?'':'disabled'}>
  <label>Description</label><input id="wfDescription" value="${esc(BUILDER.description)}" placeholder="What this workflow does" ${admin?'':'disabled'}>
  <div class="row"><select id="wfAction" style="flex:1" ${admin?'':'disabled'}>${WF_ACTIONS.map(a=>`<option value="${a.action}">${esc(a.action)} · ${esc(a.description)}</option>`).join('')}</select><button class="btn" id="wfAdd" ${admin?'':'disabled'}>Add step</button></div>
  <div id="wfSteps" class="flow">${BUILDER.steps.map((s,i)=>`<div class="node wf-step" draggable="true" data-index="${i}"><b>${i+1}. ${esc(s.action)}</b><br><small>${esc(WF_ACTIONS.find(a=>a.action===s.action)?.description||'Approved action')}</small><div class="row"><button class="btn sm" data-up="${i}" ${i===0?'disabled':''}>↑</button><button class="btn sm" data-down="${i}" ${i===BUILDER.steps.length-1?'disabled':''}>↓</button><button class="btn sm" data-remove="${i}" ${admin?'':'disabled'}>Remove</button></div></div>`).join('')||'<p class="sub">Add workflow steps to begin.</p>'}</div>
  <div class="row"><button class="btn p" id="wfSave" ${admin?'':'disabled'}>Save workflow</button><button class="btn" id="wfOptimize" ${admin?'':'disabled'}>Optimize steps</button><button class="btn" id="wfRun" ${BUILDER.id?'':'disabled'}>Run workflow</button><button class="btn" id="wfDelete" ${admin&&BUILDER.id?'':'disabled'}>Delete workflow</button><button class="btn" id="wfNew">New</button></div><div id="wfResult"></div></div>
  <div class="card"><h3>One-time schedule</h3><p class="sub" style="text-align:left">Schedule a saved workflow to run once. Sensitive actions still require admin approval.</p><div class="row"><input id="wfAt" type="datetime-local" ${BUILDER.id?'':'disabled'}><button class="btn" id="wfSchedule" ${BUILDER.id?'':'disabled'}>Schedule run</button></div>
  ${WORKFLOW_SCHEDULES.length?`<div class="scroll"><table><tr><th>Workflow</th><th>Run at</th><th>Status</th><th></th></tr>${WORKFLOW_SCHEDULES.map(s=>`<tr><td>${esc(s.workflowName)}</td><td>${when(s.runAt)}</td><td>${tag(s.status)}</td><td>${s.status==='SCHEDULED'?`<button class="btn sm" data-cancel-schedule="${s.id}">Cancel</button>`:''}</td></tr>`).join('')}</table></div>`:'<p class="sub">No scheduled workflows.</p>'}</div>`;
  $('#wfSelect').onchange=()=>loadWorkflow($('#wfSelect').value);
  $('#wfAdd').onclick=()=>{BUILDER.steps.push({action:$('#wfAction').value});renderBuilder()};
  $('#wfNew').onclick=()=>{BUILDER={id:null,version:0,name:'',description:'',steps:[],drag:-1};renderBuilder()};
  const minDate=new Date(Date.now()+60000);minDate.setMinutes(minDate.getMinutes()-minDate.getTimezoneOffset());$('#wfAt').min=minDate.toISOString().slice(0,16);
  $('#wfSave').onclick=saveWorkflow;$('#wfOptimize').onclick=optimizeWorkflowDraft;$('#wfRun').onclick=runSavedWorkflow;$('#wfDelete').onclick=deleteWorkflow;$('#wfVersions').onclick=showWorkflowVersions;$('#wfSchedule').onclick=scheduleWorkflow;
  document.querySelectorAll('[data-cancel-schedule]').forEach(b=>b.onclick=()=>cancelSchedule(b.dataset.cancelSchedule));
  document.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>moveWorkflowStep(+b.dataset.up,-1));
  document.querySelectorAll('[data-down]').forEach(b=>b.onclick=()=>moveWorkflowStep(+b.dataset.down,1));
  document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{BUILDER.steps.splice(+b.dataset.remove,1);renderBuilder()});
  document.querySelectorAll('.wf-step').forEach(el=>{
    el.ondragstart=()=>{BUILDER.drag=+el.dataset.index};
    el.ondragover=e=>e.preventDefault();
    el.ondrop=e=>{e.preventDefault();const to=+el.dataset.index,from=BUILDER.drag;if(from<0||from===to)return;
      const [step]=BUILDER.steps.splice(from,1);BUILDER.steps.splice(to,0,step);BUILDER.drag=-1;renderBuilder()};
  });
}
async function optimizeWorkflowDraft(){
  const r=await api('optimize-workflow',{method:'POST',body:{steps:BUILDER.steps}});
  if(!r.ok)return toast(r.d.error,1);BUILDER.steps=r.d.steps;renderBuilder();toast(r.d.summary)
}
function moveWorkflowStep(i,delta){const j=i+delta;if(j<0||j>=BUILDER.steps.length)return;[BUILDER.steps[i],BUILDER.steps[j]]=[BUILDER.steps[j],BUILDER.steps[i]];renderBuilder()}
async function loadWorkflow(id){
  if(!id){BUILDER={id:null,version:0,name:'',description:'',steps:[],drag:-1};return renderBuilder()}
  const r=await api('workflows/'+id);if(!r.ok)return toast(r.d.error,1);
  const w=r.d;BUILDER={id:w.id,version:w.version,name:w.name,description:w.description,steps:w.steps.map(s=>({action:s.action})),drag:-1};renderBuilder()
}
async function saveWorkflow(){
  const body={name:$('#wfName').value,description:$('#wfDescription').value,steps:BUILDER.steps,version:BUILDER.version};
  const r=await api(BUILDER.id?'workflows/'+BUILDER.id:'workflows',{method:BUILDER.id?'PUT':'POST',body});
  if(!r.ok)return toast(r.d.error,1);
  const w=r.d;BUILDER={id:w.id,version:w.version,name:w.name,description:w.description,steps:w.steps.map(s=>({action:s.action})),drag:-1};
  const list=await api('workflows');if(!list.ok)return toast(list.d.error,1);WORKFLOWS=list.d;renderBuilder();toast('Workflow saved as version '+w.version)
}
async function runSavedWorkflow(){
  const r=await api('workflows/'+BUILDER.id+'/execute',{method:'POST',body:{}});
  if(r.status===202&&r.d.approvalRequired){$('#wfResult').innerHTML='<div class="card">This workflow needs an admin approval. Track it in Approvals.</div>';toast('Sent for admin approval');return}
  if(!r.ok)return toast(r.d.error,1);
  const e=r.d;$('#wfResult').innerHTML=`<div class="card mb"><h3>Execution ${tag(e.status)}</h3>${logTable(e)}${e.report?`<h3>${esc(e.report.title)}</h3><p>${esc(e.report.summary)}</p>${rpt(e.report)}`:''}</div>`;
  toast(e.status==='SUCCESS'?'Workflow completed and verified':'Workflow '+e.status.toLowerCase(),e.status!=='SUCCESS')
}
async function deleteWorkflow(){if(!BUILDER.id||!confirm('Delete this workflow template?'))return;
  const r=await api('workflows/'+BUILDER.id,{method:'DELETE'});if(!r.ok)return toast(r.d.error,1);
  const list=await api('workflows');if(!list.ok)return toast(list.d.error,1);WORKFLOWS=list.d;BUILDER={id:null,version:0,name:'',description:'',steps:[],drag:-1};renderBuilder();toast('Workflow deleted')}
async function scheduleWorkflow(){
  const value=$('#wfAt').value;if(!BUILDER.id||!value)return toast('Choose a workflow and run time',1);
  const r=await api('schedules',{method:'POST',body:{workflowId:BUILDER.id,runAt:new Date(value).toISOString()}});
  if(!r.ok)return toast(r.d.error,1);WORKFLOW_SCHEDULES.unshift(r.d);renderBuilder();toast('Workflow scheduled')
}
async function cancelSchedule(id){
  const r=await api('schedules/'+id,{method:'DELETE'});if(!r.ok)return toast(r.d.error,1);
  WORKFLOW_SCHEDULES=WORKFLOW_SCHEDULES.filter(s=>s.id!==id);renderBuilder();toast('Schedule cancelled')
}
async function showWorkflowVersions(){
  const r=await api('workflows/'+BUILDER.id+'/versions');if(!r.ok)return toast(r.d.error,1);
  $('#wfResult').innerHTML=`<div class="card"><h3>Version history</h3>${r.d.length?r.d.map(v=>`<p>v${v.version} · ${esc(v.name)} · ${when(v.updatedAt)}</p>`).join(''):'<p class="sub">No earlier versions.</p>'}</div>`;
}
async function approvals(){
  if(ME.user.role!=='admin'){$('#view').innerHTML='<h2>Approvals</h2><div class="card">Only workspace admins can review approval requests.</div>';return}
  const r=await api('approvals');if(!r.ok)return toast(r.d.error,1);
  $('#view').innerHTML=`<h2>Workflow approvals</h2><p class="sub">Review workflows that include sensitive, admin-only actions.</p>${r.d.length?r.d.map(a=>`<div class="card mb"><div class="row"><h3>${esc(a.plan.title||a.plan.text)}</h3>${tag(a.status)}</div><p>Requested by ${esc(a.requestedByName)} · ${when(a.createdAt)}</p><p class="sub" style="text-align:left">Steps: ${a.plan.steps.map(s=>esc(s.action)).join(' → ')}</p>${a.status==='PENDING'?`<div class="row"><button class="btn p" data-approve="${a.id}">Approve &amp; run</button><button class="btn" data-reject="${a.id}">Reject</button></div>`:a.executionId?`<p>Execution: ${esc(a.executionId)}</p>`:''}</div>`).join(''):'<div class="card">No approval requests yet.</div>'}`;
  document.querySelectorAll('[data-approve]').forEach(b=>b.onclick=()=>reviewApproval(b.dataset.approve,'approve'));
  document.querySelectorAll('[data-reject]').forEach(b=>b.onclick=()=>reviewApproval(b.dataset.reject,'reject'));
}
async function reviewApproval(id,action){const r=await api('approvals/'+id+'/'+action,{method:'POST',body:{}});if(!r.ok)return toast(r.d.error,1);toast(action==='approve'?'Approval granted; workflow run':'Approval rejected',action!=='approve'&&r.d.approval.status==='REJECTED');approvals()}
async function settings(){
  const [r,mem]=await Promise.all([api('settings'),api('ai/memory')]);if(!r.ok||!mem.ok)return toast(r.d.error||mem.d.error,1);const s=r.d,admin=ME.user.role==='admin';
  $('#view').innerHTML=`<h2>Settings</h2><p class="sub">Profile and workspace preferences</p><div class="card mb"><label>Your name</label><input id="setName" value="${esc(s.profile.name)}"><label>Email</label><input value="${esc(s.profile.email)}" disabled><label>Organization name</label><input id="setOrg" value="${esc(s.org.name)}" ${admin?'':'disabled'}><label>Theme</label><select id="setTheme"><option value="dark" ${s.theme==='dark'?'selected':''}>Dark</option><option value="light" ${s.theme==='light'?'selected':''}>Light</option></select><p class="sub" style="text-align:left">Gemini AI: ${s.geminiEnabled?'enabled on server':'demo planner active'} · API keys are managed with server environment variables.</p><button class="btn p" id="setSave">Save settings</button></div>
  <div class="card"><h3>AI conversation context</h3><p class="sub" style="text-align:left">Your recent prompts and the latest plan are stored for your account only. ${mem.d.messages.length} messages retained (up to 20).</p>${mem.d.activePlan?`<p>Latest plan: ${esc(mem.d.activePlan.title)} · ${esc(mem.d.activePlan.steps.join(' → '))}</p>`:''}<button class="btn" id="clearAiMemory" ${mem.d.messages.length||mem.d.activePlan||mem.d.lastWorkflow?'':'disabled'}>Clear my AI context</button></div>`;
  $('#setSave').onclick=async()=>{const u=await api('settings',{method:'PUT',body:{name:$('#setName').value,orgName:admin?$('#setOrg').value:undefined,theme:$('#setTheme').value}});
    if(!u.ok)return toast(u.d.error,1);ME.user.name=u.d.profile.name;ME.org.name=u.d.org.name;applyTheme(u.d.theme);$('#who').innerHTML=esc(ME.user.name)+'<br><span class="tag t-OK">'+ME.user.role+'</span> · '+esc(ME.org.name);toast('Settings saved')}
  $('#clearAiMemory').onclick=async()=>{if(!confirm('Clear your saved AI conversation context?'))return;
    const cleared=await api('ai/memory',{method:'DELETE'});if(!cleared.ok)return toast(cleared.d.error,1);toast('AI context cleared');settings()}
}
async function team(){const l=(await api('team')).d,adm=ME.user.role==='admin';$('#view').innerHTML=`<h2>Team &amp; Permissions</h2><p class="sub">Admin manages everything · Employee runs workflows · Viewer reads only</p>
  <div class="card mb"><div class="scroll"><table><tr><th>Name</th><th>Email</th><th>Role</th></tr>${l.map(u=>`<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${adm&&u.id!==ME.user.id?`<select onchange="role('${u.id}',this.value)" style="width:140px;margin:0">${['admin','employee','viewer'].map(r=>`<option ${r===u.role?'selected':''}>${r}</option>`).join('')}</select>`:`<span class="tag t-OK">${u.role}</span>`}</td></tr>`).join('')}</table></div></div>
  ${adm?`<div class="card"><h3>Add member</h3><div class="row"><input id="tn" placeholder="Name" style="flex:1"><input id="te" placeholder="Email" style="flex:1"><select id="tr" style="width:140px"><option>employee</option><option>viewer</option><option>admin</option></select><button class="btn p" id="ta">Add</button></div><p class="sub" style="text-align:left">Default password: welcome123</p></div>`:''}`;
  if(adm)$('#ta').onclick=async()=>{const r=await api('team',{method:'POST',body:{name:$('#tn').value,email:$('#te').value,role:$('#tr').value}});r.ok?(toast('Member added'),team()):toast(r.d.error,1)}}
async function role(id,role){const r=await api('team/'+id,{method:'PUT',body:{role}});r.ok?toast('Role updated'):toast(r.d.error,1)}
async function bill(){const m=(await api('me')).d,b=(await api('billing')).d,adm=m.user.role==='admin',P=[['free','Free',0,10],['pro','Pro',2499,200],['team','Team',8499,1000]];
  $('#view').innerHTML=`<h2>Billing</h2><p class="sub">Current plan: <b>${m.org.plan}</b> · ${m.usage.used}/${m.usage.limit} workflows used · test mode, no real money moves</p>
  <div class="grid mb">${P.map(p=>`<div class="card ${p[0]===m.org.plan?'hot':''}"><h3>${p[1]}</h3><div class="price">${money(p[2])}<small>/mo</small></div><p>${p[3]} workflows / month</p><br><button class="btn ${p[0]===m.org.plan?'':'p'}" ${p[0]===m.org.plan||!adm?'disabled':''} onclick="${p[0]==='free'?"plan_('free')":`checkout('${p[0]}',${p[2]})`}">${p[0]===m.org.plan?'Current plan':adm?(p[0]==='free'?'Downgrade':'Upgrade'):'Admin only'}</button></div>`).join('')}</div>
  <div class="card mb"><h3>Payment method</h3>${b.method?`<p>${b.method.type} ${b.method.label}${b.method.exp?' · exp '+b.method.exp:''}</p>${adm?'<br><button class="btn sm" onclick="rmPm()">Remove</button>':''}`:'<p class="sub" style="text-align:left">None yet. Upgrade to add a card or UPI id.</p>'}</div>
  <div class="card"><h3>Invoices</h3><div class="scroll"><table><tr><th>Invoice</th><th>Plan</th><th>Amount (INR)</th><th>Method</th><th>Date</th><th>Status</th></tr>${b.invoices.map(i=>`<tr><td>${i.id}</td><td>${i.plan}</td><td>${money(i.amount)}</td><td>${esc(i.method)}</td><td>${when(i.ts)}</td><td>${tag('OK').replace('OK',i.status)}</td></tr>`).join('')||'<tr><td colspan=6>No invoices yet</td></tr>'}</table></div></div>`}
async function plan_(p){const r=await api('plan',{method:'PUT',body:{plan:p}});r.ok?(toast('Plan changed to '+p),bill()):toast(r.d.error,1)}
async function rmPm(){await api('billing/method',{method:'DELETE'});toast('Payment method removed');bill()}
function checkout(plan,price){const m=document.createElement('div');m.id='modal';m.innerHTML=`<div class="card box"><h3>Upgrade to ${plan} · ${money(price)}/mo</h3><div class="row mb"><button class="btn sm p" id="tc">Card</button><button class="btn sm" id="tu">UPI</button></div>
  <div id="cf"><label>Name on card</label><input id="cn"><label>Card number</label><input id="cnum" placeholder="4242 4242 4242 4242" maxlength="23"><div class="row"><div style="flex:1"><label>Expiry</label><input id="cex" placeholder="MM/YY" maxlength="5"></div><div style="flex:1"><label>CVV</label><input id="ccv" type="password" maxlength="4"></div></div></div>
  <div id="uf" hidden><label>UPI ID</label><input id="upi" placeholder="name@bank"></div><p class="sub" style="text-align:left;font-size:12px">Test mode: card 4242 4242 4242 4242 succeeds, 4000 0000 0000 0002 is declined. Card numbers and CVV are never stored.</p>
  <div class="row"><button class="btn p" id="pay">Pay ${money(price)}</button><button class="btn" id="cx">Cancel</button></div></div>`;document.body.append(m);let type='card';
  $('#tc').onclick=()=>{type='card';$('#cf').hidden=false;$('#uf').hidden=true};$('#tu').onclick=()=>{type='upi';$('#cf').hidden=true;$('#uf').hidden=false};$('#cx').onclick=()=>m.remove();
  $('#pay').onclick=async()=>{$('#pay').disabled=true;const r=await api('billing/pay',{method:'POST',body:{plan,type,number:$('#cnum').value,expiry:$('#cex').value,cvv:$('#ccv').value,upi:$('#upi').value}});$('#pay').disabled=false;
    if(!r.ok)return toast(r.d.error,1);m.remove();toast('Payment successful: '+plan+' plan is active');bill()}}
async function rep(){const l=(await api('executions')).d.filter(e=>e.hasReport);$('#view').innerHTML=`<h2>Reports</h2><p class="sub">Every generated report, ready to download</p><div class="card"><input id="rs" placeholder="Search reports…"><div class="scroll"><table id="rt"><tr><th>Request</th><th>Date</th><th>By</th><th></th></tr>${l.map(e=>`<tr><td>${esc(e.text)}</td><td>${when(e.ts)}</td><td>${esc(e.userName)}</td><td><button class="btn sm" onclick="csv('${e.id}')">CSV</button> <button class="btn sm" onclick="pdf('${e.id}')">PDF</button></td></tr>`).join('')||'<tr><td colspan=4>No reports yet. Run a workflow first.</td></tr>'}</table></div></div>`;
  $('#rs').oninput=e=>document.querySelectorAll('#rt tr:not(:first-child)').forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(e.target.value.toLowerCase()))}
async function data(k='payments'){const l=(await api(k)).d,cols=l[0]?Object.keys(l[0]).filter(c=>c!=='orgId'):[];$('#view').innerHTML=`<h2>Data Explorer</h2><p class="sub">The old manual way: browse raw records, then try the same task in one sentence in the Workspace</p>
  <div class="row mb">${['payments','customers','products'].map(x=>`<button class="btn sm ${x===k?'p':''}" onclick="data('${x}')">${x}</button>`).join('')}</div><div class="card"><div class="scroll"><table><tr>${cols.map(c=>`<th>${c==='amount'?'Amount (INR)':c==='price'?'Price (INR)':c}</th>`).join('')}</tr>${l.slice(0,100).map(r=>`<tr>${cols.map(c=>`<td>${esc(/^(ts|lastPurchase)$/.test(c)?when(r[c]).split(',')[0]:/^(amount|price)$/.test(c)?money(r[c]):r[c])}</td>`).join('')}</tr>`).join('')}</table></div><p class="sub">Showing ${Math.min(100,l.length)} of ${l.length} records</p></div>`}
$('#fab').onclick=async()=>{const p=$('#asst');p.hidden=!p.hidden;if(!p.dataset.i){p.dataset.i=1;
  const memory=await api('ai/memory');
  if(memory.ok&&memory.d.messages.length)memory.d.messages.slice(-10).forEach(m=>say(m.role==='user'?'me':'bot',m.content));
  else say('bot','Hi! I can see your role, plan, usage and recent workflows. Ask me anything.',['What can I do here?','What is happening today?','Why did my last workflow fail?'])}};
function say(w,t,sg=[]){const d=document.createElement('div');d.className='msg '+w;d.textContent=t;$('#msgs').append(d);sg.forEach(x=>{const b=document.createElement('button');b.className='btn sm';b.textContent=x;b.onclick=()=>ask(x);$('#msgs').append(b)});$('#msgs').scrollTop=1e9}
async function ask(q){if(!q)return;say('me',q);$('#aq').value='';const r=await api('assist',{method:'POST',body:{q}});r.ok?say('bot',r.d.answer,r.d.suggestions):say('bot','Sorry, something went wrong.')}
$('#af').onsubmit=e=>{e.preventDefault();ask($('#aq').value.trim())};
boot();
