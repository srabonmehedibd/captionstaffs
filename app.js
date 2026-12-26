(() => {
 const $=id=>document.getElementById(id);
 const cfgOk=()=>window.CAPTION_SUPABASE_URL?.startsWith("https://") && window.CAPTION_SUPABASE_ANON_KEY && !window.CAPTION_SUPABASE_ANON_KEY.startsWith("PASTE_");
 if(!cfgOk()){ $("message").textContent="প্রথমে config.js ফাইলে Supabase Project URL এবং anon public key বসান।"; $("message").classList.add("error"); return; }
 const sb=window.supabase.createClient(window.CAPTION_SUPABASE_URL,window.CAPTION_SUPABASE_ANON_KEY);
 const msg=(t,e=false)=>{$("message").textContent=t;$("message").classList.toggle("error",e)};
 document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{
  document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));
  $("loginForm").classList.toggle("hidden",b.dataset.tab!=="login");$("signupForm").classList.toggle("hidden",b.dataset.tab!=="signup");msg("");
 }));
 $("signupForm").addEventListener("submit",async e=>{
  e.preventDefault();msg("Submitting…");
  const full_name=$("fullName").value.trim(),employee_id=$("employeeId").value.trim(),designation=$("designation").value,phone=$("phone").value.trim(),email=$("signupEmail").value.trim(),password=$("signupPassword").value;
  if(password!==$("confirmPassword").value)return msg("Password দুটো মিলছে না।",true);
  const {data,error}=await sb.auth.signUp({email,password,options:{data:{full_name,employee_id,designation,phone}}});
  if(error)return msg(error.message,true);
  msg("Signup request received. Admin approval না হওয়া পর্যন্ত account inactive থাকবে। Email confirmation প্রয়োজন হলে inbox check করুন।");
  e.target.reset();
 });
 $("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();msg("Signing in…");
  const {data,error}=await sb.auth.signInWithPassword({email:$("loginEmail").value.trim(),password:$("loginPassword").value});
  if(error)return msg(error.message,true);
  await loadWorkspace(data.user);
 });
 $("logout").addEventListener("click",async()=>{await sb.auth.signOut();$("dashboard").classList.add("hidden");$("authPanel").classList.remove("hidden");msg("Logged out.");});
 async function loadWorkspace(user){
  const {data:p,error}=await sb.from("profiles").select("id,full_name,designation,role,is_active,employee_id").eq("id",user.id).maybeSingle();
  if(error||!p){await sb.auth.signOut();return msg("Profile পাওয়া যায়নি বা অনুমতি নেই। Admin approval / RLS settings যাচাই করুন।",true);}
  if(!p.is_active){await sb.auth.signOut();return msg("আপনার account এখনো Admin approve করেননি।",true);}
  $("authPanel").classList.add("hidden");$("dashboard").classList.remove("hidden");$("welcome").textContent=p.full_name||"Dashboard";$("roleLine").textContent=(p.designation||"Staff")+" · "+p.role;
  if(p.role==="admin"||p.role==="manager"){ $("adminView").classList.remove("hidden");$("staffView").classList.add("hidden");await loadStaff();}
  else{$("staffView").classList.remove("hidden");$("adminView").classList.add("hidden");$("staffDesignation").textContent=p.designation||"Staff";}
 }
 async function loadStaff(){
  const {data,error}=await sb.from("profiles").select("id,full_name,employee_id,designation,phone,is_active,joined_date").order("created_at",{ascending:true});
  if(error){$("pendingList").textContent=error.message;$("staffList").textContent="";return;}
  const pending=(data||[]).filter(x=>!x.is_active),active=(data||[]).filter(x=>x.is_active&&x.role!=="admin");
  $("pendingList").innerHTML=pending.length?pending.map(p=>`<div class="staffrow"><div><b>${esc(p.full_name)}</b><small>${esc(p.designation||"")} · ${esc(p.phone||"")} · ${esc(p.employee_id||"")}</small></div><button class="approve" data-approve="${p.id}">Activate</button></div>`).join(""):"No pending accounts.";
  $("staffList").innerHTML=active.length?active.map(p=>`<div class="staffrow"><div><b>${esc(p.full_name)}</b><small>${esc(p.designation||"")} · ${esc(p.phone||"")}</small></div><small>Active</small></div>`).join(""):"No active staff.";
  document.querySelectorAll("[data-approve]").forEach(b=>b.addEventListener("click",async()=>{b.disabled=true;b.textContent="…";const {error}=await sb.from("profiles").update({is_active:true}).eq("id",b.dataset.approve);if(error){b.disabled=false;b.textContent="Activate";alert("Activation failed: "+error.message);}else await loadStaff();}));
 }
 function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
 sb.auth.getSession().then(({data})=>{if(data.session)loadWorkspace(data.session.user);});
})();
