# Zenith: Solar-to-Grid Intelligence Core

### Live Demo
https://zenith-phi-six.vercel.app/

Zenith is a full-stack solar decision-support platform for evaluating rooftop solar adoption across technical feasibility, project finance, policy incentives, rooftop capacity, and neighborhood energy optimization.

The platform is designed around one practical question: if a household or organization is considering solar, what does the decision look like across cost, savings, subsidy support, physical rooftop constraints, and post-adoption energy use?

Zenith combines deterministic calculations, external climate and location data, computer-vision-assisted rooftop analysis, linear-programming energy optimization, and Gemini-powered explanations where plain-language interpretation improves the user experience.

---

## Platform Overview

Residential solar adoption depends on several connected decisions:

- Whether the location has enough solar potential.
- What system size matches the user's electricity bill and tariff.
- How the project performs financially over time.
- Which subsidy or policy benefit may apply.
- Whether the rooftop has enough usable installation area.
- How generated energy can be shared or optimized across nearby homes.

Zenith answers these through five focused services rather than one opaque model. Service 1 can pass feasibility context into Service 2 and Service 3, while Service 5 acts as a neighborhood optimization layer that can run independently or use validated Zenith project context for the reference home.

---

## Services

### 1. The Payback Pulse

The Payback Pulse estimates whether rooftop solar is technically, financially, and environmentally viable for a user-provided location and electricity profile.

Current implementation:

- Accepts monthly electricity bill and location inputs.
- Supports electricity bill upload parsing through Gemini-assisted extraction.
- Resolves Indian locations using curated matching and OpenStreetMap Nominatim fallback.
- Fetches solar and climate data from NASA POWER.
- Uses irradiance, temperature, precipitation, tariff, bill, and performance assumptions to estimate feasibility.
- Produces system size, panel count, installation cost, annual savings, payback period, environmental score, and feasibility score.
- Stores project context that can initialize the finance and subsidy workflows.

### 2. Subsidy Scout

Subsidy Scout estimates residential subsidy and policy support for solar projects.

Current implementation:

- Uses PM Surya Ghar-style residential central subsidy slabs.
- Includes configured state-level incentive estimates for supported jurisdictions.
- Falls back to a generic baseline for unsupported or unrecognized locations.
- Accepts Service 1 context through query parameters, including system size, tariff, monthly bill, and location.
- Handles commercial/C&I mode separately by modeling tax and policy benefits rather than treating commercial projects as eligible for direct residential subsidy.
- Uses Gemini for contextual subsidy explanations while keeping the calculations deterministic and code-defined.

Subsidy Scout is a decision-support estimator, not an official eligibility certificate or live policy feed.

### 3. The 20-Year Vision

The 20-Year Vision models solar as a long-term infrastructure investment instead of a simple bill-saving calculator.

The model supports enterprise/demo scenarios and personalized projects initialized from Service 1. It includes:

- CapEx and installed project cost
- Equity and debt structure
- Revenue and savings assumptions
- O&M costs
- Depreciation
- Taxes
- Cash flow
- Net Present Value (NPV)
- Internal Rate of Return (IRR)
- Payback period
- Solar degradation over time

### 4. The Photon Hunter

The Photon Hunter evaluates physical installation potential from rooftop image input and user calibration.

Current implementation:

- Accepts rooftop image upload through a Next.js API route.
- Runs a Python OpenCV pipeline for image analysis.
- Detects a candidate rooftop polygon from the uploaded image.
- Supports user calibration by selecting known-distance points on the rooftop frame.
- Estimates roof area from OpenCV geometry and user-provided calibration distance.
- Uses modeled assumptions for usable roof area, panel footprint, capacity, generation, bill coverage, and environmental impact.
- Can use available Service 1 solar production context where present, or fall back to independent assumptions.

This service is OpenCV-assisted and model-based. It is not survey-grade rooftop measurement.

### 5. Grid Guardian / Lumen Logic

Grid Guardian presents Lumen Logic, Zenith's neighborhood energy optimization module.

The current implementation uses deterministic linear programming:

- A Next.js API route validates the energy-network payload.
- The route invokes a Python optimization script.
- Python uses PuLP and the CBC solver to minimize energy cost.
- The model balances local solar and battery supply, peer-to-peer flows, grid imports, demand satisfaction, and hub flow constraints.

The current network model includes five homes and a hub-style connection graph. It reports:

- Baseline cost
- Optimized cost
- Savings
- Shared energy
- Grid import
- Efficiency
- Solver status

Grid Guardian is not AI-driven optimization. It is a deterministic optimization workflow.

---

## Architecture

```text
User inputs
  |
  +-- Service 1: The Payback Pulse
        |
        +-- Service 2: Subsidy Scout
        |     Personalized financial project initialization
        |
        +-- Service 3: The 20-Year Vision
              System size, tariff, bill, and location context

Service 4: The Photon Hunter
  OpenCV-assisted image analysis, calibration, and modeled rooftop sizing

Service 5: Grid Guardian / Lumen Logic
  Python/PuLP deterministic energy optimization layer
```

The services are connected where the current implementation supports it, but Zenith does not claim that all five modules are fully chained end-to-end.

---

## Built With

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- Framer Motion
- Lucide React

### Visualization and Reports

- Recharts
- Three.js
- React Three Fiber
- Drei
- React Three Postprocessing
- html2canvas
- jsPDF

### Backend and Workflows

- Next.js API routes
- Node.js server runtime for API handlers
- Python scripts invoked from API routes
- PuLP for deterministic linear-programming optimization
- OpenCV for rooftop image computer-vision analysis

### External APIs and AI

- NASA POWER API for solar and climate data
- OpenStreetMap Nominatim for location lookup
- Google Gemini API for contextual explanations and bill parsing

### Deployment

- Vercel

---

## Key Routes

- `/` - Landing page
- `/login` - Login page
- `/engine` - Service overview / system explainer
- `/service1` - The Payback Pulse
- `/service2` - Subsidy Scout
- `/service3` - The 20-Year Vision
- `/service4` - The Photon Hunter
- `/service5` - Grid Guardian / Lumen Logic

---

## Local Development

Install dependencies:

```bash
npm install
```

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

### Environment Variables

Gemini-backed explanations and bill parsing require Gemini API keys:

```text
GEMINI_API_KEY=
NEXT_PUBLIC_GEMINI_API_KEY=
```

### Python Runtime Notes

The rooftop analysis and Lumen Logic workflows call Python from Next.js API routes.

Python dependencies used by the current code include:

- `opencv-python-headless` for rooftop analysis
- `pulp` for Lumen Logic optimization

Install Python dependencies:

```bash
pip install -r lib/rooftop/requirements.txt
pip install pulp
```

The rooftop requirements file currently lists OpenCV under `lib/rooftop/requirements.txt`.

---

## Current Scope and Limitations

- State subsidy values are configured estimates, not live policy feeds.
- Subsidy Scout is designed for decision support and demonstration, not official eligibility certification.
- Rooftop area estimates depend on image quality, OpenCV detection quality, and user calibration accuracy.
- The rooftop workflow is not survey-grade.
- Grid Guardian optimizes a modeled neighborhood network; it is not a live utility dispatch system.
- Gemini is used for explanations and parsing support, not as the core solver for optimization.

---

## Future Improvements

Possible future enhancements include:

- Broader rooftop imagery sources.
- More formal rooftop measurement and obstruction detection.
- Expanded policy datasets with update workflows.
- More configurable microgrid topologies.
- Utility tariff integration.
- Deployment packaging for Python dependencies across hosting environments.

---

## Contributors

- **Nivedana** - Full-stack development, platform architecture, backend logic
