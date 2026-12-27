
(() => {
 const $ = id => document.getElementById(id);

 const cfgOk = () =>
  window.CAPTION_SUPABASE_URL?.startsWith("https://") &&
  window.CAPTION_SUPABASE_ANON_KEY &&
  !window.CAPTION_SUPABASE_ANON_KEY.startsWith("PASTE_");

 if (!cfgOk()) {
  $("message").textContent =
   "প্রথমে config.js ফাইলে Supabase Project URL এবং anon public key বসান।";
  $("message").classList.add("error");
  return;
 }

 const sb = window.supabase.createClient(
  window.CAPTION_SUPABASE_URL,
  window.CAPTION_SUPABASE_ANON_KEY
 );

 const msg = (t, e = false) => {
  $("message").textContent = t;
  $("message").classList.toggle("error", e);
 };

 document.querySelectorAll(".tab").forEach(b =>
  b.addEventListener("click", () => {
   document.querySelectorAll(".tab").forEach(x =>
    x.classList.toggle("active", x === b)
   );
   $("loginForm").classList.toggle("hidden", b.dataset.tab !== "login");
   $("signupForm").classList.toggle("hidden", b.dataset.tab !== "signup");
   msg("");
  })
 );

 $("signupForm").addEventListener("submit", async e => {
  e.preventDefault();
  msg("Submitting…");

  const full_name = $("fullName").value.trim();
  const employee_id = $("employeeId").value.trim();
  const designation = $("designation").value;
  const phone = $("phone").value.trim();
  const email = $("signupEmail").value.trim();
  const password = $("signupPassword").value;

  if (password !== $("confirmPassword").value)
   return msg("Password দুটো মিলছে না।", true);

  const { error } = await sb.auth.signUp({
   email,
   password,
   options: {
    data: { full_name, employee_id, designation, phone }
   }
  });

  if (error) return msg(error.message, true);

  msg("Signup request received. Admin approval না হওয়া পর্যন্ত account inactive থাকবে। Email confirmation প্রয়োজন হলে inbox check করুন।");
  e.target.reset();
 });

 $("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  msg("Signing in…");

  const { data, error } = await sb.auth.signInWithPassword({
   email: $("loginEmail").value.trim(),
   password: $("loginPassword").value
  });

  if (error) return msg(error.message, true);
  await loadWorkspace(data.user);
 });

 $("logout").addEventListener("click", async () => {
  await sb.auth.signOut();
  $("dashboard").classList.add("hidden");
  $("authPanel").classList.remove("hidden");
  msg("Logged out.");
 });

 async function loadWorkspace(user) {
  const { data: p, error } = await sb.from("profiles")
   .select("id,full_name,designation,role,is_active,employee_id")
   .eq("id", user.id)
   .maybeSingle();

  if (error || !p) {
   await sb.auth.signOut();
   return msg("Profile পাওয়া যায়নি বা অনুমতি নেই। Admin approval / RLS settings যাচাই করুন।", true);
  }

  if (!p.is_active) {
   await sb.auth.signOut();
   return msg("আপনার account এখনো Admin approve করেননি।", true);
  }

  $("authPanel").classList.add("hidden");
  $("dashboard").classList.remove("hidden");
  $("welcome").textContent = p.full_name || "Dashboard";
  $("roleLine").textContent = (p.designation || "Staff") + " · " + p.role;

  if (p.role === "admin" || p.role === "manager") {
   $("adminView").classList.remove("hidden");
   $("staffView").classList.add("hidden");
   await loadStaff();
  } else {
   $("staffView").classList.remove("hidden");
   $("adminView").classList.add("hidden");
   $("staffDesignation").textContent = p.designation || "Staff";
  }
 }

 async function loadStaff() {
  const { data, error } = await sb.from("profiles")
   .select("id,full_name,employee_id,designation,phone,email,is_active,joined_date,role")
   .order("created_at", { ascending: true });

  if (error) {
   $("pendingList").textContent = error.message;
   $("staffList").textContent = "";
   return;
  }

  const all = data || [];
  const pending = all.filter(x => !x.is_active && x.role !== "admin");
  const active = all.filter(x => x.is_active && x.role !== "admin");

  const row = p => `
   <div class="staffrow">
    <div>
     <b>${esc(p.full_name)}</b>
     <small>
      ${esc(p.designation || "")} ·
      ${esc(p.phone || "")} ·
      ${esc(p.employee_id || "")}
     </small>
    </div>
    <div class="staffactions">
     <button class="editStaff" data-edit="${p.id}">Edit</button>
     ${p.is_active
       ? `<button class="deactivate" data-status="${p.id}" data-active="true">Deactivate</button>`
       : `<button class="approve" data-status="${p.id}" data-active="false">Activate</button>`
     }
    </div>
   </div>`;

  $("pendingList").innerHTML =
   pending.length ? pending.map(row).join("") : "No pending accounts.";

  $("staffList").innerHTML =
   active.length ? active.map(row).join("") : "No active staff.";

  document.querySelectorAll("[data-edit]").forEach(b =>
   b.addEventListener("click", async () => {
    const p = all.find(x => x.id === b.dataset.edit);
    if (!p) return;

    const full_name = prompt("Staff Name:", p.full_name || "");
    if (full_name === null) return;

    const employee_id = prompt("Employee ID:", p.employee_id || "");
    if (employee_id === null) return;

    const designation = prompt("Designation:", p.designation || "");
    if (designation === null) return;

    const phone = prompt("Phone Number:", p.phone || "");
    if (phone === null) return;

    const joined_date = prompt("Join Date (YYYY-MM-DD):", p.joined_date || "");
    if (joined_date === null) return;

    const updates = {
     full_name: full_name.trim(),
     employee_id: employee_id.trim(),
     designation: designation.trim(),
     phone: phone.trim(),
     joined_date: joined_date.trim() || null
    };

    if (!updates.full_name) return alert("Staff Name required.");

    b.disabled = true;
    const { error } = await sb.from("profiles")
     .update(updates)
     .eq("id", p.id);

    if (error) {
     b.disabled = false;
     alert("Edit failed: " + error.message);
    } else {
     alert("Staff information updated.");
     await loadStaff();
    }
   })
  );

  document.querySelectorAll("[data-status]").forEach(b =>
   b.addEventListener("click", async () => {
    const id = b.dataset.status;
    const active = b.dataset.active === "true";
    const action = active ? "Deactivate" : "Activate";

    if (!confirm(`Are you sure you want to ${action} this staff?`))
     return;

    b.disabled = true;
    const { error } = await sb.from("profiles")
     .update({ is_active: !active })
     .eq("id", id);

    if (error) {
     b.disabled = false;
     alert(action + " failed: " + error.message);
    } else {
     await loadStaff();
    }
   })
  );
 }

 function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({
   "&": "&amp;",
   "<": "&lt;",
   ">": "&gt;",
   '"': "&quot;",
   "'": "&#39;"
  }[c]));
 }

 sb.auth.getSession().then(({ data }) => {
  if (data.session) loadWorkspace(data.session.user);
 });
})();
