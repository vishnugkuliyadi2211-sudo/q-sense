(() => {
  "use strict";

  const INITIAL_SERVICES = [
    {
      id: "id-card",
      name: "ID Card",
      description: "New card & replacement desk",
      prefix: "A",
      counterId: "c1",
      counterName: "Counter 1",
      avgMinutes: 4,
      currentServingNum: 2,
      waitingCount: 2,
      nextIssueNum: 5,
    },
    {
      id: "certificate",
      name: "Certificate",
      description: "Bonafide & transcript pickup",
      prefix: "B",
      counterId: "c2",
      counterName: "Counter 2",
      avgMinutes: 5,
      currentServingNum: 7,
      waitingCount: 3,
      nextIssueNum: 11,
    },
    {
      id: "fee-payment",
      name: "Fee Payment",
      description: "Receipt & clearance desk",
      prefix: "C",
      counterId: "c3",
      counterName: "Counter 3",
      avgMinutes: 3,
      currentServingNum: 12,
      waitingCount: 2,
      nextIssueNum: 15,
    },
    {
      id: "general",
      name: "General Inquiry",
      description: "Form review & guidance",
      prefix: "D",
      counterId: "c4",
      counterName: "Counter 4",
      avgMinutes: 4,
      currentServingNum: 4,
      waitingCount: 1,
      nextIssueNum: 6,
    },
  ];

  const INITIAL_COUNTERS = [
    { id: "c1", name: "Counter 1", serviceName: "ID Card", open: true },
    { id: "c2", name: "Counter 2", serviceName: "Certificate", open: true },
    { id: "c3", name: "Counter 3", serviceName: "Fee Payment", open: true },
    { id: "c4", name: "Counter 4", serviceName: "General Inquiry", open: true },
  ];

  const SAMPLE_HOURLY_ACTIVITY = [
    { label: "9 AM", count: 14, peak: false },
    { label: "10 AM", count: 31, peak: true },
    { label: "11 AM", count: 38, peak: true },
    { label: "12 PM", count: 29, peak: true },
    { label: "1 PM", count: 16, peak: false },
    { label: "2 PM", count: 24, peak: false },
    { label: "3 PM", count: 19, peak: false },
    { label: "4 PM", count: 10, peak: false },
  ];

  const state = {
    services: clone(INITIAL_SERVICES),
    counters: clone(INITIAL_COUNTERS),
    selectedServiceId: "id-card",
    visitorToken: null, // { serviceId, number, initialAhead }
  };

  // DOM References
  const navToggle = document.getElementById("nav-toggle");
  const primaryNav = document.getElementById("primary-nav");
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));

  const serviceOptionsEl = document.getElementById("visitor-service-options");
  const joinQueueBtn = document.getElementById("join-queue-btn");
  const resetDemoBtn = document.getElementById("reset-demo-btn");
  const visitorAdvanceBtn = document.getElementById("visitor-advance-btn");

  const visitorStatusPill = document.getElementById("visitor-status-pill");
  const visitorEmptyState = document.getElementById("visitor-empty-state");
  const visitorActiveState = document.getElementById("visitor-active-state");
  const activeTokenBanner = document.getElementById("active-token-banner");

  const visitorTokenCode = document.getElementById("visitor-token-code");
  const visitorTokenService = document.getElementById("visitor-token-service");
  const visitorNowServing = document.getElementById("visitor-now-serving");
  const visitorPosition = document.getElementById("visitor-position");
  const visitorAhead = document.getElementById("visitor-ahead");
  const visitorWait = document.getElementById("visitor-wait");
  const visitorProgressLabel = document.getElementById("visitor-progress-label");
  const visitorProgressPercent = document.getElementById("visitor-progress-percent");
  const visitorProgressBar = document.getElementById("visitor-progress-bar");
  const visitorProgressFill = document.getElementById("visitor-progress-fill");
  const visitorGuidance = document.getElementById("visitor-guidance");

  const staffSummaryPills = document.getElementById("staff-summary-pills");
  const staffQueueRows = document.getElementById("staff-queue-rows");
  const staffCounterList = document.getElementById("staff-counter-list");
  const busyPeriodChart = document.getElementById("busy-period-chart");

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function formatToken(prefix, num) {
    return `${prefix}-${String(num).padStart(2, "0")}`;
  }

  function getService(serviceId) {
    return state.services.find((svc) => svc.id === serviceId);
  }

  function getCounter(counterId) {
    return state.counters.find((cnt) => cnt.id === counterId);
  }

  function renderServiceOptions() {
    serviceOptionsEl.innerHTML = "";

    state.services.forEach((svc) => {
      const isSelected = state.selectedServiceId === svc.id;
      const counter = getCounter(svc.counterId);
      const statusSuffix = counter && !counter.open ? " · Counter paused" : "";

      const label = document.createElement("label");
      label.className = `service-option${isSelected ? " is-selected" : ""}`;

      const input = document.createElement("input");
      input.type = "radio";
      input.name = "sample-service";
      input.value = svc.id;
      input.checked = isSelected;
      input.addEventListener("change", () => {
        state.selectedServiceId = svc.id;
        renderServiceOptions();
      });

      const title = document.createElement("span");
      title.className = "service-title";
      title.textContent = svc.name;

      const meta = document.createElement("span");
      meta.className = "service-meta";
      meta.textContent = `${svc.waitingCount} waiting · ~${svc.avgMinutes} min/token${statusSuffix}`;

      label.append(input, title, meta);
      serviceOptionsEl.appendChild(label);
    });
  }

  function joinQueue() {
    const svc = getService(state.selectedServiceId);
    if (!svc) return;

    const assignedNum = svc.nextIssueNum;
    svc.nextIssueNum += 1;
    svc.waitingCount += 1;

    const peopleAhead = Math.max(0, assignedNum - svc.currentServingNum - 1);

    state.visitorToken = {
      serviceId: svc.id,
      number: assignedNum,
      initialAhead: Math.max(1, peopleAhead),
    };

    renderAll();
  }

  function advanceServiceQueue(serviceId) {
    const svc = getService(serviceId);
    if (!svc) return;

    const counter = getCounter(svc.counterId);
    if (counter && !counter.open) return;
    if (svc.waitingCount <= 0) return;

    svc.currentServingNum += 1;
    svc.waitingCount = Math.max(0, svc.waitingCount - 1);

    renderAll();
  }

  function toggleCounter(counterId) {
    const counter = getCounter(counterId);
    if (!counter) return;
    counter.open = !counter.open;
    renderAll();
  }

  function resetDemo() {
    state.services = clone(INITIAL_SERVICES);
    state.counters = clone(INITIAL_COUNTERS);
    state.selectedServiceId = "id-card";
    state.visitorToken = null;
    renderAll();
  }

  function renderVisitorStatus() {
    const token = state.visitorToken;

    if (!token) {
      visitorEmptyState.hidden = false;
      visitorActiveState.hidden = true;
      visitorStatusPill.textContent = "Not in queue";
      visitorStatusPill.className = "status-pill";
      return;
    }

    const svc = getService(token.serviceId);
    if (!svc) return;

    const counter = getCounter(svc.counterId);
    const isPaused = counter ? !counter.open : false;

    visitorEmptyState.hidden = true;
    visitorActiveState.hidden = false;

    const diff = token.number - svc.currentServingNum;
    const isTurn = diff <= 0;
    const peopleAhead = Math.max(0, diff - 1);
    const position = Math.max(0, diff);
    const estWaitMinutes = isTurn ? 0 : (peopleAhead + 1) * svc.avgMinutes;

    const progressRaw = isTurn
      ? 100
      : Math.round(((token.initialAhead - peopleAhead) / (token.initialAhead + 1)) * 100);
    const progressPercent = Math.min(100, Math.max(12, progressRaw));

    visitorTokenCode.textContent = formatToken(svc.prefix, token.number);
    visitorTokenService.textContent = `${svc.name} · ${svc.counterName}`;
    visitorNowServing.textContent = formatToken(svc.prefix, svc.currentServingNum);

    visitorPosition.textContent = isTurn ? "Now" : `#${position}`;
    visitorAhead.textContent = String(peopleAhead);
    visitorWait.textContent = isTurn ? "0 min" : `~${estWaitMinutes} min`;

    visitorProgressBar.setAttribute("aria-valuenow", String(progressPercent));
    visitorProgressFill.style.width = `${progressPercent}%`;
    visitorProgressPercent.textContent = `${progressPercent}%`;

    activeTokenBanner.classList.toggle("is-turn", isTurn);

    if (isTurn) {
      visitorStatusPill.textContent = "Your turn now";
      visitorStatusPill.className = "status-pill is-ready";
      visitorProgressLabel.textContent = "Called to counter";
      visitorGuidance.textContent = `Your token ${formatToken(svc.prefix, token.number)} is now being served at ${svc.counterName}.`;
      visitorAdvanceBtn.disabled = true;
      visitorAdvanceBtn.textContent = "Your turn has been called";
    } else if (peopleAhead <= 1) {
      visitorStatusPill.textContent = "Turn is near";
      visitorStatusPill.className = "status-pill is-near";
      visitorProgressLabel.textContent = "Almost your turn";
      visitorGuidance.textContent = isPaused
        ? `${svc.counterName} is currently paused in the staff demo. Resume it below or wait for reopening.`
        : `Only ${peopleAhead === 0 ? "the current visitor" : "1 person"} ahead of you. Please head near ${svc.counterName}.`;
      visitorAdvanceBtn.disabled = isPaused;
      visitorAdvanceBtn.textContent = isPaused
        ? `${svc.counterName} paused`
        : "Advance queue (simulate next call)";
    } else {
      visitorStatusPill.textContent = "Waiting in queue";
      visitorStatusPill.className = "status-pill is-waiting";
      visitorProgressLabel.textContent = "Moving toward your turn";
      visitorGuidance.textContent = isPaused
        ? `${svc.counterName} is currently paused in the staff demo. Resume it in the Staff Dashboard below to advance.`
        : "You can step away from the waiting area and return when 1 person remains ahead.";
      visitorAdvanceBtn.disabled = isPaused;
      visitorAdvanceBtn.textContent = isPaused
        ? `${svc.counterName} paused`
        : "Advance queue (simulate next call)";
    }
  }

  function renderStaffDashboard() {
    const openCountersCount = state.counters.filter((c) => c.open).length;
    const totalWaiting = state.services.reduce((sum, s) => sum + s.waitingCount, 0);

    staffSummaryPills.innerHTML = `
      <span class="summary-pill"><strong>${openCountersCount}/${state.counters.length}</strong> Counters Open</span>
      <span class="summary-pill"><strong>${totalWaiting}</strong> Sample Visitors Waiting</span>
      <span class="summary-pill"><strong>${state.services.length}</strong> Active Services</span>
    `;

    staffQueueRows.innerHTML = "";
    state.services.forEach((svc) => {
      const counter = getCounter(svc.counterId);
      const isOpen = counter ? counter.open : true;

      const row = document.createElement("tr");

      const nameCell = document.createElement("td");
      nameCell.innerHTML = `<strong>${svc.name}</strong>`;

      const counterCell = document.createElement("td");
      counterCell.textContent = isOpen ? svc.counterName : `${svc.counterName} (Paused)`;

      const servingCell = document.createElement("td");
      servingCell.innerHTML = `<span class="token-chip">${formatToken(svc.prefix, svc.currentServingNum)}</span>`;

      const waitingCell = document.createElement("td");
      waitingCell.textContent = String(svc.waitingCount);

      const avgCell = document.createElement("td");
      avgCell.textContent = `~${svc.avgMinutes} min`;

      const actionCell = document.createElement("td");
      const callBtn = document.createElement("button");
      callBtn.type = "button";
      callBtn.className = "btn btn-primary btn-sm";
      callBtn.textContent = "Call next";
      callBtn.setAttribute("aria-label", `Call next token for ${svc.name}`);
      callBtn.disabled = !isOpen || svc.waitingCount === 0;
      callBtn.addEventListener("click", () => advanceServiceQueue(svc.id));
      actionCell.appendChild(callBtn);

      row.append(nameCell, counterCell, servingCell, waitingCell, avgCell, actionCell);
      staffQueueRows.appendChild(row);
    });

    staffCounterList.innerHTML = "";
    state.counters.forEach((cnt) => {
      const li = document.createElement("li");
      li.className = "counter-item";

      const info = document.createElement("div");
      info.className = "counter-info";
      info.innerHTML = `<strong>${cnt.name}</strong><span>Assigned: ${cnt.serviceName}</span>`;

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = `counter-toggle ${cnt.open ? "is-open" : "is-paused"}`;
      toggleBtn.setAttribute("aria-pressed", String(cnt.open));
      toggleBtn.setAttribute("aria-label", `Toggle ${cnt.name} status, currently ${cnt.open ? "Open" : "Paused"}`);
      toggleBtn.textContent = cnt.open ? "Open" : "Paused";
      toggleBtn.addEventListener("click", () => toggleCounter(cnt.id));

      li.append(info, toggleBtn);
      staffCounterList.appendChild(li);
    });
  }

  function renderBusyPeriodChart() {
    const maxCount = Math.max(...SAMPLE_HOURLY_ACTIVITY.map((d) => d.count));
    busyPeriodChart.innerHTML = "";

    SAMPLE_HOURLY_ACTIVITY.forEach((item) => {
      const col = document.createElement("div");
      col.className = "chart-col";

      const value = document.createElement("span");
      value.className = "chart-value";
      value.textContent = String(item.count);

      const bar = document.createElement("div");
      bar.className = `chart-bar${item.peak ? " is-peak" : ""}`;
      const heightPct = Math.max(12, Math.round((item.count / maxCount) * 100));
      bar.style.height = `${heightPct}%`;
      bar.title = `${item.label}: ${item.count} sample tokens`;

      const label = document.createElement("span");
      label.className = "chart-label";
      label.textContent = item.label;

      col.append(value, bar, label);
      busyPeriodChart.appendChild(col);
    });
  }

  function renderAll() {
    renderServiceOptions();
    renderVisitorStatus();
    renderStaffDashboard();
  }

  // Mobile Menu Behavior
  function closeMobileNav() {
    primaryNav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
  }

  navToggle.addEventListener("click", () => {
    const isOpen = primaryNav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      closeMobileNav();
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && primaryNav.classList.contains("is-open")) {
      closeMobileNav();
      navToggle.focus();
    }
  });

  // Active Nav Section Highlighting
  if ("IntersectionObserver" in window) {
    const sections = navLinks
      .map((link) => document.querySelector(link.getAttribute("href")))
      .filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            navLinks.forEach((link) => {
              const matches = link.getAttribute("href") === `#${entry.target.id}`;
              link.classList.toggle("is-active", matches);
            });
          }
        });
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );

    sections.forEach((sec) => observer.observe(sec));
  }

  // Demo Action Bindings
  joinQueueBtn.addEventListener("click", joinQueue);
  resetDemoBtn.addEventListener("click", resetDemo);
  visitorAdvanceBtn.addEventListener("click", () => {
    if (state.visitorToken) {
      advanceServiceQueue(state.visitorToken.serviceId);
    }
  });

  // Initial Render
  renderBusyPeriodChart();
  renderAll();
})();
