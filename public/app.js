const studentGrid = document.querySelector("#studentGrid");
const jobList = document.querySelector("#jobList");
const dbStatus = document.querySelector("#dbStatus");
const studentForm = document.querySelector("#studentForm");
const jobForm = document.querySelector("#jobForm");
const studentMessage = document.querySelector("#studentMessage");
const jobMessage = document.querySelector("#jobMessage");
const refreshJobs = document.querySelector("#refreshJobs");
const API_BASE = "/api";

const studentImages = [
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=700&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=700&q=80",
  "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=700&q=80",
  "https://images.unsplash.com/photo-1527980965255-d3b416303d12?auto=format&fit=crop&w=700&q=80"
];

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

async function request(path, options) {
  const response = await fetch(`${API_BASE}${path}`, { headers: { "Content-Type": "application/json" }, ...options });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Something went wrong");
  return data;
}

function renderStudents(students) {
  if (!students.length) {
    studentGrid.innerHTML = '<div class="empty-state">No students yet. Add the first profile below.</div>';
    return;
  }
  studentGrid.innerHTML = students.map((student, index) => {
    const skills = (student.skills || []).slice(0, 4).map((skill) => `<span class="skill">${escapeHtml(skill)}</span>`).join("");
    return `<article class="student-card"><img src="${studentImages[index % studentImages.length]}" alt="${escapeHtml(student.name)}" /><div class="student-body"><h3>${escapeHtml(student.name)}</h3><p class="meta">${escapeHtml(student.branch)} - Year ${escapeHtml(student.year)} - CGPA ${escapeHtml(student.cgpa)}</p><p>${escapeHtml(student.status || "Open to opportunities")}</p><div class="skills">${skills}</div></div></article>`;
  }).join("");
}

function renderJobs(jobs) {
  if (!jobs.length) {
    jobList.innerHTML = '<div class="empty-state">No placement drives posted yet.</div>';
    return;
  }
  jobList.innerHTML = jobs.map((job) => `<article class="job-item"><div><h3>${escapeHtml(job.role)}</h3><p>${escapeHtml(job.company)} - ${escapeHtml(job.location)} - ${escapeHtml(job.type || "Full-time")}</p><p>${escapeHtml(job.eligibility || "Eligibility details will be shared by the placement cell.")}</p></div><strong class="package">${escapeHtml(job.package)}</strong></article>`).join("");
}

async function loadDashboard() {
  const dashboard = await request("/dashboard");
  document.querySelector("#statStudents").textContent = dashboard.totalStudents;
  document.querySelector("#statJobs").textContent = dashboard.totalJobs;
  document.querySelector("#statApplications").textContent = dashboard.totalApplications;
  document.querySelector("#statPlacementRate").textContent = `${dashboard.placementRate}%`;
}
async function loadStudents() { renderStudents(await request("/students")); }
async function loadJobs() { renderJobs(await request("/jobs")); }
async function checkHealth() {
  try { const health = await request("/health"); dbStatus.textContent = health.database === "connected" ? "MongoDB connected" : "Database offline"; }
  catch (_error) { dbStatus.textContent = "Database offline"; }
}

studentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(studentForm).entries());
  try { await request("/students", { method: "POST", body: JSON.stringify(payload) }); studentMessage.textContent = "Student profile saved."; studentForm.reset(); await Promise.all([loadStudents(), loadDashboard()]); }
  catch (error) { studentMessage.textContent = error.message; }
});

jobForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(jobForm).entries());
  try { await request("/jobs", { method: "POST", body: JSON.stringify(payload) }); jobMessage.textContent = "Placement role published."; jobForm.reset(); await Promise.all([loadJobs(), loadDashboard()]); }
  catch (error) { jobMessage.textContent = error.message; }
});

refreshJobs.addEventListener("click", loadJobs);
Promise.all([checkHealth(), loadDashboard(), loadStudents(), loadJobs()]).catch((error) => {
  dbStatus.textContent = "Start MongoDB and run npm start";
  studentGrid.innerHTML = `<div class="empty-state">${error.message}</div>`;
  jobList.innerHTML = '<div class="empty-state">Jobs will appear after the API connects.</div>';
});
