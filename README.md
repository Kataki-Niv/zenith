# Zenith — Solar-to-Grid Intelligence Core

**Award Winner — HackSocial 2026 (643 participants)**

Zenith is a solar decision-support and optimization system for evaluating rooftop solar adoption across location, climate, cost, policy support, rooftop feasibility, and neighborhood energy use.

It combines NASA POWER solar and climate data, Indian location/geocoding support, deterministic solar feasibility calculations, experimental computer vision for rooftop analysis, solar capacity and generation estimation, and a PuLP/CBC linear-programming optimizer for neighborhood solar sharing, battery contribution, and grid-import cost reduction.

Zenith is built as a technical prototype for structured solar decision support. It is not a certified engineering survey tool, official subsidy portal, or live utility dispatch system.

Live demo: https://zenith-phi-six.vercel.app/

## Why Zenith?

Residential solar decisions are usually fragmented across separate questions:

- Is the location suitable for rooftop solar?
- What system size fits the household electricity profile?
- How do tariffs, maintenance, degradation, and payback affect the economics?
- Which policy or subsidy assumptions may apply?
- Does the rooftop have enough visible usable area?
- How could nearby homes share solar surplus and reduce grid dependence?

Zenith organizes these questions into five focused services. Some services exchange project context where implemented, while others can run as independent decision-support modules.

## Core Capabilities

### 1. The Payback Pulse

The Payback Pulse estimates rooftop solar feasibility for an Indian location and electricity profile.

Implemented behavior:

- Accepts location and monthly electricity bill inputs.
- Supports Gemini-assisted electricity bill parsing.
- Resolves Indian locations using curated matching and OpenStreetMap Nominatim fallback.
- Fetches NASA POWER climatology data for the resolved latitude/longitude.
- Uses irradiance, temperature, precipitation, tariff, bill, and performance assumptions to estimate solar feasibility.
- Produces system size, panel count, installation cost, annual savings, payback period, lifetime profit, environmental score, and feasibility score.
- Stores project context that can initialize later finance and subsidy workflows.

### 2. Subsidy Scout

Subsidy Scout estimates residential subsidy and policy support using code-defined assumptions.

Implemented behavior:

- Models PM Surya Ghar-style central residential subsidy slabs.
- Includes configured state-level incentive estimates for supported jurisdictions.
- Uses a generic baseline for unsupported or unrecognized locations.
- Accepts Service 1 context through query parameters.
- Handles commercial/C&I mode separately by treating benefits as tax/policy assumptions rather than direct residential subsidy eligibility.
- Uses Gemini for explanatory text when configured, while keeping the calculations deterministic.

Subsidy Scout is a decision-support estimator, not an official eligibility certificate or live policy feed.

### 3. The 20-Year Vision

The 20-Year Vision models solar as a long-term infrastructure investment.

Implemented behavior includes:

- Installed project cost and CapEx assumptions
- Equity/debt structure
- Revenue and savings assumptions
- O&M costs and inflation
- Depreciation and tax assumptions
- Cash flow projection
- Net Present Value (NPV)
- Internal Rate of Return (IRR)
- Payback period
- Solar degradation over time
- Year-12 inverter replacement assumption in relevant projections

### 4. The Photon Hunter

Photon Hunter is an **experimental computer-vision module** for feasibility-oriented rooftop analysis.

Implemented behavior:

- Accepts rooftop image upload through a Next.js API route.
- Runs a Python OpenCV pipeline to identify a candidate rooftop boundary polygon.
- Returns boundary points, pixel area, bounding box, confidence, consistency score, warnings, and limitations.
- Supports user-assisted calibration in the frontend by using a known real-world distance.
- Estimates approximate rooftop area from detected image geometry plus calibration.
- Applies modeled assumptions for usable roof area, panel footprint, panel count, system capacity, annual generation, bill coverage, and CO2 impact.
- Can use Service 1 solar production context when available, otherwise falls back to an internal production assumption.

Because rooftop image analysis depends strongly on image quality, perspective, lighting, and visible rooftop conditions, Photon Hunter is intended as a feasibility-oriented prototype rather than a precise engineering measurement system. It can identify a candidate rooftop boundary, but internal rooftop objects, obstructions, structural constraints, and exact three-dimensional geometry may not be reliably detected.

Photon Hunter should be interpreted as an early screening aid, not a survey-grade rooftop measurement or certified panel-layout system.

### 5. Grid Guardian / Lumen Logic

Grid Guardian presents Lumen Logic, Zenith's deterministic neighborhood energy-cost optimizer.

Implemented behavior:

- A Next.js API route validates a fixed five-home neighborhood payload.
- The API route invokes a Python optimization script.
- Python uses PuLP with the CBC solver.
- The linear program minimizes energy cost using grid-import cost and peer-to-peer flow cost.
- The model includes household solar supply, battery contribution, demand satisfaction, local self-use, unused local energy, peer-to-peer flows, grid imports, and hub-flow conservation.
- The current topology uses five homes and a hub-style connection graph.

Reported outputs include solver status, peer flows, baseline cost, optimized cost, savings, shared energy, grid import, and efficiency.

Grid Guardian is not AI-driven optimization. Gemini may be used elsewhere for explanations, but the optimization itself is deterministic linear programming.

## How It Works

```text
Location + electricity input
      ↓
Indian location resolution
      ↓
NASA POWER solar/climate data
      ↓
Solar feasibility and generation estimation
      ↓
System sizing, cost, savings, and payback modeling
      ↓
Optional subsidy and 20-year financial modeling

Rooftop image input
      ↓
Photon Hunter OpenCV boundary detection
      ↓
User-assisted calibration
      ↓
Approximate rooftop area and panel-capacity estimation

Neighborhood energy inputs
      ↓
PuLP/CBC linear-programming optimization
      ↓
Solar sharing + battery contribution + grid-import decisions
      ↓
Neighborhood energy-cost analysis
```

The services are connected where the implementation supports it, but Zenith does not claim that every service is part of one fully automated end-to-end pipeline.

## NASA POWER / Solar Data

The solar feasibility API calls NASA POWER's `temporal/climatology/point` endpoint for a resolved Indian latitude and longitude.

The current implementation requests:

- `ALLSKY_SFC_SW_DWN` — all-sky surface shortwave downward irradiance
- `T2M` — temperature at 2 meters
- `PRECTOTCORR` — precipitation

Zenith uses this climate context to compute annual GHI, monsoon-period solar behavior, precipitation factors, environmental feasibility, performance ratio, and estimated solar production per kW per day. Those values feed into the Payback Pulse sizing and savings calculations.

Location resolution uses curated Indian location matching first and OpenStreetMap Nominatim fallback when needed. NASA POWER and Nominatim do not require project-specific API keys in the current implementation.

## Tech Stack

### Frontend

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- Framer Motion
- Lucide React

### Data and APIs

- NASA POWER API for solar and climate climatology data
- OpenStreetMap Nominatim for location lookup fallback
- Google Gemini API for bill parsing and explanatory text

### Computer Vision

- Python
- OpenCV via `opencv-python-headless`
- Image upload through Next.js API routes
- User-assisted calibration in the frontend

### Optimization

- Python
- PuLP
- CBC solver via `PULP_CBC_CMD`
- Next.js API route invoking the Python optimization script

### Visualization and Reporting

- Recharts
- Three.js
- React Three Fiber
- Drei
- React Three Postprocessing
- html2canvas
- jsPDF

### Deployment

- Vercel for the Next.js application

## Key Routes and Modules

User-facing routes:

- `/` — landing page
- `/login` — login page
- `/engine` — system overview and service explainer
- `/service1` — The Payback Pulse
- `/service2` — Subsidy Scout
- `/service3` — The 20-Year Vision
- `/service4` — The Photon Hunter
- `/service5` — Grid Guardian / Lumen Logic

Important API routes and modules:

- `app/api/solar-feasibility/route.ts` — geocoding, NASA POWER request, environmental feasibility response
- `app/api/bill-parser/route.ts` — Gemini-assisted electricity bill parsing
- `app/api/gemini-explanation/route.ts` — Gemini explanation for solar feasibility results
- `app/api/gemini-subsidy-explanation/route.ts` — Gemini explanation for subsidy estimates
- `app/api/rooftop-analyze/route.ts` — rooftop image upload and Python OpenCV pipeline execution
- `app/api/rooftop-vision/route.ts` — Gemini vision-style rooftop JSON helper route
- `app/api/lumen/route.ts` — validated Lumen Logic optimization API route
- `lib/rooftop/analyze_video.py` — OpenCV rooftop boundary detection pipeline
- `lib/rooftopSolarCalculations.ts` — calibrated rooftop sizing and generation estimates
- `lib/lumen/lp_model.py` — PuLP/CBC linear-programming model
- `lib/solarCalculations.ts` — solar sizing, savings, payback, and lifetime-profit calculations

## Setup / Installation

Prerequisites:

- Node.js compatible with Next.js 16
- npm
- Python 3.x available as `python` on the system path
- Network access for NASA POWER, Nominatim, and Gemini-backed routes

Install JavaScript dependencies:

```bash
npm install
```

Install Python dependencies used by Photon Hunter and Lumen Logic:

```bash
pip install -r lib/rooftop/requirements.txt
pip install pulp
```

The rooftop requirements file currently covers OpenCV. PuLP is installed separately for the Lumen Logic optimizer.

Create a local environment file if Gemini-backed routes are needed:

```text
GEMINI_API_KEY=
NEXT_PUBLIC_GEMINI_API_KEY=
```

`GEMINI_API_KEY` is used by server-side API routes. `NEXT_PUBLIC_GEMINI_API_KEY` is used by an existing client-side Gemini helper. Do not commit real API keys.

## Usage

Run the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

Build for production:

```bash
npm run build
```

Run linting:

```bash
npm run lint
```

## Project Structure

```text
app/                         Next.js App Router pages and API routes
app/(dashboard)/service1/    Payback Pulse UI
app/(dashboard)/service2/    Subsidy Scout route wrapper
app/(dashboard)/service3/    20-Year Vision route wrapper
app/(dashboard)/service4/    Photon Hunter UI
app/(dashboard)/service5/    Grid Guardian UI
app/api/                     Solar, Gemini, rooftop, and optimization API routes
components/                  Shared interface components
lib/                         Solar calculations, Gemini helper, tariffs, services, optimization and rooftop modules
lib/lumen/                   Python PuLP/CBC optimization model
lib/rooftop/                 Python OpenCV rooftop analysis pipeline
public/                      Static images and assets
```

## Limitations & Future Work

Current limitations:

- Photon Hunter is sensitive to image quality, viewpoint, lighting, and how clearly the rooftop boundary is visible.
- Internal rooftop obstructions and objects may not always be detected reliably.
- Rooftop area, panel count, and generation estimates are feasibility estimates, not engineering-grade measurements.
- The OpenCV rooftop pipeline identifies a candidate 2D boundary; it does not infer exact 3D roof geometry.
- Subsidy values are configured estimates, not live government-policy feeds or official eligibility decisions.
- Grid Guardian optimizes a modeled five-home neighborhood network, not a live utility grid.
- Gemini is used for parsing and explanations, not as the core optimization solver.

Future work:

- Larger annotated rooftop image datasets.
- Stronger segmentation and object-detection models for rooftop boundaries and obstructions.
- Improved calibration and validation against measured rooftop dimensions.
- More configurable neighborhood grid topologies.
- Updated policy-data pipelines for subsidies and tariffs.
- More rigorous validation against real solar project data.

## Hackathon Recognition

**Award Winner — HackSocial 2026 (643 participants)**

This README does not claim a specific placement or rank beyond the recognition stated above.

## Contributor

- **Nivedana** — full-stack development, platform architecture, solar decision logic, computer-vision prototype, and optimization workflow
