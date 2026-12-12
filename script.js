const STORAGE = {users:"dls_users",books:"dls_books",records:"dls_records",current:"dls_current",history:"dls_history"};
let currentUser = null;
const FINE_PER_DAY = 5;
const todayISO = () => new Date().toISOString().slice(0,10);
const getData = key => JSON.parse(localStorage.getItem(key) || "[]");
const setData = (key,value) => localStorage.setItem(key,JSON.stringify(value));
function seedData(){
  if(!localStorage.getItem(STORAGE.books)) setData(STORAGE.books,[
    {id:1,title:"Introduction to Algorithms",author:"Thomas H. Cormen",category:"Computer Science",copies:4,available:4},
    {id:2,title:"Database System Concepts",author:"Abraham Silberschatz",category:"Computer Science",copies:3,available:3},
    {id:3,title:"Clean Code",author:"Robert C. Martin",category:"Programming",copies:2,available:2},
    {id:4,title:"The Great Gatsby",author:"F. Scott Fitzgerald",category:"Literature",copies:2,available:2},
    {id:5,title:"Artificial Intelligence: A Modern Approach",author:"Stuart Russell",category:"Artificial Intelligence",copies:3,available:3}
  ]);
  if(!localStorage.getItem(STORAGE.records)) setData(STORAGE.records,[]);
  if(!localStorage.getItem(STORAGE.history)) setData(STORAGE.history,[]);
}
seedData();
function showPage(page){
  ["welcome","register","login","dashboard"].forEach(p=>document.getElementById(p+"Page").classList.toggle("hidden",p!==page));
  document.getElementById("topNav").classList.toggle("hidden",page==="dashboard");
  if(page==="register") renderRegistrationFields();
  window.scrollTo(0,0);
}
function fieldHTML(id,label,type="text",placeholder="",required=true){return `<div class="field"><label for="${id}">${label}${required?" *":""}</label><input class="control" id="${id}" type="${type}" ${required?"required":""} placeholder="${placeholder}"></div>`}
function renderRegistrationFields(){
  const role=document.getElementById("regRole").value,box=document.getElementById("roleFields");
  let fields=fieldHTML("regFullName","Full name","text","Enter full name");
  if(role==="student") fields+=fieldHTML("regUSN","USN","text","Enter university seat number")+fieldHTML("regBranch","Branch","text","e.g. Computer Science")+fieldHTML("regYear","Year","text","e.g. 2nd Year")+fieldHTML("regSemester","Semester","text","e.g. 4th Semester");
  else if(role==="lecturer") fields+=fieldHTML("regBranch","Branch","text","Enter department / branch");
  else fields+=fieldHTML("regEmployeeID","Employee ID","text","Enter employee ID")+fieldHTML("regQualification","Qualification","text","Enter qualification")+fieldHTML("regAddress","Address","text","Enter address");
  box.innerHTML=fields;
}
function value(id){return (document.getElementById(id)?.value||"").trim()}
function registerUser(event){
  event.preventDefault();
  const role=value("regRole"),name=value("regFullName"),email=value("regEmail").toLowerCase(),password=value("regPassword"),confirm=value("regConfirm"),msg=document.getElementById("registerMessage");
  msg.className="message";
  if(password!==confirm){msg.textContent="Passwords do not match.";return}
  const users=getData(STORAGE.users);
  if(users.some(u=>u.email===email)){msg.textContent="An account with this email already exists.";return}
  const user={id:Date.now(),role,name,email,password,bookmarks:[]};
  if(role==="student") Object.assign(user,{usn:value("regUSN"),branch:value("regBranch"),year:value("regYear"),semester:value("regSemester")});
  if(role==="lecturer") user.branch=value("regBranch");
  if(role==="librarian") Object.assign(user,{employeeID:value("regEmployeeID"),qualification:value("regQualification"),address:value("regAddress")});
  users.push(user);setData(STORAGE.users,users);
  // Convenience: carry the newly registered email to the login form.
  localStorage.setItem("dls_last_email",email);
  msg.className="message success";msg.textContent="Registration successful! Your email is ready on the login page.";
  document.getElementById("registrationForm").reset();renderRegistrationFields();
  setTimeout(()=>{document.getElementById("loginEmail").value=email;showPage("login")},700);
}
function loginUser(event){
  event.preventDefault();
  const email=value("loginEmail").toLowerCase(),password=value("loginPassword"),msg=document.getElementById("loginMessage");
  const user=getData(STORAGE.users).find(u=>u.email===email&&u.password===password);
  if(!user){msg.className="message";msg.textContent="Email or password is incorrect. Please check your registration details.";return}
  currentUser=user;localStorage.setItem(STORAGE.current,String(user.id));renderDashboard();showPage("dashboard");
}
function forgotPassword(){
  const email=prompt("Enter your registered email address:");if(!email)return;
  const user=getData(STORAGE.users).find(u=>u.email===email.trim().toLowerCase());
  alert(user?"Password reset is not connected to an email service in this local demo. Please contact the system administrator.":"No account was found with that email address.");
}
function logout(){currentUser=null;localStorage.removeItem(STORAGE.current);showPage("welcome")}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function roleName(role){return role==="student"?"Student":role==="lecturer"?"Lecturer":"Librarian"}
function stat(label,num){return `<div class="stat-card"><small>${label}</small><strong>${num}</strong></div>`}
function saveCurrentUser(){const users=getData(STORAGE.users),i=users.findIndex(u=>u.id===currentUser.id);if(i>=0){users[i]=currentUser;setData(STORAGE.users,users)}}
function renderDashboard(){
  if(!currentUser)return;
  // Refresh account data so profile changes made in this browser are reflected.
  currentUser=getData(STORAGE.users).find(u=>u.id===currentUser.id)||currentUser;
  document.getElementById("dashboardRole").textContent=roleName(currentUser.role).toUpperCase()+" PORTAL";
  document.getElementById("dashboardGreeting").textContent="Welcome, "+currentUser.name.split(" ")[0];
  document.getElementById("dashboardSubtitle").textContent=currentUser.role==="librarian"?"Manage books, requests, issues and returns.":"Explore available books and manage your library activity.";
  document.getElementById("dashboardContent").innerHTML=currentUser.role==="librarian"?librarianDashboard():memberDashboard();
  document.getElementById("profilePanel").classList.add("hidden");
}
function bookRows(books,withAction=true){
  if(!books.length)return `<tr><td colspan="6" class="empty">No books found.</td></tr>`;
  return books.map(b=>`<tr><td><strong>${esc(b.title)}</strong></td><td>${esc(b.author)}</td><td>${esc(b.category)}</td><td>${b.available}/${b.copies}</td><td><span class="status ${b.available?"issued":"rejected"}">${b.available?"Available":"Unavailable"}</span></td><td>${withAction?`<button class="small-btn" onclick="viewBook(${b.id})">Details</button>${b.available?`<button class="small-btn green" onclick="requestBook(${b.id})">Request</button>`:"—"}<button class="small-btn" onclick="toggleBookmark(${b.id})">${(currentUser.bookmarks||[]).includes(b.id)?"Saved":"☆ Save"}</button>`:"—"}</td></tr>`).join("");
}
function viewBook(id){const b=getData(STORAGE.books).find(x=>x.id===id);if(!b)return;const history=getData(STORAGE.history);history.unshift({userId:currentUser.id,bookId:id,title:b.title,date:todayISO()});setData(STORAGE.history,history.slice(0,200));alert(`${b.title}\nAuthor: ${b.author}\nCategory: ${b.category}\nAvailable copies: ${b.available}`)}
function toggleBookmark(id){currentUser.bookmarks=currentUser.bookmarks||[];currentUser.bookmarks.includes(id)?currentUser.bookmarks=currentUser.bookmarks.filter(x=>x!==id):currentUser.bookmarks.push(id);saveCurrentUser();renderDashboard()}
function filterBooks(){const q=(document.getElementById("bookSearch")?.value||"").toLowerCase();const filtered=getData(STORAGE.books).filter(b=>b.title.toLowerCase().includes(q)||b.author.toLowerCase().includes(q)||b.category.toLowerCase().includes(q));document.getElementById("bookTable").innerHTML=bookRows(filtered)}
function requestBook(bookId){
  const books=getData(STORAGE.books),book=books.find(b=>b.id===bookId);if(!book||book.available<1){alert("This book is currently unavailable.");return}
  const records=getData(STORAGE.records);if(records.some(r=>r.bookId===bookId&&r.userId===currentUser.id&&["Pending","Issued"].includes(r.status))){alert("You already have a pending request or active issue for this book.");return}
  records.push({id:Date.now(),bookId,userId:currentUser.id,userName:currentUser.name,userRole:currentUser.role,bookTitle:book.title,requestDate:todayISO(),status:"Pending",issueDate:"",dueDate:"",returnDate:"",fine:0});setData(STORAGE.records,records);renderDashboard();alert("Book request sent to the librarian.");
}
function memberRecords(records){
  if(!records.length)return `<p class="empty">You have not requested any books yet.</p>`;
  return `<div class="table-wrap"><table><thead><tr><th>Book</th><th>Request date</th><th>Issue date</th><th>Due date</th><th>Return date</th><th>Fine</th><th>Status</th></tr></thead><tbody>${records.slice().reverse().map(r=>`<tr><td>${esc(r.bookTitle)}</td><td>${r.requestDate}</td><td>${r.issueDate||"—"}</td><td>${r.dueDate||"—"}</td><td>${r.returnDate||"—"}</td><td>₹${r.fine||0}</td><td><span class="status ${r.status.toLowerCase()}">${r.status}</span></td></tr>`).join("")}</tbody></table></div>`;
}
function memberDashboard(){
  const books=getData(STORAGE.books),records=getData(STORAGE.records).filter(r=>r.userId===currentUser.id),active=records.filter(r=>r.status==="Issued"),pending=records.filter(r=>r.status==="Pending"),overdue=active.filter(r=>r.dueDate<todayISO()),history=getData(STORAGE.history).filter(h=>h.userId===currentUser.id),saved=books.filter(b=>(currentUser.bookmarks||[]).includes(b.id));
  const notices=[...pending.map(r=>`Your request for “${r.bookTitle}” is awaiting librarian approval.`),...active.map(r=>r.dueDate<todayISO()?`“${r.bookTitle}” is overdue. Please return it as soon as possible.`:`“${r.bookTitle}” is due on ${r.dueDate}.`)];
  return `<div class="dash-grid">${stat("Available titles",books.length)}${stat("My active issues",active.length)}${stat("Pending requests",pending.length)}${stat("Overdue books",overdue.length)}</div>
  <div class="panel"><div class="panel-head"><h2>Explore library books</h2></div><div class="search-row"><input id="bookSearch" class="control" placeholder="Search by book name or author..." oninput="filterBooks()"><button class="btn btn-primary" onclick="filterBooks()">Search</button></div><div class="table-wrap"><table><thead><tr><th>Book title</th><th>Author</th><th>Category</th><th>Available</th><th>Status</th><th>Action</th></tr></thead><tbody id="bookTable">${bookRows(books)}</tbody></table></div></div>
  <div class="two-panels"><div class="panel"><div class="panel-head"><h2>Saved books ☆</h2></div>${saved.length?`<div class="table-wrap"><table><thead><tr><th>Title</th><th>Author</th><th>Action</th></tr></thead><tbody>${saved.map(b=>`<tr><td>${esc(b.title)}</td><td>${esc(b.author)}</td><td><button class="small-btn" onclick="toggleBookmark(${b.id})">Remove</button></td></tr>`).join("")}</tbody></table></div>`:`<p class="empty">Save books from the catalogue to find them quickly.</p>`}</div>
  <div class="panel"><div class="panel-head"><h2>Notifications</h2></div>${notices.length?notices.map(n=>`<p class="notice">🔔 ${esc(n)}</p>`).join(""):`<p class="empty">You are all caught up. No new notifications.</p>`}</div></div>
  <div class="panel"><div class="panel-head"><h2>My book requests and issue records</h2></div>${memberRecords(records)}</div>
  <div class="panel"><div class="panel-head"><h2>Recently viewed books</h2></div>${history.length?`<ul class="history-list">${history.slice(0,6).map(h=>`<li>${esc(h.title)} <span>${h.date}</span></li>`).join("")}</ul>`:`<p class="empty">Books you view will appear here.</p>`}</div>
  <div class="notice">Late-return fines are calculated automatically at ₹${FINE_PER_DAY} per day when the librarian marks a book as returned.</div>`;
}
function librarianDashboard(){
  const books=getData(STORAGE.books),records=getData(STORAGE.records),users=getData(STORAGE.users),pending=records.filter(r=>r.status==="Pending"),issued=records.filter(r=>r.status==="Issued"),overdue=issued.filter(r=>r.dueDate<todayISO()),totalFines=records.reduce((n,r)=>n+(r.fine||0),0);
  return `<div class="dash-grid">${stat("Total book titles",books.length)}${stat("Registered members",users.filter(u=>u.role!=="librarian").length)}${stat("Pending requests",pending.length)}${stat("Overdue books",overdue.length)}</div>
  <div class="two-panels"><div class="panel"><div class="panel-head"><h2>Add a new book</h2></div><form onsubmit="addBook(event)"><div class="field"><label>Book title *</label><input class="control" id="newTitle" required></div><div class="field" style="margin-top:12px"><label>Author *</label><input class="control" id="newAuthor" required></div><div class="field" style="margin-top:12px"><label>Category *</label><input class="control" id="newCategory" required></div><div class="field" style="margin-top:12px"><label>Number of copies *</label><input class="control" id="newCopies" type="number" min="1" value="1" required></div><button class="btn btn-primary full">Add book</button></form></div>
  <div class="panel"><div class="panel-head"><h2>Library reports</h2></div><p class="empty">Total copies: <strong>${books.reduce((n,b)=>n+b.copies,0)}</strong><br>Available copies: <strong>${books.reduce((n,b)=>n+b.available,0)}</strong><br>Currently issued: <strong>${issued.length}</strong><br>Overdue issues: <strong>${overdue.length}</strong><br>Fines recorded: <strong>₹${totalFines}</strong></p><button class="btn btn-outline" onclick="exportRecords()">Export records as CSV</button></div></div>
  <div class="panel"><div class="panel-head"><h2>Pending book requests</h2></div>${pending.length?`<div class="table-wrap"><table><thead><tr><th>Member</th><th>Role</th><th>Book</th><th>Request date</th><th>Action</th></tr></thead><tbody>${pending.map(r=>`<tr><td>${esc(r.userName)}</td><td>${roleName(r.userRole)}</td><td>${esc(r.bookTitle)}</td><td>${r.requestDate}</td><td><button class="small-btn green" onclick="issueBook(${r.id})">Approve & issue</button><button class="small-btn red" onclick="rejectRequest(${r.id})">Reject</button></td></tr>`).join("")}</tbody></table></div>`:`<p class="empty">There are no pending requests.</p>`}</div>
  <div class="panel"><div class="panel-head"><h2>Issued books – return management</h2></div>${issued.length?`<div class="table-wrap"><table><thead><tr><th>Member</th><th>Book</th><th>Issue date</th><th>Due date</th><th>Action</th></tr></thead><tbody>${issued.map(r=>`<tr><td>${esc(r.userName)}</td><td>${esc(r.bookTitle)}</td><td>${r.issueDate}</td><td>${r.dueDate}</td><td><button class="small-btn green" onclick="returnBook(${r.id})">Mark returned</button></td></tr>`).join("")}</tbody></table></div>`:`<p class="empty">No books are currently issued.</p>`}</div>
  <div class="panel"><div class="panel-head"><h2>Book inventory</h2></div><div class="table-wrap"><table><thead><tr><th>Book title</th><th>Author</th><th>Category</th><th>Total copies</th><th>Available</th></tr></thead><tbody>${books.map(b=>`<tr><td>${esc(b.title)}</td><td>${esc(b.author)}</td><td>${esc(b.category)}</td><td>${b.copies}</td><td>${b.available}</td></tr>`).join("")}</tbody></table></div></div>
  <div class="panel"><div class="panel-head"><h2>All issue and return records</h2></div>${memberRecords(records)}</div>`;
}
function addBook(event){event.preventDefault();const books=getData(STORAGE.books),copies=Number(value("newCopies"));books.push({id:Date.now(),title:value("newTitle"),author:value("newAuthor"),category:value("newCategory"),copies,available:copies});setData(STORAGE.books,books);renderDashboard();alert("Book added to the library inventory.")}
function issueBook(recordId){
  const records=getData(STORAGE.records),r=records.find(x=>x.id===recordId),books=getData(STORAGE.books),b=r&&books.find(x=>x.id===r.bookId);if(!r||!b||b.available<1){alert("No copy is currently available to issue.");return}
  const due=prompt("Enter due date (YYYY-MM-DD):",new Date(Date.now()+14*86400000).toISOString().slice(0,10));if(!due)return;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(due)||Number.isNaN(Date.parse(due))||due<todayISO()){alert("Enter a valid due date that is today or later.");return}
  r.status="Issued";r.issueDate=todayISO();r.dueDate=due;b.available--;setData(STORAGE.records,records);setData(STORAGE.books,books);renderDashboard();
}
function returnBook(recordId){const records=getData(STORAGE.records),r=records.find(x=>x.id===recordId);if(!r||r.status!=="Issued")return;const books=getData(STORAGE.books),b=books.find(x=>x.id===r.bookId),returned=todayISO(),lateDays=Math.max(0,Math.floor((new Date(returned+"T00:00:00")-new Date(r.dueDate+"T00:00:00"))/86400000));r.returnDate=returned;r.fine=lateDays*FINE_PER_DAY;r.status="Returned";if(b)b.available=Math.min(b.copies,b.available+1);setData(STORAGE.records,records);setData(STORAGE.books,books);renderDashboard();alert(lateDays?`Book returned ${lateDays} day(s) late. Fine: ₹${r.fine}.`:"Book returned on time. No fine.")}
function rejectRequest(recordId){const records=getData(STORAGE.records),r=records.find(x=>x.id===recordId);if(r){r.status="Rejected";setData(STORAGE.records,records);renderDashboard()}}
function toggleProfile(){const panel=document.getElementById("profilePanel");panel.classList.toggle("hidden");if(!panel.classList.contains("hidden"))panel.innerHTML=profileHTML()}
function profileHTML(){
  const u=currentUser,details=[['Full name',u.name],['Email',u.email],['Account type',roleName(u.role)]];
  if(u.role==="student")details.push(['USN',u.usn],['Branch',u.branch],['Year',u.year],['Semester',u.semester]);
  if(u.role==="lecturer")details.push(['Branch / Department',u.branch]);
  if(u.role==="librarian")details.push(['Employee ID',u.employeeID],['Qualification',u.qualification],['Address',u.address]);
  return `<div class="panel profile-card"><div class="panel-head"><h2>My Profile</h2><button class="small-btn" onclick="toggleProfile()">Close</button></div><div class="profile-grid">${details.map(([k,v])=>`<div><small>${esc(k)}</small><strong>${esc(v||'—')}</strong></div>`).join('')}</div><div class="profile-actions"><button class="btn btn-primary" onclick="editProfile()">Edit profile</button><button class="btn btn-outline" onclick="changePassword()">Change password</button></div><p class="notice">Your profile details are stored in this browser for this demo. Never use a real or reused password here.</p></div>`;
}
function editProfile(){
  const name=prompt("Full name:",currentUser.name);if(name===null||!name.trim())return;currentUser.name=name.trim();
  if(currentUser.role==="student"){
    currentUser.usn=prompt("USN:",currentUser.usn)||currentUser.usn;currentUser.branch=prompt("Branch:",currentUser.branch)||currentUser.branch;currentUser.year=prompt("Year:",currentUser.year)||currentUser.year;currentUser.semester=prompt("Semester:",currentUser.semester)||currentUser.semester;
  }else if(currentUser.role==="lecturer")currentUser.branch=prompt("Branch / Department:",currentUser.branch)||currentUser.branch;
  else{currentUser.employeeID=prompt("Employee ID:",currentUser.employeeID)||currentUser.employeeID;currentUser.qualification=prompt("Qualification:",currentUser.qualification)||currentUser.qualification;currentUser.address=prompt("Address:",currentUser.address)||currentUser.address;}
  saveCurrentUser();renderDashboard();toggleProfile();
}
function changePassword(){const oldPass=prompt("Enter your current password:");if(oldPass===null)return;if(oldPass!==currentUser.password){alert("Current password is incorrect.");return}const next=prompt("Enter a new password (at least 6 characters):");if(!next||next.length<6){alert("Password must contain at least 6 characters.");return}const confirm=prompt("Confirm your new password:");if(next!==confirm){alert("Passwords do not match.");return}currentUser.password=next;saveCurrentUser();alert("Password updated. Use the new password next time you log in.");toggleProfile()}
function exportRecords(){const rows=[['Member','Role','Book','Request date','Issue date','Due date','Return date','Fine','Status'],...getData(STORAGE.records).map(r=>[r.userName,r.userRole,r.bookTitle,r.requestDate,r.issueDate,r.dueDate,r.returnDate,r.fine,r.status])];const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n');const blob=new Blob([csv],{type:'text/csv'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='digital-library-records.csv';a.click();URL.revokeObjectURL(url)}
// Restore a signed-in demo session after refresh.
const savedId=Number(localStorage.getItem(STORAGE.current));
if(savedId){currentUser=getData(STORAGE.users).find(u=>u.id===savedId)||null;if(currentUser){renderDashboard();showPage("dashboard")}else showPage("welcome")}else showPage("welcome");
const lastEmail=localStorage.getItem("dls_last_email");if(lastEmail&&document.getElementById("loginEmail"))document.getElementById("loginEmail").value=lastEmail;
let deferredInstallPrompt=null;
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();deferredInstallPrompt=event;const nav=document.getElementById("topNav");if(nav&&!document.getElementById("installAppButton")){const button=document.createElement("button");button.id="installAppButton";button.className="nav-link";button.textContent="Install App";button.addEventListener("click",async()=>{if(!deferredInstallPrompt)return;deferredInstallPrompt.prompt();await deferredInstallPrompt.userChoice;deferredInstallPrompt=null;button.remove()});nav.appendChild(button)}});
