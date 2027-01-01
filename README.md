# VoltTwin — Real-Time EV Powertrain Digital Twin & Autonomous Fault-Isolation Engine

VoltTwin is a locally runnable, offline-capable Software-in-the-Loop (SIL) digital twin and SCADA engineering bench for electric vehicle powertrains. Built for early-stage thermal validation, power-electronics stress testing, and predictive fault isolation, VoltTwin pairs a 10 Hz coupled physics plant with an unsupervised `IsolationForest` anomaly detector and a 60 fps interactive CAD-cutaway HMI.

Developed by **Team VoltTwin (B.Tech ECE, CMRIT Hyderabad)** for the CMRIT Hackathon 2027 (*Connected World — IoT/Edge | Manufacturing*).

---

## System Architecture

VoltTwin decouples telemetry generation, anomaly detection, and visualization into three modular layers communicating over local loopback WebSockets (`127.0.0.1`) with zero external cloud or API dependencies:

1. **10 Hz Coupled Powertrain Physics Engine (`backend/main.py`)**
   Computes live electrochemical, power-electronic, electromechanical, and convective cooling states every 100 ms using lumped-parameter differential equations parameterized from published OEM vehicle specifications.
2. **Unsupervised ML Anomaly Engine & Protection Agent (`Scikit-Learn`)**
   Trains a 100-tree `IsolationForest` (`StandardScaler` + 1,500-sample per-vehicle healthy operating envelope) at startup and on every vehicle switch. Each 10 Hz frame is scored across 6 coupled features (`T_pack`, `T_inv`, `T_motor`, Cell #47 $\Delta V$, coolant $\Delta T$, and DC-link voltage ripple) in under 1 ms. Crossing the `0.65` anomaly threshold triggers closed-loop torque derating (down to 45%), 120% emergency cooling boost, OBD-II / SAE J2012 fault logging, and structured JSON maintenance work-order export.
3. **Engineering Bench SCADA Frontend (`frontend/src/App.jsx`)**
   Streams live WebSocket telemetry from `ws://127.0.0.1:8000/ws/telemetry` into a 60 fps interactive cutaway schematic and dual 30-second rolling oscilloscopes. If the Python backend is stopped or unavailable, the frontend seamlessly switches to an embedded **Local 10 Hz SIL Fallback Engine** so monitoring never blanks out.
4. **Hardware-in-the-Loop (HIL) Provision (`/api/ingest`)**
   Exposes a REST ingestion endpoint (`POST /api/ingest`) and `source_mode` toggle (`SIL_SIMULATOR` vs. `LIVE_SENSOR`) so live CAN-bus / OBD-II JSON frames from an ESP32 or test-bench gateway can feed directly into the same ML detector and UI without code changes.

---

## Engineering Standards & Scientific Foundations

Every visual, diagnostic, and mathematical decision in VoltTwin maps to established automotive and industrial standards:

| Domain | Standard / Reference | Implementation in VoltTwin |
| :--- | :--- | :--- |
| **Industrial HMI Design** | **ANSI/ISA-101** (*High-Performance HMI*) | Neutral matte-carbon workspace (`#090A0D`) keeping nominal states visually quiet; calibrated normal/warning/critical deviation bars; saturated color reserved strictly for live power flow and active alarms. |
| **HV Electrical Coding** | **ISO 6469** (*EV Safety Specifications*) | High-voltage DC traction flow rendered in standard **HV Safety Orange (`#FF5C00`)**, reversing direction and shifting to **Ice Cyan (`#38BDF8`)** during regenerative braking energy harvest. |
| **Fault Diagnostics** | **OBD-II / SAE J2012** | Real-time generation and clearing of standardized powertrain DTCs: `P0A78` (Inverter Gate Short), `P0A80` (HV Battery Cell #47 Imbalance), `P2600` (Coolant Pump Stall/Blockage), and `P0A1F` (Powertrain Thermal Excursion). |
| **Thermal Modeling** | **Infineon AN2015-10** (*Foster/Cauer RC Networks*) | Coupled first-order lumped RC thermal ODEs: $\frac{dT}{dt} = \frac{Q_{\text{gen}} - (T - T_{\text{sink}})/R_{\text{th}}}{C_{\text{th}}}$, paired with convective glycol loop energy balance ($\dot{Q} = \dot{m} c_p \Delta T$, $c_p = 3400\text{ J/kg}\cdot\text{K}$). |
| **Electrical Physics** | First-Principles Power Electronics | Coulomb-counted SoC with chemistry-specific OCV curves, temperature-dependent DCIR ($V_{\text{pack}} = V_{\text{ocv}} - I \cdot R_{\text{dcir}}$), IGBT/SiC conduction ($3 I_{\text{rms}}^2 R_{\text{on}}$) vs. PWM switching loss ($f_{\text{sw}}$), and DC-link capacitor ripple ($\Delta V \propto \frac{I}{f_{\text{sw}} C_{\text{dc}}}$). |
| **Anomaly Detection** | **Liu, Ting, & Zhou (IEEE ICDM 2008 / ACM TKDD 2012)** | `Scikit-Learn` `IsolationForest` isolating multi-sensor thermal/electrical outliers via random partition path lengths without requiring labeled failure datasets. |

---

## Supported OEM-Grounded Vehicle Profiles

All presets adapt pack geometry, voltage bus, chemistry curves, thermal limits, cooling hardware, and ML training envelopes dynamically:

| Vehicle Profile | Architecture & Chemistry | Peak Output | Thermal Hardware |
| :--- | :--- | :--- | :--- |
| **Kia Syros EV** | 42 kWh NMC • 360V nom (Pouch Modules) | 99.3 kW / 255 Nm | Liquid 50:50 Glycol Loop |
| **Ather 450X** | 2.9 kWh 21700 Li-ion • 51.1V nom (Cylindrical) | 6.4 kW / 26 Nm | Air-Cooled Finned Chassis |
| **Ather Rizta Z** | 2.9 kWh 21700 Li-ion • 51.1V nom (Cylindrical) | 4.3 kW / 22 Nm | Air-Cooled Finned Chassis |
| **Tata Nexon.ev 45** | 45 kWh LFP • 400V nom (Prismatic Blades) | 106 kW / 215 Nm | Liquid 50:50 Glycol Loop |
| **Hyundai Ioniq 5** | 72.6 kWh NMC • 800V SiC MOSFET | 160 kW / 350 Nm | Liquid 50:50 Glycol Loop |
| **Custom EV Builder** | User-defined kWh, voltage, chemistry & cooling | Configurable | Auto-computed $R_{\text{th}}/C_{\text{th}}$ |

---

## Materials, Open-Source Stack & Tool Disclosures

### Software & Libraries
* **Backend:** Python 3.11, FastAPI (`0.115.6`), Uvicorn (`0.34.0`), NumPy (`2.2.1`), Scikit-Learn (`1.6.0`), Pydantic (`2.10.4`).
* **Frontend:** React 19, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React (`lucide-react`).
* **Offline Typography:** `@fontsource/space-grotesk` and `@fontsource/ibm-plex-mono` (bundled locally as `.woff2` assets for 100% offline execution with `tabular-nums` alignment).

### AI Tool Disclosure
In accordance with hackathon guidelines, generative AI tools (Google Gemini) were used to assist with UI scaffolding, SVG cutaway prototyping, refactoring, and technical documentation review. All system architecture decisions, ECE physics parameterization, verification, and integration were directed and validated by Team VoltTwin.

---

## Local & Offline Setup

Once dependencies are installed, VoltTwin requires **no internet connection**.

### 1. Start the Python ML Backend (Terminal 1)
```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000