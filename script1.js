/* =========================================================
   NetCalc Pro — IPv4, Host VLSM & IPv6 Calculation Engine
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  // Navigation & Sidebar Toggle
  const sidebar = document.getElementById("sidebar");
  const sidebarOverlay = document.getElementById("sidebarOverlay");
  const menuToggle = document.getElementById("menuToggle");
  const navItems = document.querySelectorAll(".nav-item");
  const tabPanels = document.querySelectorAll(".tab-panel");
  const pageTitle = document.getElementById("pageTitle");

  const titles = {
    "ipv4-tab": "IPv4 & Host Subnet Calculator",
    "ipv6-tab": "IPv6 Subnet Calculator",
    "reference-tab": "CIDR Reference Table"
  };

  menuToggle.addEventListener("click", () => {
    sidebar.classList.toggle("open");
    sidebarOverlay.classList.toggle("open");
  });

  sidebarOverlay.addEventListener("click", () => {
    sidebar.classList.remove("open");
    sidebarOverlay.classList.remove("open");
  });

  navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-tab");
      navItems.forEach((b) => b.classList.remove("active"));
      tabPanels.forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(target).classList.add("active");
      pageTitle.textContent = titles[target] || "NetCalc Pro";
      sidebar.classList.remove("open");
      sidebarOverlay.classList.remove("open");
    });
  });

  // =========================================================
  // POPULATE DROPDOWNS & REFERENCE TABLE
  // =========================================================
  const cidrSelect = document.getElementById("cidrSelect");
  const referenceTableBody = document.getElementById("referenceTableBody");

  function cidrToMaskInt(cidr) {
    return cidr === 0 ? 0 : (~0 << (32 - cidr)) >>> 0;
  }

  function intToIp(int) {
    return [
      (int >>> 24) & 255,
      (int >>> 16) & 255,
      (int >>> 8) & 255,
      int & 255
    ].join(".");
  }

  function ipToInt(ip) {
    const parts = ip.trim().split(".");
    if (parts.length !== 4) return null;
    let res = 0;
    for (let i = 0; i < 4; i++) {
      if (!/^\d+$/.test(parts[i])) return null;
      const num = parseInt(parts[i], 10);
      if (num < 0 || num > 255) return null;
      res = (res << 8) | num;
    }
    return res >>> 0;
  }

  // Populate CIDR Dropdown (/1 to /32) & Reference Table
  for (let c = 1; c <= 32; c++) {
    const maskInt = cidrToMaskInt(c);
    const maskStr = intToIp(maskInt);
    const wildcardStr = intToIp((~maskInt) >>> 0);
    const total = Math.pow(2, 32 - c);
    const usable = c >= 31 ? 0 : total - 2;

    const opt = document.createElement("option");
    opt.value = c;
    opt.textContent = `/${c} — ${maskStr} (${usable.toLocaleString()} usable hosts)`;
    if (c === 24) opt.selected = true;
    cidrSelect.appendChild(opt);

    if (c >= 8) {
      let classDefault = "—";
      if (c === 8) classDefault = "Class A Default";
      if (c === 16) classDefault = "Class B Default";
      if (c === 24) classDefault = "Class C Default";

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>/${c}</strong></td>
        <td>${maskStr}</td>
        <td>${wildcardStr}</td>
        <td>${total.toLocaleString()}</td>
        <td>${usable.toLocaleString()}</td>
        <td>${classDefault}</td>
      `;
      referenceTableBody.appendChild(tr);
    }
  }

  // =========================================================
  // IPv4 & NEEDED HOSTS (VLSM) LOGIC
  // =========================================================
  let calcMode = "hosts"; // "hosts" or "cidr"
  const modeHostsBtn = document.getElementById("modeHostsBtn");
  const modeCidrBtn = document.getElementById("modeCidrBtn");
  const hostsInputGroup = document.getElementById("hostsInputGroup");
  const cidrInputGroup = document.getElementById("cidrInputGroup");
  const ipInput = document.getElementById("ipInput");
  const hostsInput = document.getElementById("hostsInput");
  const ipv4Form = document.getElementById("ipv4Form");
  const resetIpv4Btn = document.getElementById("resetIpv4Btn");
  const ipErrorMsg = document.getElementById("ipErrorMsg");

  modeHostsBtn.addEventListener("click", () => {
    calcMode = "hosts";
    modeHostsBtn.classList.add("active");
    modeCidrBtn.classList.remove("active");
    hostsInputGroup.classList.remove("hidden");
    cidrInputGroup.classList.add("hidden");
    if (ipInput.value.trim() && hostsInput.value.trim()) {
      calculateIPv4();
    }
  });

  modeCidrBtn.addEventListener("click", () => {
    calcMode = "cidr";
    modeCidrBtn.classList.add("active");
    modeHostsBtn.classList.remove("active");
    cidrInputGroup.classList.remove("hidden");
    hostsInputGroup.classList.add("hidden");
    if (ipInput.value.trim()) {
      calculateIPv4();
    }
  });

  function hostsToCidr(neededHosts) {
    for (let hostBits = 2; hostBits <= 30; hostBits++) {
      const usable = Math.pow(2, hostBits) - 2;
      if (usable >= neededHosts) {
        return 32 - hostBits;
      }
    }
    return 24;
  }

  function getIpClassAndType(ipInt) {
    const firstOctet = (ipInt >>> 24) & 255;
    const secondOctet = (ipInt >>> 16) & 255;

    let ipClass = "Class A";
    if (firstOctet >= 128 && firstOctet <= 191) ipClass = "Class B";
    else if (firstOctet >= 192 && firstOctet <= 223) ipClass = "Class C";
    else if (firstOctet >= 224 && firstOctet <= 239) ipClass = "Class D (Multicast)";
    else if (firstOctet >= 240) ipClass = "Class E (Experimental)";

    let ipType = "Public";
    if (
      firstOctet === 10 ||
      (firstOctet === 172 && secondOctet >= 16 && secondOctet <= 31) ||
      (firstOctet === 192 && secondOctet === 168)
    ) {
      ipType = "Private";
    } else if (firstOctet === 127) {
      ipType = "Loopback";
    } else if (firstOctet === 169 && secondOctet === 254) {
      ipType = "APIPA / Link-Local";
    }

    return { ipClass, ipType };
  }

  let latestPtText = "";
  let latestSummaryText = "";

  function resetIpv4Display() {
    latestPtText = "";
    latestSummaryText = "";
    ipErrorMsg.classList.add("hidden");

    // Reset KPI Cards
    document.getElementById("kpiHostBadge").textContent = "—";
    document.getElementById("kpiUsableHosts").textContent = "—";
    document.getElementById("kpiTotalHosts").textContent = "Enter an IP and host count to calculate";
    document.getElementById("kpiCidrBadge").textContent = "—";
    document.getElementById("kpiSubnetMask").textContent = "—";
    document.getElementById("kpiWildcard").textContent = "Wildcard Mask: —";
    document.getElementById("kpiClassBadge").textContent = "—";
    document.getElementById("kpiNetworkAddr").textContent = "—";
    document.getElementById("kpiBroadcastAddr").textContent = "Broadcast: —";
    document.getElementById("kpiHostRange").textContent = "—";
    document.getElementById("kpiTargetHostNote").textContent = "—";

    // Reset Technical Specs Table
    const specIds = [
      "specIp", "specNetwork", "specRange", "specBroadcast",
      "specTotalHosts", "specUsableHosts", "specMask", "specWildcard",
      "specBinaryMask", "specClassType", "specCidr", "specShort",
      "specBinaryId", "specIntegerId", "specHexId", "specArpa"
    ];
    specIds.forEach((id) => {
      document.getElementById(id).textContent = "—";
    });

    // Reset Subnets Table & Packet Tracer Guide
    document.getElementById("subnetsTableTitle").textContent = "Possible Subnets";
    document.getElementById("subnetsTableBody").innerHTML = "";
    document.getElementById("ptGuideContent").innerHTML =
      "<div>Enter an IPv4 address and required hosts above to generate a Cisco Packet Tracer verification guide.</div>";
  }

  function calculateIPv4() {
    const rawIp = ipInput.value.trim();
    if (!rawIp) {
      ipErrorMsg.classList.remove("hidden");
      return;
    }

    const ipInt = ipToInt(rawIp);
    if (ipInt === null) {
      ipErrorMsg.classList.remove("hidden");
      return;
    }
    ipErrorMsg.classList.add("hidden");

    let cidr = 24;
    const parsedHosts = parseInt(hostsInput.value, 10);
    let neededHosts = isNaN(parsedHosts) ? 1 : parsedHosts;

    if (calcMode === "hosts") {
      if (isNaN(parsedHosts) || parsedHosts < 1) {
        hostsInput.focus();
        return;
      }
      if (neededHosts > 16777214) neededHosts = 16777214;
      cidr = hostsToCidr(neededHosts);
      cidrSelect.value = cidr;
    } else {
      cidr = parseInt(cidrSelect.value, 10);
    }

    const maskInt = cidrToMaskInt(cidr);
    const wildcardInt = (~maskInt) >>> 0;
    const networkInt = (ipInt & maskInt) >>> 0;
    const broadcastInt = (networkInt | wildcardInt) >>> 0;

    const totalHosts = Math.pow(2, 32 - cidr);
    const usableHosts = cidr >= 31 ? 0 : totalHosts - 2;

    const firstUsableInt = cidr >= 31 ? networkInt : (networkInt + 1) >>> 0;
    const lastUsableInt = cidr >= 31 ? broadcastInt : (broadcastInt - 1) >>> 0;

    const networkStr = intToIp(networkInt);
    const broadcastStr = intToIp(broadcastInt);
    const maskStr = intToIp(maskInt);
    const wildcardStr = intToIp(wildcardInt);
    const rangeStr = cidr >= 31 ? "None (Point-to-Point)" : `${intToIp(firstUsableInt)} - ${intToIp(lastUsableInt)}`;

    const { ipClass, ipType } = getIpClassAndType(ipInt);

    // Binary & Hex Representations
    const binaryMask = [
      ((maskInt >>> 24) & 255).toString(2).padStart(8, "0"),
      ((maskInt >>> 16) & 255).toString(2).padStart(8, "0"),
      ((maskInt >>> 8) & 255).toString(2).padStart(8, "0"),
      (maskInt & 255).toString(2).padStart(8, "0")
    ].join(".");

    const binaryId = ipInt.toString(2).padStart(32, "0");
    const hexId = "0x" + ipInt.toString(16).padStart(8, "0");
        const arpa = rawIp.split(".").reverse().join(".") + ".in-addr.arpa";

    // Target Nth host IP
    const targetHostOffset = calcMode === "hosts" ? Math.min(neededHosts, usableHosts) : Math.min(10, usableHosts);
    const targetHostIp = cidr >= 31 ? networkStr : intToIp((networkInt + targetHostOffset) >>> 0);

    // Update KPI Cards
    document.getElementById("kpiHostBadge").textContent =
      calcMode === "hosts" ? `Fits ${neededHosts.toLocaleString()} Hosts` : `CIDR /${cidr}`;
    document.getElementById("kpiUsableHosts").textContent = `${usableHosts.toLocaleString()} Hosts`;
    document.getElementById("kpiTotalHosts").textContent = `Total block size: ${totalHosts.toLocaleString()} addresses (2 reserved)`;

    document.getElementById("kpiCidrBadge").textContent = `/${cidr}`;
    document.getElementById("kpiSubnetMask").textContent = maskStr;
    document.getElementById("kpiWildcard").textContent = `Wildcard Mask: ${wildcardStr}`;

    document.getElementById("kpiClassBadge").textContent = `${ipClass} • ${ipType}`;
    document.getElementById("kpiNetworkAddr").textContent = networkStr;
    document.getElementById("kpiBroadcastAddr").textContent = `Broadcast: ${broadcastStr}`;

    document.getElementById("kpiHostRange").textContent = rangeStr;
    document.getElementById("kpiTargetHostNote").textContent =
      cidr >= 31 ? "Point-to-point link" : `Host #${targetHostOffset} IP: ${targetHostIp}`;

    // Update Technical Specs Table
    document.getElementById("specIp").textContent = rawIp;
    document.getElementById("specNetwork").textContent = networkStr;
    document.getElementById("specRange").textContent = rangeStr;
    document.getElementById("specBroadcast").textContent = broadcastStr;
    document.getElementById("specTotalHosts").textContent = totalHosts.toLocaleString();
    document.getElementById("specUsableHosts").textContent = usableHosts.toLocaleString();
    document.getElementById("specMask").textContent = maskStr;
    document.getElementById("specWildcard").textContent = wildcardStr;
    document.getElementById("specBinaryMask").textContent = binaryMask;
    document.getElementById("specClassType").textContent = `${ipClass} / ${ipType}`;
    document.getElementById("specCidr").textContent = `/${cidr}`;
    document.getElementById("specShort").textContent = `${networkStr} /${cidr}`;
    document.getElementById("specBinaryId").textContent = binaryId;
    document.getElementById("specIntegerId").textContent = ipInt.toString();
    document.getElementById("specHexId").textContent = hexId;
    document.getElementById("specArpa").textContent = arpa;

    latestSummaryText = `NetCalc Pro Summary (${networkStr}/${cidr})\nNetwork: ${networkStr}\nMask: ${maskStr}\nUsable Range: ${rangeStr}\nBroadcast: ${broadcastStr}\nUsable Hosts: ${usableHosts}`;

    // Render Neighboring Subnets Table
    renderSubnetsTable(networkInt, cidr);

    // Render Packet Tracer Guide
    const firstIpStr = intToIp(firstUsableInt);
    latestPtText = `PC1 IP: ${firstIpStr} | Mask: ${maskStr}\nPC2 (Host #${targetHostOffset}) IP: ${targetHostIp} | Mask: ${maskStr}\nCommand: ping ${targetHostIp}`;

    document.getElementById("ptGuideContent").innerHTML = `
      <div>1. Place <span class="cmd-highlight">1 Switch (2960)</span> and <span class="cmd-highlight">2 PCs</span> in Cisco Packet Tracer and connect them with Copper Straight-Through cables.</div>
      <div>2. Configure <strong>PC1 (First Host)</strong> &rarr; IPv4 Address: <span class="cmd-green">${firstIpStr}</span> | Subnet Mask: <span class="cmd-green">${maskStr}</span></div>
      <div>3. Configure <strong>PC2 (Host #${targetHostOffset})</strong> &rarr; IPv4 Address: <span class="cmd-green">${targetHostIp}</span> | Subnet Mask: <span class="cmd-green">${maskStr}</span></div>
      <div>4. Open <strong>PC1 Desktop &rarr; Command Prompt</strong> and run: <span class="cmd-highlight">ping ${targetHostIp}</span></div>
    `;
  }

  function renderSubnetsTable(activeNetworkInt, cidr) {
    const tbody = document.getElementById("subnetsTableBody");
    const title = document.getElementById("subnetsTableTitle");
    tbody.innerHTML = "";

    // Determine parent /24 or /16 block to list neighboring subnets cleanly
    const baseCidr = cidr >= 24 ? 24 : cidr >= 16 ? 16 : 8;
    const baseMask = cidrToMaskInt(baseCidr);
    const parentStart = (activeNetworkInt & baseMask) >>> 0;
    const step = Math.pow(2, 32 - cidr);
    const maxRows = Math.min(64, Math.pow(2, cidr - baseCidr));

    const parentParts = intToIp(parentStart).split(".");
    const prefixLabel =
      baseCidr === 24
        ? `${parentParts[0]}.${parentParts[1]}.${parentParts[2]}.*`
        : `${parentParts[0]}.${parentParts[1]}.*.*`;
    title.textContent = `Possible /${cidr} Subnets in ${prefixLabel} (Showing ${maxRows})`;

    for (let i = 0; i < maxRows; i++) {
      const subNet = (parentStart + i * step) >>> 0;
      const subBcast = (subNet + step - 1) >>> 0;
      const isCurrent = subNet === activeNetworkInt;
      const range =
        cidr >= 31
          ? "N/A"
          : `${intToIp((subNet + 1) >>> 0)} - ${intToIp((subBcast - 1) >>> 0)}`;

      const tr = document.createElement("tr");
      if (isCurrent) tr.classList.add("active-subnet-row");
      tr.innerHTML = `
        <td>${i + 1}</td>
        <td>${intToIp(subNet)}</td>
        <td>${range}</td>
        <td>${intToIp(subBcast)}</td>
        <td>${
          isCurrent
            ? '<span class="kpi-badge badge-blue">Selected Subnet</span>'
            : '<span class="kpi-badge badge-green">Available</span>'
        }</td>
      `;
      tbody.appendChild(tr);
    }
  }

  // Filter Subnets Table
  document.getElementById("subnetSearchInput").addEventListener("input", (e) => {
    const term = e.target.value.toLowerCase();
    const rows = document.querySelectorAll("#subnetsTableBody tr");
    rows.forEach((row) => {
      row.style.display = row.textContent.toLowerCase().includes(term) ? "" : "none";
    });
  });

  ipv4Form.addEventListener("submit", (e) => {
    e.preventDefault();
    calculateIPv4();
  });

  cidrSelect.addEventListener("change", () => {
    if (ipInput.value.trim()) calculateIPv4();
  });

  resetIpv4Btn.addEventListener("click", () => {
    ipInput.value = "";
    hostsInput.value = "";
    cidrSelect.value = "24";
    resetIpv4Display();
  });

  // Copy Buttons
  document.getElementById("copyAllSpecsBtn").addEventListener("click", function () {
    if (!latestSummaryText) return;
    navigator.clipboard.writeText(latestSummaryText);
    this.textContent = "Copied!";
    setTimeout(() => (this.textContent = "Copy Summary"), 1500);
  });

  document.getElementById("copyPtBtn").addEventListener("click", function () {
    if (!latestPtText) return;
    navigator.clipboard.writeText(latestPtText);
    this.textContent = "Copied!";
    setTimeout(() => (this.textContent = "Copy Ping Test"), 1500);
  });

  // =========================================================
  // IPv6 SUBNET CALCULATOR LOGIC
  // =========================================================
  const ipv6PrefixSelect = document.getElementById("ipv6PrefixSelect");
  for (let p = 16; p <= 128; p += 4) {
    const opt = document.createElement("option");
    opt.value = p;
    opt.textContent = `/${p}`;
    if (p === 64) opt.selected = true;
    ipv6PrefixSelect.appendChild(opt);
  }

  function expandIPv6(address) {
    let addr = address.trim().toLowerCase();
    if (addr.includes("::")) {
      const parts = addr.split("::");
      if (parts.length > 2) return null;
      const left = parts[0] ? parts[0].split(":") : [];
      const right = parts[1] ? parts[1].split(":") : [];
      const missing = 8 - (left.length + right.length);
      if (missing < 0) return null;
      const zeros = Array(missing).fill("0000");
      addr = [...left, ...zeros, ...right].join(":");
    }
    const groups = addr.split(":");
    if (groups.length !== 8) return null;
    for (const g of groups) {
      if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    }
    return groups.map((g) => g.padStart(4, "0"));
  }

  function calculateIPv6() {
    const rawV6 = document.getElementById("ipv6Input").value.trim();
    const prefix = parseInt(ipv6PrefixSelect.value, 10);
    const errBox = document.getElementById("ipv6ErrorMsg");

    const groups = expandIPv6(rawV6);
    if (!groups) {
      errBox.classList.remove("hidden");
      return;
    }
    errBox.classList.add("hidden");

    const fullBin = groups
      .map((g) => parseInt(g, 16).toString(2).padStart(16, "0"))
      .join("");
    const netBin = fullBin.slice(0, prefix).padEnd(128, "0");
    const endBin = fullBin.slice(0, prefix).padEnd(128, "1");

    const binToGroups = (binStr) => {
      const out = [];
      for (let i = 0; i < 128; i += 16) {
        out.push(parseInt(binStr.slice(i, i + 16), 2).toString(16).padStart(4, "0"));
      }
      return out.join(":");
    };

    const startAddr = binToGroups(netBin);
    const endAddr = binToGroups(endBin);
    const hostBits = 128 - prefix;
    const totalCount =
      hostBits === 0
        ? "1"
        : `${(BigInt(1) << BigInt(hostBits)).toLocaleString()} (2^${hostBits})`;

    let v6Type = "Global Unicast";
    if (groups[0] === "2001" && groups[1] === "0db8")
      v6Type = "Documentation Prefix (RFC 3849)";
    else if (groups[0].startsWith("fe80")) v6Type = "Link-Local Unicast";
    else if (groups[0].startsWith("fc") || groups[0].startsWith("fd"))
      v6Type = "Unique Local Address (ULA)";

    document.getElementById("v6InputDisplay").textContent = rawV6;
    document.getElementById("v6Expanded").textContent = groups.join(":");
    document.getElementById("v6Network").textContent = `${startAddr}/${prefix}`;
    document.getElementById("v6PrefixDisplay").textContent = `/${prefix}`;
    document.getElementById("v6Start").textContent = startAddr;
    document.getElementById("v6End").textContent = endAddr;
    document.getElementById("v6Total").textContent = totalCount;
    document.getElementById("v6Type").textContent = v6Type;
  }

  document.getElementById("ipv6Form").addEventListener("submit", (e) => {
    e.preventDefault();
    calculateIPv6();
  });

  // Start with an empty IPv4 calculator and calculate IPv6
  resetIpv4Display();
});
