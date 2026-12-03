# NetCalc Pro

**NetCalc Pro** is a browser-based IPv4/IPv6 subnet calculator and network engineering reference tool built with vanilla HTML, CSS, and JavaScript. Designed for network students and engineers, it supports Variable Length Subnet Masking (VLSM) by required host count or CIDR prefix, full 128-bit IPv6 address expansion, and automated Cisco Packet Tracer verification guides.

---

## Features

### 1. IPv4 & Host Capacity Calculator (VLSM)
- **Dual Calculation Modes:** Calculate subnets either by **Required Usable Hosts** or directly by **CIDR Prefix** (`/1` to `/32`).
- **KPI Summary Dashboard:** Instant breakdown of usable host capacity, subnet mask, wildcard mask, network/broadcast addresses, and assignable IP ranges.
- **Complete Technical Breakdown:** Displays binary subnet masks, IP class and type (Public, Private, Loopback, APIPA), 32-bit binary ID, integer ID, hexadecimal ID, and reverse DNS (`in-addr.arpa`).
- **Neighboring Subnets Table:** Generates and filters neighboring subnet blocks within the parent network.
- **Cisco Packet Tracer Verification Guide:** Automatically generates a ready-to-use Switch + 2 PC topology setup and `ping` verification command for lab testing, with one-click copy support.

### 2. IPv6 Subnet Calculator
- **128-Bit Address Expansion:** Expands compressed IPv6 addresses (`::`) into full 8-group hexadecimal notation.
- **Prefix & Range Analysis:** Computes network prefixes (`/16` to `/128`), start/end address boundaries, total interface counts (\(2^{128 - \text{prefix}}\)), and address classification (Global Unicast, Link-Local, Unique Local, Documentation).

### 3. CIDR Reference Table
- Quick-lookup chart mapping CIDR prefixes (`/8` to `/32`) to subnet masks, wildcard masks, total addresses, usable host counts, and classful defaults.

---

## Project Structure

```text
NetCalc/
├── index1.html     # Main dashboard layout and module tabs
├── style1.css      # Responsive dashboard styling
├── script1.js      # IPv4 VLSM, IPv6 expansion, and UI logic
├── LICENSE         # MIT License
└── README.md       # Project documentation
```

---

## Getting Started

No build tools, package managers, or backend servers are required.

1. **Clone the repository:**
   ```bash
   git clone https://github.com/icel-ramos/NetCalc.git
   cd NetCalc
   ```
2. **Run locally:**
   Open `index1.html` directly in any modern web browser (Chrome, Edge, Firefox, Safari), or serve it with a local static server such as VS Code Live Server.

---

## Usage

1. **IPv4 Calculator:** Enter a valid IPv4 address (e.g., `192.168.1.0`), choose **By Needed Hosts** or **By CIDR Prefix**, enter your value, and click **Calculate Subnet**.
2. **IPv6 Calculator:** Switch to the **IPv6 Subnet Calculator** module in the sidebar, enter an IPv6 address, select a prefix length, and click **Calculate IPv6**.
3. **Reference Table:** Open **CIDR Reference Table** to view standard subnet masks and usable host capacities.

---

## License

This project is open source and available under the [MIT License](LICENSE).
