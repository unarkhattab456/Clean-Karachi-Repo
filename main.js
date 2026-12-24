(() => {
  const STORAGE_KEYS = {
    complaints: "saaf_karachi_complaints_v1",
    pickups: "saaf_karachi_pickups_v1",
    volunteers: "saaf_karachi_volunteers_v1",
    points: "saaf_karachi_points_v1"
  };

  window.addEventListener("load", () => {
    const preloader = document.getElementById("preloader");
    setTimeout(() => preloader.classList.add("done"), 350);
  });

  const hamburger = document.getElementById("hamburger");
  const navMenu = document.getElementById("navMenu");
  hamburger.addEventListener("click", () => {
    const isOpen = navMenu.classList.toggle("open");
    hamburger.setAttribute("aria-expanded", String(isOpen));
  });
  navMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navMenu.classList.remove("open");
      hamburger.setAttribute("aria-expanded", "false");
    });
  });

  const i18n = {
    en: {
      loading: "Preparing Saaf Karachi...", headBranch: "Head Branch: Karachi, Pakistan",
      navHome: "Home", navAbout: "About", navServices: "Services", navGuide: "Recycling Guide",
      navProjects: "Projects", navBranches: "Branches", navVolunteer: "Volunteer", navContact: "Contact",
      reportGarbage: "Report Garbage", donate: "Donate"
    },
    ur: {
      loading: "صاف کراچی تیار ہو رہا ہے...", headBranch: "ہیڈ برانچ: کراچی، پاکستان",
      navHome: "ہوم", navAbout: "تعارف", navServices: "خدمات", navGuide: "ری سائیکلنگ گائیڈ",
      navProjects: "منصوبے", navBranches: "برانچز", navVolunteer: "رضاکار", navContact: "رابطہ",
      reportGarbage: "کچرا رپورٹ کریں", donate: "عطیہ دیں"
    }
  };
  let lang = "en";
  document.getElementById("langToggle").addEventListener("click", () => {
    lang = lang === "en" ? "ur" : "en";
    document.documentElement.dir = lang === "ur" ? "rtl" : "ltr";
    document.getElementById("langLabel").textContent = lang === "en" ? "UR / EN" : "EN / UR";
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.dataset.i18n;
      if (i18n[lang][key]) el.textContent = i18n[lang][key];
    });
  });

  const slides = Array.from(document.querySelectorAll(".slide"));
  const dotsContainer = document.getElementById("sliderDots");
  let slideIdx = 0;
  slides.forEach((_, idx) => {
    const dot = document.createElement("button");
    dot.setAttribute("aria-label", `Slide ${idx + 1}`);
    if (idx === 0) dot.classList.add("active");
    dot.addEventListener("click", () => goToSlide(idx));
    dotsContainer.appendChild(dot);
  });
  function goToSlide(idx) {
    slideIdx = (idx + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle("active", i === slideIdx));
    dotsContainer.querySelectorAll("button").forEach((d, i) => d.classList.toggle("active", i === slideIdx));
  }
  document.getElementById("prevSlide").addEventListener("click", () => goToSlide(slideIdx - 1));
  document.getElementById("nextSlide").addEventListener("click", () => goToSlide(slideIdx + 1));
  setInterval(() => goToSlide(slideIdx + 1), 6000);

  let countersStarted = false;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("visible");
      if (!countersStarted && entry.target.classList.contains("stats-section")) {
        countersStarted = true;
        document.querySelectorAll(".counter").forEach((el) => {
          const target = Number(el.dataset.target);
          let current = 0;
          const inc = target / 55;
          const timer = setInterval(() => {
            current += inc;
            if (current >= target) { el.textContent = target.toLocaleString(); clearInterval(timer); }
            else { el.textContent = Math.floor(current).toLocaleString(); }
          }, 20);
        });
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

  const sortRules = [
    { keys: ["bottle", "pet", "plastic", "can", "aluminum", "paper", "cardboard", "newspaper", "carton"], bin: "Blue Recycling Bin", tip: "Rinse and flatten before drop-off." },
    { keys: ["banana", "peel", "food", "tea", "leaf", "leaves", "organic", "compost", "vegetable"], bin: "Green Organic Bin", tip: "Suitable for composting or organic collection." },
    { keys: ["battery", "charger", "cable", "phone", "bulb", "e-waste", "electronic"], bin: "Yellow E-Waste Drop-Off", tip: "Never burn electronics or toss into storm drains." },
    { keys: ["glass", "syringe", "medicine", "paint", "chemical", "razor"], bin: "Red Hazardous Containment", tip: "Seal in rigid packaging and label clearly." }
  ];
  function runSorter(rawText) {
    const query = rawText.trim().toLowerCase();
    const resEl = document.getElementById("sortResult");
    if (!query) { resEl.textContent = "Please type an item name to check which bin it belongs in."; return; }
    const match = sortRules.find((r) => r.keys.some((k) => query.includes(k)));
    resEl.innerHTML = match
      ? `<strong>${match.bin}</strong> for "<em>${escapeHtml(rawText)}</em>" — ${match.tip}`
      : `<strong>General / Inspection Required</strong> for "<em>${escapeHtml(rawText)}</em>" — Confirm with your local Saaf Karachi marshal.`;
  }
  document.getElementById("sortBtn").addEventListener("click", () => runSorter(document.getElementById("sortInput").value));
  document.getElementById("sortInput").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); runSorter(e.target.value); } });
  document.querySelectorAll("#quickSortChips .chip").forEach((chip) => {
    chip.addEventListener("click", () => { document.getElementById("sortInput").value = chip.dataset.item; runSorter(chip.dataset.item); });
  });

  const statusFlow = ["Reported", "Assigned", "Cleared"];
  const defaultComplaints = [{ id: "SK-1042", name: "Sample Resident", phone: "0300-0000000", area: "Gulshan", desc: "Overflowing skip near Block 13-D market.", status: "Assigned", photo: "" }];
  function loadStorage(key, fallback) {
    try { const saved = JSON.parse(localStorage.getItem(key)); return Array.isArray(saved) ? saved : fallback; }
    catch { return fallback; }
  }
  let complaints = loadStorage(STORAGE_KEYS.complaints, defaultComplaints);
  let pendingPhoto = "";

  document.getElementById("repPhoto").addEventListener("change", (e) => {
    const file = e.target.files[0];
    const preview = document.getElementById("repPreview");
    if (!file) { pendingPhoto = ""; preview.style.display = "none"; return; }
    const reader = new FileReader();
    reader.onload = (ev) => { pendingPhoto = ev.target.result; preview.src = pendingPhoto; preview.style.display = "block"; };
    reader.readAsDataURL(file);
  });

  function renderComplaints() {
    localStorage.setItem(STORAGE_KEYS.complaints, JSON.stringify(complaints));
    const list = document.getElementById("complaintsList");
    list.innerHTML = complaints.length
      ? complaints.map((c) => `<div class="record-item"><div><strong>${escapeHtml(c.id)}</strong> • ${escapeHtml(c.area)} — <span class="badge">${escapeHtml(c.status)}</span><div class="sample-note">${escapeHtml(c.desc)}</div></div><button type="button" class="btn btn-outline-green btn-sm" data-advance="${escapeHtml(c.id)}">Advance Status</button></div>`).join("")
      : `<p class="sample-note">No complaints stored yet.</p>`;
  }

  document.getElementById("complaintsList").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-advance]");
    if (!btn) return;
    const item = complaints.find((c) => c.id === btn.dataset.advance);
    if (!item) return;
    item.status = statusFlow[(statusFlow.indexOf(item.status) + 1) % statusFlow.length];
    renderComplaints();
    document.getElementById("trackSingleResult").textContent = `${item.id} (${item.area}) is now: ${item.status}`;
  });

  document.getElementById("reportForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const feedback = document.getElementById("reportFeedback");
    const name = document.getElementById("repName").value.trim();
    const phone = document.getElementById("repPhone").value.trim();
    const area = document.getElementById("repArea").value;
    const desc = document.getElementById("repDesc").value.trim();
    if (!name || !phone || !area || !desc) { feedback.textContent = "Please complete all required fields."; feedback.classList.add("error"); return; }
    const id = `SK-${Math.floor(1000 + Math.random() * 9000)}`;
    complaints.unshift({ id, name, phone, area, desc, status: "Reported", photo: pendingPhoto });
    pendingPhoto = ""; document.getElementById("repPreview").style.display = "none"; e.target.reset();
    feedback.classList.remove("error"); feedback.textContent = `Report saved. Your Complaint ID is ${id}.`;
    document.getElementById("trackSingleResult").textContent = `${id} (${area}) — Status: Reported`;
    renderComplaints();
  });

  document.getElementById("trackIdBtn").addEventListener("click", () => {
    const query = document.getElementById("trackIdInput").value.trim().toUpperCase();
    const found = complaints.find((c) => c.id.toUpperCase() === query);
    document.getElementById("trackSingleResult").textContent = found ? `${found.id} • ${found.area} — Status: ${found.status} (${found.desc})` : "No complaint found with that ID.";
  });

  let pickups = loadStorage(STORAGE_KEYS.pickups, []);
  function renderPickups() {
    localStorage.setItem(STORAGE_KEYS.pickups, JSON.stringify(pickups));
    document.getElementById("pickupsList").innerHTML = pickups.length
      ? pickups.map((p) => `<div class="record-item"><div><strong>${escapeHtml(p.area)}</strong> — ${escapeHtml(p.material)}<div class="sample-note">${escapeHtml(p.name)} • ${escapeHtml(p.date)}</div></div></div>`).join("")
      : `<p class="sample-note">No pickup requests scheduled yet.</p>`;
  }
  document.getElementById("pickupForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const fb = document.getElementById("pickupFeedback");
    const name = document.getElementById("pickName").value.trim();
    const phone = document.getElementById("pickPhone").value.trim();
    const area = document.getElementById("pickArea").value;
    const date = document.getElementById("pickDate").value;
    const material = document.getElementById("pickMaterial").value;
    if (!name || !phone || !area || !date) { fb.textContent = "Please fill all required pickup fields."; fb.classList.add("error"); return; }
    pickups.unshift({ name, phone, area, date, material });
    e.target.reset(); fb.classList.remove("error"); fb.textContent = "Pickup request confirmed and saved locally.";
    renderPickups();
  });

  let sessionPoints = Number(localStorage.getItem(STORAGE_KEYS.points) || 0);
  function calcPoints() {
    const rate = Number(document.getElementById("calcMaterial").value);
    const weight = Math.max(0, Number(document.getElementById("calcWeight").value) || 0);
    const total = Math.round(rate * weight);
    document.getElementById("calcPointsValue").textContent = `${total} Eco Points (Session Total: ${sessionPoints})`;
    return total;
  }
  document.getElementById("calcMaterial").addEventListener("change", calcPoints);
  document.getElementById("calcWeight").addEventListener("input", calcPoints);
  document.getElementById("addCalcPointsBtn").addEventListener("click", () => {
    sessionPoints += calcPoints();
    localStorage.setItem(STORAGE_KEYS.points, String(sessionPoints));
    calcPoints();
  });

  const galleryItems = Array.from(document.querySelectorAll(".gallery-item"));
  document.querySelectorAll("#galleryFilters .filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#galleryFilters .filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const filter = btn.dataset.filter;
      galleryItems.forEach((item) => { item.style.display = filter === "all" || item.dataset.category === filter ? "" : "none"; });
    });
  });

  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  galleryItems.forEach((item) => {
    item.addEventListener("click", () => {
      const img = item.querySelector("img");
      lightboxImg.src = img.src; lightboxImg.alt = img.alt;
      lightboxCaption.textContent = item.querySelector("figcaption").textContent;
      lightbox.classList.add("open");
    });
  });
  document.getElementById("lightboxClose").addEventListener("click", () => lightbox.classList.remove("open"));
  lightbox.addEventListener("click", (e) => { if (e.target === lightbox) lightbox.classList.remove("open"); });

  const branches = [
    { name: "Gulshan", address: "Block 13-D Main Road, Gulshan-e-Iqbal (Sample)", phone: "+92 21 3555 0101", bbox: "67.07,24.91,67.14,24.95" },
    { name: "North Nazimabad", address: "Block H Market Link, North Nazimabad (Sample)", phone: "+92 21 3555 0102", bbox: "67.02,24.93,67.07,24.97" },
    { name: "Korangi", address: "Sector 21 Industrial Hub, Korangi (Sample)", phone: "+92 21 3555 0103", bbox: "67.11,24.81,67.19,24.86" },
    { name: "Saddar", address: "Abdullah Haroon Road, Saddar (Sample)", phone: "+92 21 3555 0104", bbox: "67.01,24.85,67.05,24.88" },
    { name: "Clifton", address: "Khayaban-e-Iqbal, Clifton (Sample)", phone: "+92 21 3555 0105", bbox: "67.01,24.80,67.06,24.84" },
    { name: "Malir", address: "National Highway Depot, Malir (Sample)", phone: "+92 21 3555 0106", bbox: "67.18,24.87,67.26,24.93" }
  ];
  function renderBranches(filter = "") {
    const q = filter.trim().toLowerCase();
    const matches = branches.filter((b) => b.name.toLowerCase().includes(q) || b.address.toLowerCase().includes(q));
    document.getElementById("branchesList").innerHTML = matches.length
      ? matches.map((b) => `<div class="branch-card" data-bbox="${b.bbox}" data-name="${b.name}"><strong>${b.name} Branch</strong><div class="sample-note">${b.address} • ${b.phone}</div></div>`).join("")
      : `<p class="sample-note">No matching branch found.</p>`;
  }
  document.getElementById("branchSearch").addEventListener("input", (e) => renderBranches(e.target.value));
  document.getElementById("branchesList").addEventListener("click", (e) => {
    const card = e.target.closest(".branch-card");
    if (!card) return;
    const [minLon, minLat, maxLon, maxLat] = card.dataset.bbox.split(",");
    document.getElementById("karachiMap").src = `https://www.openstreetmap.org/export/embed.html?bbox=${minLon}%2C${minLat}%2C${maxLon}%2C${maxLat}&layer=mapnik`;
    document.getElementById("mapFocusLabel").textContent = `Focused on ${card.dataset.name} Branch (Sample coordinates).`;
  });

  let volunteers = loadStorage(STORAGE_KEYS.volunteers, []);
  function renderVolunteers() {
    localStorage.setItem(STORAGE_KEYS.volunteers, JSON.stringify(volunteers));
    document.getElementById("volunteersList").innerHTML = volunteers.length
      ? volunteers.map((v) => `<div class="record-item"><div><strong>${escapeHtml(v.name)}</strong> — ${escapeHtml(v.role)}<div class="sample-note">${escapeHtml(v.area)} • ${escapeHtml(v.phone)}</div></div></div>`).join("")
      : `<p class="sample-note">No volunteers registered in local storage yet.</p>`;
  }
  document.getElementById("volunteerForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const fb = document.getElementById("volunteerFeedback");
    const name = document.getElementById("volName").value.trim();
    const phone = document.getElementById("volPhone").value.trim();
    const area = document.getElementById("volArea").value;
    const role = document.getElementById("volRole").value;
    if (!name || !phone || !area) { fb.textContent = "Please complete all required volunteer fields."; fb.classList.add("error"); return; }
    volunteers.unshift({ name, phone, area, role });
    e.target.reset(); fb.classList.remove("error"); fb.textContent = "Volunteer registration saved locally.";
    renderVolunteers();
  });

  document.querySelectorAll("#amountPills .amt-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#amountPills .amt-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("donateAmount").value = btn.dataset.amount;
    });
  });
  document.getElementById("donateForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const fb = document.getElementById("donateFeedback");
    const amount = Number(document.getElementById("donateAmount").value);
    const donor = document.getElementById("donateDonor").value.trim();
    if (!donor || amount < 100) { fb.textContent = "Enter a donor name and an amount of at least PKR 100."; fb.classList.add("error"); return; }
    e.target.reset(); fb.classList.remove("error"); fb.textContent = `Demo pledge recorded: PKR ${amount.toLocaleString()} from ${donor} (no real charge).`;
  });

  const testimonials = [
    { quote: '"Logging overflowing bins near our block took under a minute, and the weekend cleanup crew cleared the corner."', author: "Farhan Qureshi — Sample Resident, Gulshan" },
    { quote: '"Sorting PET bottles and cardboard at home made our lane cleaner and helped students learn practical recycling."', author: "Rubina Memon — Sample Teacher, North Nazimabad" },
    { quote: '"Clear complaint IDs make coordinating neighborhood drives far easier for our volunteer group."', author: "Danish Siddiqui — Sample Coordinator, Korangi" }
  ];
  let testIdx = 0;
  function renderTestimonial() {
    document.getElementById("testimonialQuote").textContent = testimonials[testIdx].quote;
    document.getElementById("testimonialAuthor").textContent = testimonials[testIdx].author;
  }
  document.getElementById("prevTest").addEventListener("click", () => { testIdx = (testIdx - 1 + testimonials.length) % testimonials.length; renderTestimonial(); });
  document.getElementById("nextTest").addEventListener("click", () => { testIdx = (testIdx + 1) % testimonials.length; renderTestimonial(); });

  document.querySelectorAll(".faq-q").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.parentElement;
      const open = item.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(open));
      btn.querySelector("span").textContent = open ? "−" : "+";
    });
  });

  document.getElementById("contactForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const fb = document.getElementById("contactFeedback");
    const name = document.getElementById("conName").value.trim();
    const email = document.getElementById("conEmail").value.trim();
    const msg = document.getElementById("conMsg").value.trim();
    if (!name || !email || !msg) { fb.textContent = "Please fill out your name, email, and message."; fb.classList.add("error"); return; }
    e.target.reset(); fb.classList.remove("error"); fb.textContent = "Message validated for demo submission. Thank you for reaching out.";
  });

  document.getElementById("newsletterForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const fb = document.getElementById("newsFeedback");
    const email = document.getElementById("newsEmail").value.trim();
    if (!email) { fb.textContent = "Enter a valid email address."; fb.classList.add("error"); return; }
    e.target.reset(); fb.classList.remove("error"); fb.textContent = "Subscribed (demo).";
  });

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  renderComplaints(); renderPickups(); renderVolunteers(); renderBranches(); calcPoints();
})();