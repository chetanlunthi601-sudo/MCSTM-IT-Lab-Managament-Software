const KEY="manasCollegeITAM_v1";
const DEFAULT={username:"admin",password:"Manas@123",assets:[],repairs:[],usage:[],activity:[]};
let db=loadDB();
function loadDB(){try{return {...DEFAULT,...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch(e){return structuredClone(DEFAULT)}}
function save(){localStorage.setItem(KEY,JSON.stringify(db));}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function id(prefix){return prefix+"-"+Date.now().toString(36).toUpperCase()+"-"+Math.random().toString(36).slice(2,5).toUpperCase()}
function dateFmt(d){if(!d)return "—";let x=new Date(d+"T00:00:00");return isNaN(x)?"—":x.toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})}
function log(message){db.activity.unshift({message,date:new Date().toISOString()});db.activity=db.activity.slice(0,30);save()}
function toast(msg){let t=document.getElementById("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2400)}
document.getElementById("loginForm").addEventListener("submit",e=>{e.preventDefault();if(document.getElementById("loginUser").value.trim()===db.username&&document.getElementById("loginPass").value===db.password){sessionStorage.setItem("mcitam_auth","1");showApp()}else document.getElementById("loginError").textContent="Incorrect username or password."});
function showApp(){document.getElementById("loginView").classList.add("hidden");document.getElementById("appView").classList.remove("hidden");document.getElementById("today").textContent=new Date().toLocaleDateString("en-IN",{dateStyle:"medium"});renderAll()}
if(sessionStorage.getItem("mcitam_auth")==="1")showApp();
document.getElementById("logoutBtn").onclick=()=>{sessionStorage.removeItem("mcitam_auth");location.reload()};
document.querySelectorAll(".nav").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
function showPage(p){document.querySelectorAll(".page").forEach(x=>x.classList.add("hidden"));document.getElementById(p+"Page").classList.remove("hidden");document.querySelectorAll(".nav").forEach(x=>x.classList.toggle("active",x.dataset.page===p));document.getElementById("pageTitle").textContent=({dashboard:"Dashboard",assets:"Asset Inventory",repairs:"Repair Register",usage:"Student Usage",reports:"Reports & Backup",settings:"Admin Settings"})[p];renderAll()}
function renderAll(){renderDashboard();renderAssets();renderRepairs();renderUsage()}
function statusClass(s){return s==="Under repair"?"Under-repair":s}
function renderDashboard(){let a=db.assets;let count=s=>a.filter(x=>x.status===s).length;document.getElementById("totalAssets").textContent=a.length;document.getElementById("workingAssets").textContent=count("Working");document.getElementById("brokenAssets").textContent=count("Non-working");document.getElementById("repairAssets").textContent=count("Under repair");document.getElementById("computerCount").textContent=a.filter(x=>["Computer","CPU","Monitor"].includes(x.type)).length;document.getElementById("cameraCount").textContent=a.filter(x=>x.type==="Camera").length;
let soon=new Date();soon.setDate(soon.getDate()+30);document.getElementById("warrantyCount").textContent=a.filter(x=>x.warrantyExpiry&&new Date(x.warrantyExpiry+"T23:59:59")>=new Date()&&new Date(x.warrantyExpiry+"T23:59:59")<=soon).length;
document.getElementById("studentCount").textContent=new Set(db.usage.map(x=>x.studentId||x.studentName)).size;
let cats={};a.forEach(x=>cats[x.type]=(cats[x.type]||0)+1);let max=Math.max(1,...Object.values(cats));document.getElementById("categorySummary").innerHTML=Object.keys(cats).length?Object.entries(cats).map(([k,v])=>`<div class="category-row"><span>${esc(k)}</span><div class="bar"><i style="width:${v/max*100}%"></i></div><b>${v}</b></div>`).join(""):'<p class="muted">No assets added yet.</p>';
document.getElementById("recentActivity").innerHTML=db.activity.length?db.activity.slice(0,6).map(x=>`<div class="activity-item">${esc(x.message)}<small>${new Date(x.date).toLocaleString("en-IN")}</small></div>`).join(""):'<p class="muted">Activity will appear here.</p>';
let alerts=a.filter(x=>x.status==="Non-working"||x.status==="Under repair"||(x.warrantyExpiry&&new Date(x.warrantyExpiry+"T23:59:59")>=new Date()&&new Date(x.warrantyExpiry+"T23:59:59")<=soon));document.getElementById("alerts").innerHTML=alerts.length?alerts.slice(0,8).map(x=>`<div class="alert-item"><b>${esc(x.name)} (${esc(x.assetId)})</b> — ${esc(x.status)}${x.warrantyExpiry?`<small>Warranty expires ${dateFmt(x.warrantyExpiry)}</small>`:""}</div>`).join(""):'<p class="muted">No current alerts.</p>'}
function renderAssets(){let q=(document.getElementById("assetSearch")?.value||"").toLowerCase(),t=document.getElementById("typeFilter")?.value||"",s=document.getElementById("statusFilter")?.value||"";let rows=db.assets.filter(x=>(!t||x.type===t)&&(!s||x.status===s)&&[x.name,x.assetId,x.serial,x.location,x.type].join(" ").toLowerCase().includes(q));document.getElementById("assetRows").innerHTML=rows.map(x=>`<tr><td><span class="asset-name">${esc(x.name)}</span><span class="subline">${esc(x.assetId)} · ${esc(x.serial||"No serial")}</span></td><td>${esc(x.type)}</td><td>${esc(x.location||"—")}</td><td>${dateFmt(x.purchaseDate)}</td><td>${dateFmt(x.warrantyExpiry)}</td><td><span class="pill ${statusClass(x.status)}">${esc(x.status)}</span></td><td><button class="action-btn" onclick="editAsset('${x.id}')">Edit</button><button class="action-btn danger" onclick="deleteAsset('${x.id}')">Delete</button></td></tr>`).join("");document.getElementById("assetEmpty").classList.toggle("hidden",rows.length>0)}
function assetOptions(){return db.assets.map(x=>`<option value="${esc(x.id)}">${esc(x.assetId)} — ${esc(x.name)}</option>`).join("")}
function modal(title,body){document.getElementById("modalHost").innerHTML=`<div class="modal-backdrop" onclick="if(event.target===this)closeModal()"><div class="modal"><div class="modal-head"><h3>${title}</h3><button class="close" onclick="closeModal()">✕</button></div>${body}</div></div>`}
function closeModal(){document.getElementById("modalHost").innerHTML=""}
function openAssetModal(asset=null){let x=asset||{type:"Computer",status:"Working"};modal(asset?"Edit asset":"Add new asset",`<form id="assetForm"><input type="hidden" name="id" value="${esc(x.id||"")}"><div class="form-grid">
<label>Asset ID *<input name="assetId" required value="${esc(x.assetId||"")}" placeholder="e.g. MC-CMP-001"></label><label>Asset name *<input name="name" required value="${esc(x.name||"")}" placeholder="Dell OptiPlex Lab PC"></label>
<label>Category *<select name="type">${["Computer","CPU","Monitor","Camera","Printer","UPS","Networking","Other"].map(v=>`<option ${x.type===v?"selected":""}>${v}</option>`)}</select></label><label>Serial number<input name="serial" value="${esc(x.serial||"")}"></label>
<label>Purchase date<input type="date" name="purchaseDate" value="${esc(x.purchaseDate||"")}"></label><label>Purchase price (₹)<input type="number" min="0" step="0.01" name="price" value="${esc(x.price||"")}"></label>
<label>Warranty duration (years)<input type="number" min="0" step="0.5" name="warrantyYears" value="${esc(x.warrantyYears??"")}"></label><label>Warranty expiry<input type="date" name="warrantyExpiry" value="${esc(x.warrantyExpiry||"")}"></label>
<label>Location / Lab<input name="location" value="${esc(x.location||"")}" placeholder="Computer Lab 1"></label><label>Department<input name="department" value="${esc(x.department||"")}"></label>
<label>Status<select name="status">${["Working","Non-working","Under repair","Retired"].map(v=>`<option ${x.status===v?"selected":""}>${v}</option>`)}</select></label><label>Brand / Model<input name="model" value="${esc(x.model||"")}"></label>
<label class="wide">Specifications / Notes<textarea name="notes">${esc(x.notes||"")}</textarea></label></div><div class="modal-actions"><button type="button" class="secondary" onclick="closeModal()">Cancel</button><button class="primary">Save asset</button></div></form>`);
document.getElementById("assetForm").onsubmit=e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.target));if(db.assets.some(z=>z.assetId.toLowerCase()===f.assetId.toLowerCase()&&z.id!==f.id)){toast("Asset ID already exists");return}let old=db.assets.find(z=>z.id===f.id);let item={...old,...f,id:f.id||id("AST"),price:Number(f.price)||0,warrantyYears:Number(f.warrantyYears)||0,created:old?.created||new Date().toISOString()};if(!item.warrantyExpiry&&item.purchaseDate&&item.warrantyYears){let d=new Date(item.purchaseDate+"T00:00:00");d.setFullYear(d.getFullYear()+item.warrantyYears);item.warrantyExpiry=d.toISOString().slice(0,10)}if(old)db.assets=db.assets.map(z=>z.id===old.id?item:z);else db.assets.push(item);log(`${old?"Updated":"Added"} asset ${item.assetId} — ${item.name}`);save();closeModal();renderAll();toast("Asset saved successfully")}}
function editAsset(idv){let x=db.assets.find(z=>z.id===idv);if(x)openAssetModal(x)}
function deleteAsset(idv){let x=db.assets.find(z=>z.id===idv);if(!x||!confirm(`Delete ${x.name}? Related repair and usage history will remain.`))return;db.assets=db.assets.filter(z=>z.id!==idv);log(`Deleted asset ${x.assetId}`);save();renderAll();toast("Asset deleted")}
function openRepairModal(){if(!db.assets.length){toast("Add an asset first");return}modal("Record a repair",`<form id="repairForm"><div class="form-grid"><label class="wide">Asset *<select name="assetId" required>${assetOptions()}</select></label><label>Problem reported *<input name="problem" required></label><label>Sent date *<input type="date" name="sentDate" required value="${new Date().toISOString().slice(0,10)}"></label><label>Service centre / Vendor<input name="vendor"></label><label>Estimated / Actual cost (₹)<input type="number" name="cost" min="0" step=".01"></label><label>Return date<input type="date" name="returnDate"></label><label>Status<select name="status"><option>Sent for repair</option><option>In progress</option><option>Repaired / Returned</option><option>Unrepairable</option></select></label><label class="wide">Work done / Notes<textarea name="notes"></textarea></label></div><div class="modal-actions"><button type="button" class="secondary" onclick="closeModal()">Cancel</button><button class="primary">Save repair</button></div></form>`);
document.getElementById("repairForm").onsubmit=e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.target));f.id=id("REP");f.cost=Number(f.cost)||0;db.repairs.unshift(f);let a=db.assets.find(x=>x.id===f.assetId);if(a){a.status=f.status==="Repaired / Returned"?"Working":f.status==="Unrepairable"?"Non-working":"Under repair"}log(`Repair recorded for ${a?.assetId||"asset"}: ${f.problem}`);save();closeModal();renderAll();toast("Repair record saved")}}
function renderRepairs(){let r=db.repairs;document.getElementById("repairRows").innerHTML=r.map(x=>{let a=db.assets.find(z=>z.id===x.assetId);return `<tr><td><b>${esc(a?.name||"Deleted asset")}</b><span class="subline">${esc(a?.assetId||"")}</span></td><td>${esc(x.problem)}</td><td>${dateFmt(x.sentDate)}</td><td>${esc(x.vendor||"—")}</td><td>₹${Number(x.cost||0).toLocaleString("en-IN")}</td><td>${dateFmt(x.returnDate)}</td><td><span class="pill">${esc(x.status)}</span></td><td><button class="action-btn danger" onclick="deleteRepair('${x.id}')">Delete</button></td></tr>`}).join("");document.getElementById("repairEmpty").classList.toggle("hidden",r.length>0)}
function deleteRepair(idv){if(!confirm("Delete this repair record?"))return;db.repairs=db.repairs.filter(x=>x.id!==idv);save();renderAll();toast("Repair record deleted")}
function openUsageModal(){let usable=db.assets.filter(x=>x.type==="Computer"||x.type==="CPU");if(!usable.length){toast("Add a computer or CPU first");return}modal("Log student usage",`<form id="usageForm"><div class="form-grid"><label>Student name *<input name="studentName" required></label><label>Student ID / Roll no.<input name="studentId"></label><label class="wide">Computer / CPU *<select name="assetId" required>${usable.map(x=>`<option value="${esc(x.id)}">${esc(x.assetId)} — ${esc(x.name)}</option>`).join("")}</select></label><label>Date *<input type="date" name="date" required value="${new Date().toISOString().slice(0,10)}"></label><label>Duration (minutes)<input type="number" name="duration" min="0"></label><label class="wide">Purpose / Lab<input name="purpose" placeholder="Practical, assignment, lab session"></label></div><div class="modal-actions"><button type="button" class="secondary" onclick="closeModal()">Cancel</button><button class="primary">Save usage</button></div></form>`);
document.getElementById("usageForm").onsubmit=e=>{e.preventDefault();let f=Object.fromEntries(new FormData(e.target));f.id=id("USE");db.usage.unshift(f);let a=db.assets.find(x=>x.id===f.assetId);if(a)a.usageCount=(Number(a.usageCount)||0)+1;log(`${f.studentName} used ${a?.assetId||"computer"}`);save();closeModal();renderAll();toast("Student usage saved")}}
function renderUsage(){let u=db.usage;document.getElementById("usageTotal").textContent=u.length;document.getElementById("usageStudents").textContent=new Set(u.map(x=>x.studentId||x.studentName)).size;document.getElementById("usageAssets").textContent=new Set(u.map(x=>x.assetId)).size;document.getElementById("usageRows").innerHTML=u.map(x=>{let a=db.assets.find(z=>z.id===x.assetId);return `<tr><td><b>${esc(x.studentName)}</b></td><td>${esc(x.studentId||"—")}</td><td>${esc(a?.assetId||"Deleted asset")} — ${esc(a?.name||"")}</td><td>${dateFmt(x.date)}</td><td>${esc(x.duration||"—")} min</td><td>${esc(x.purpose||"—")}</td><td><button class="action-btn danger" onclick="deleteUsage('${x.id}')">Delete</button></td></tr>`}).join("");document.getElementById("usageEmpty").classList.toggle("hidden",u.length>0)}
function deleteUsage(idv){if(!confirm("Delete this usage entry?"))return;db.usage=db.usage.filter(x=>x.id!==idv);save();renderAll();toast("Usage entry deleted")}
function csvCell(v){return '"'+String(v??"").replace(/"/g,'""')+'"'}
function download(name,content,type){let blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url)}
function exportCSV(kind){let rows,headers;if(kind==="assets"){headers=["Asset ID","Name","Category","Serial","Brand/Model","Purchase Date","Price","Warranty Years","Warranty Expiry","Location","Department","Status","Specifications","Students/Usage Count"];rows=db.assets.map(x=>[x.assetId,x.name,x.type,x.serial,x.model,x.purchaseDate,x.price,x.warrantyYears,x.warrantyExpiry,x.location,x.department,x.status,x.notes,x.usageCount||0])}else if(kind==="repairs"){headers=["Asset ID","Asset","Problem","Sent Date","Vendor","Cost","Return Date","Status","Notes"];rows=db.repairs.map(x=>{let a=db.assets.find(z=>z.id===x.assetId);return[a?.assetId,a?.name,x.problem,x.sentDate,x.vendor,x.cost,x.returnDate,x.status,x.notes]})}else{headers=["Student Name","Student ID","Asset ID","Asset","Date","Duration Minutes","Purpose"];rows=db.usage.map(x=>{let a=db.assets.find(z=>z.id===x.assetId);return[x.studentName,x.studentId,a?.assetId,a?.name,x.date,x.duration,x.purpose]})}download(`manas-college-${kind}-${new Date().toISOString().slice(0,10)}.csv`,[headers,...rows].map(r=>r.map(csvCell).join(",")).join("\n"),"text/csv;charset=utf-8");toast("Report downloaded")}

function printReport(kind){
  let title="",headers=[],rows=[];
  const money=v=>"₹"+Number(v||0).toLocaleString("en-IN");
  if(kind==="assets"){
    title="IT Asset Inventory Report";
    headers=["Asset ID","Asset / Equipment","Category","Serial No.","Brand / Model","Purchase Date","Price","Warranty Expiry","Location","Department","Status"];
    rows=db.assets.map(x=>[x.assetId,x.name,x.type,x.serial,x.model,dateFmt(x.purchaseDate),money(x.price),dateFmt(x.warrantyExpiry),x.location,x.department,x.status]);
  }else if(kind==="repairs"){
    title="Repair Register Report";
    headers=["Asset ID","Asset","Problem","Sent Date","Vendor / Service Centre","Cost","Return Date","Status","Notes"];
    rows=db.repairs.map(x=>{let a=db.assets.find(z=>z.id===x.assetId);return[a?.assetId,a?.name,x.problem,dateFmt(x.sentDate),x.vendor,money(x.cost),dateFmt(x.returnDate),x.status,x.notes]});
  }else if(kind==="usage"){
    title="Student Computer Usage Report";
    headers=["Student Name","Student ID / Roll No.","Asset ID","Computer / Asset","Date","Duration (min)","Purpose / Lab"];
    rows=db.usage.map(x=>{let a=db.assets.find(z=>z.id===x.assetId);return[x.studentName,x.studentId,a?.assetId,a?.name,dateFmt(x.date),x.duration,x.purpose]});
  }else{
    title="IT Department Overall Summary";
    headers=["Particulars","Count / Value"];
    const working=db.assets.filter(x=>x.status==="Working").length;
    const broken=db.assets.filter(x=>x.status==="Non-working").length;
    const repair=db.assets.filter(x=>x.status==="Under repair").length;
    rows=[
      ["Total assets",db.assets.length],["Working assets",working],["Non-working assets",broken],
      ["Under repair",repair],["Computers",db.assets.filter(x=>["Computer","CPU"].includes(x.type)).length],
      ["Cameras",db.assets.filter(x=>x.type==="Camera").length],["Repair records",db.repairs.length],
      ["Total repair expenses",money(db.repairs.reduce((s,x)=>s+Number(x.cost||0),0))],
      ["Student usage entries",db.usage.length],
      ["Unique students",new Set(db.usage.map(x=>x.studentId||x.studentName)).size]
    ];
  }
  const safe=v=>String(v??"—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const table=`<table><thead><tr>${headers.map(h=>`<th>${safe(h)}</th>`).join("")}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr>${r.map(v=>`<td>${safe(v)}</td>`).join("")}</tr>`).join(""):`<tr><td colspan="${headers.length}">No records available</td></tr>`}</tbody></table>`;
  const w=window.open("","_blank");
  if(!w){alert("Please allow pop-ups for this site to print reports.");return}
  w.document.write(`<!doctype html><html><head><title>${safe(title)}</title><meta charset="utf-8"><style>
  body{font-family:Arial,sans-serif;color:#172033;padding:28px}header{text-align:center;border-bottom:2px solid #172033;padding-bottom:14px;margin-bottom:20px}
  h1{font-size:22px;margin:0 0 6px}p{margin:4px;color:#526078;font-size:12px}.meta{display:flex;justify-content:space-between;margin:16px 0;font-size:12px}
  table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #b8c1ce;padding:7px;text-align:left;vertical-align:top}th{background:#edf1f6;font-weight:700}
  .sign{display:flex;justify-content:space-between;margin-top:55px;font-size:12px}.sign div{border-top:1px solid #555;width:180px;text-align:center;padding-top:7px}
  @media print{body{padding:8mm}button{display:none}thead{display:table-header-group}tr{break-inside:avoid}}
  </style></head><body><header><img src="logo.webp" alt="Manas College logo" style="width:112px;height:112px;object-fit:contain;margin:0 auto 8px;display:block"><h1>MANAS COLLEGE OF SCIENCE TECHNOLOGY & MANAGEMENT</h1><p>IT DEPARTMENT • IT ASSET MANAGEMENT</p></header><h2>${safe(title)}</h2><div class="meta"><span>Generated: ${safe(new Date().toLocaleString("en-IN"))}</span><span>Total records: ${rows.length}</span></div>${table}<div class="sign"><div>Prepared By</div><div>Authorized Signatory</div></div><script>window.onload=()=>window.print();<\/script></body></html>`);
  w.document.close();
}

function backupData(){download(`manas-college-it-backup-${new Date().toISOString().slice(0,10)}.json`,JSON.stringify({...db,backupCreated:new Date().toISOString(),app:"Manas College IT Asset Management"},null,2),"application/json");toast("Full backup downloaded")}
function restoreData(e){let f=e.target.files[0];if(!f)return;let r=new FileReader();r.onload=()=>{try{let x=JSON.parse(r.result);if(!Array.isArray(x.assets)||!Array.isArray(x.repairs)||!Array.isArray(x.usage))throw Error("Invalid backup");if(!confirm("Restore backup? Current records will be replaced."))return;db={...DEFAULT,...x};save();renderAll();toast("Backup restored")}catch(err){alert("Could not restore: invalid backup file.")}e.target.value=""};r.readAsText(f)}

function parseCSV(text){
  const rows=[];let row=[],cell="",quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i],n=text[i+1];
    if(c==='"'&&quoted&&n==='"'){cell+='"';i++}
    else if(c==='"'){quoted=!quoted}
    else if(c===','&&!quoted){row.push(cell);cell=""}
    else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&n==='\n')i++;row.push(cell);if(row.some(v=>v.trim()!==""))rows.push(row);row=[];cell=""}
    else cell+=c;
  }
  row.push(cell);if(row.some(v=>v.trim()!==""))rows.push(row);
  return rows;
}
function importAssetsCSV(e){
  const file=e.target.files[0];if(!file)return;
  const reader=new FileReader();
  reader.onload=()=>{
    try{
      const rows=parseCSV(String(reader.result||"").replace(/^\uFEFF/,""));
      if(rows.length<2)throw Error("No asset rows found");
      const headers=rows[0].map(x=>x.trim().toLowerCase());
      const col=name=>headers.indexOf(name.toLowerCase());
      const required=["asset id","name","category","status"];
      if(required.some(x=>col(x)<0))throw Error("CSV headers do not match the Asset report format");
      let added=0,updated=0;
      rows.slice(1).forEach(r=>{
        const get=(name)=>{const i=col(name);return i<0?"":(r[i]??"").trim()};
        const assetId=get("Asset ID");if(!assetId)return;
        const existing=db.assets.find(x=>String(x.assetId).toLowerCase()===assetId.toLowerCase());
        const item={
          id:existing?.id||id("AST"),assetId,name:get("Name"),type:get("Category")||"Other",
          serial:get("Serial"),model:get("Brand/Model"),purchaseDate:get("Purchase Date"),
          price:Number(get("Price"))||0,warrantyYears:Number(get("Warranty Years"))||0,
          warrantyExpiry:get("Warranty Expiry"),location:get("Location"),department:get("Department"),
          status:["Working","Non-working","Under repair","Retired"].includes(get("Status"))?get("Status"):"Working",
          notes:get("Specifications"),usageCount:Number(get("Students/Usage Count"))||0,
          created:existing?.created||new Date().toISOString()
        };
        if(!item.name)return;
        if(existing){db.assets=db.assets.map(x=>x.id===existing.id?{...existing,...item}:x);updated++}
        else{db.assets.push(item);added++}
      });
      log(`Imported assets from CSV: ${added} added, ${updated} updated`);
      save();renderAll();toast(`Import complete: ${added} added, ${updated} updated`);
    }catch(err){alert("CSV import failed: "+err.message)}
    e.target.value="";
  };
  reader.readAsText(file);
}

document.getElementById("passwordForm").onsubmit=e=>{e.preventDefault();let cur=document.getElementById("currentPassword").value,n=document.getElementById("newPassword").value,c=document.getElementById("confirmPassword").value,msg=document.getElementById("passwordMessage");if(cur!==db.password){msg.className="error";msg.textContent="Current password is incorrect.";return}if(n!==c){msg.className="error";msg.textContent="New passwords do not match.";return}db.password=n;save();e.target.reset();msg.className="";msg.textContent="Password updated successfully."}
