# Zenith: Solar-to-Grid Intelligence Core

### Live Demo
https://zenith-phi-six.vercel.app/

Zenith is a solar decision-support platform for evaluating rooftop solar adoption across technical, financial, policy, rooftop, and neighborhood energy dimensions.

The project is organized as five focused services:

1. **Solar Feasibility** - location-aware rooftop solar viability and savings estimation.
2. **The 20-Year Vision** - long-term solar project finance modeling.
3. **Subsidy Scout** - residential subsidy and policy-benefit estimation.
4. **Rooftop Feasibility Analysis** - OpenCV-assisted rooftop/video analysis and modeled rooftop sizing.
5. **Grid Guardian / Lumen Logic** - deterministic neighborhood energy optimization using Python and PuLP.

Zenith is built as a Next.js application with API routes for backend workflows, Python scripts for optimization and rooftop computer-vision analysis, and Gemini-powered contextual explanations where the UI needs plain-language interpretation.

---

## Platform Overview

Residential and small-scale solar adoption depends on several connected questions:

- Is the location suitable for solar generation?
- What system size makes sense for the user's bill and tariff?
- How does the project perform financially over time?
- What subsidy or policy benefit applies?
- Is the rooftop physically suitable?
- How could solar energy be allocated across nearby homes after adoption?

Zenith answers these questions through modular services rather than one oversized black box. Service 1 can pass feasibility context into Service 2 and Service 3, while Service 5 acts as a separate optimization layer for neighborhood-level energy allocation.

---

## Service 1: Solar Feasibility

Solar Feasibility estimates whether rooftop solar is financially and environmentally viable for a household or organization.

Current implementation details:

- Accepts user inputs such as monthly bill and location.
- Supports electricity bill upload parsing through Gemini-assisted document extraction.
- Resolves Indian locations using OpenStreetMap Nominatim when a curated location is not matched.
- Fetches climate data from the NASA POWER API.
- Uses solar irradiance, temperature, precipitation, performance ratio, tariff, and bill assumptions to estimate project feasibility.
- Produces system size, panel count, installation cost, annual savings, payback period, environmental score, and feasibility score.
- Stores feasibility context that can initialize downstream Service 2 and Service 3 workflows.

Service 1 sends:

- To **Service 2**: personalized project context for long-term financial modeling.
- To **Service 3**: system size, tariff, bill, and location context for subsidy/policy-benefit estimation.

---

## Service 2: The 20-Year Vision

The 20-Year Vision models solar as a long-term infrastructure investment rather than a simple bill-saving calculator.

It supports both enterprise/demo scenarios and personalized projects initialized from Service 1. The financial model includes:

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

This service helps users compare the long-term economics of rooftop solar across investment structures and operating assumptions.

---

## Service 3: Subsidy Scout

Subsidy Scout estimates policy support for solar projects.

Current implementation details:

- Uses PM Surya Ghar-style residential central subsidy slabs.
- Includes configured state-level incentive estimates for supported jurisdictions.
- Falls back to a generic baseline for unsupported or unrecognized locations.
- Accepts Service 1 context through query parameters, including system size, tariff, monthly bill, and location.
- Handles commercial/C&I mode carefully by modeling tax and policy benefits rather than treating C&I projects as eligible for direct residential subsidy.
- Uses Gemini for contextual subsidy explanations, while calculations remain deterministic and code-defined.

Subsidy Scout is not a live policy feed. Its state-level values are configured estimates intended for decision support and hackathon demonstration.

---

## Service 4: Rooftop Feasibility Analysis

The current Service 4 workflow is a rooftop feasibility and video-analysis experience.

Current implementation details:

- Accepts rooftop video upload through a Next.js API route.
- Runs a Python OpenCV pipeline for video/frame analysis.
- Detects a candidate rooftop polygon from analyzed frames.
- Supports user calibration by selecting known-distance points on the analyzed rooftop frame.
- Estimates roof area from OpenCV geometry and user-provided calibration distance.
- Uses modeled assumptions for usable roof area, panel footprint, system capacity, generation, coverage, and environmental impact.
- Can use available Service 1 solar production context where present, or fall back to independent assumptions.

This service should be understood as computer-vision/OpenCV-assisted rooftop analysis and modeled feasibility estimation. It is not presented here as active Gemini Vision geometry reconstruction.

---

## Service 5: Grid Guardian / Lumen Logic

Grid Guardian presents Lumen Logic, Zenith's neighborhood energy optimization module.

The current implementation uses a deterministic linear-programming solver:

- A Next.js API route validates the energy-network payload.
- The route invokes a Python script.
- Python uses PuLP and the CBC solver to minimize energy cost.
- The model balances local solar/battery supply, peer-to-peer flows, grid imports, demand satisfaction, and hub flow constraints.

The current network model includes five homes and a hub-style connection graph. It calculates optimized peer flows and reports:

- Baseline cost
- Optimized cost
- Savings
- Shared energy
- Grid import
- Efficiency
- Solver status

Grid Guardian is not AI-driven optimization. It is deterministic linear-programming-based energy optimization.

---

## Architecture

Zenith uses a modular architecture:

```text
User inputs
  |
  +-- Service 1: Solar Feasibility
        |
        +-- Service 2: The 20-Year Vision
        |     Personalized financial project initialization
        |
        +-- Service 3: Subsidy Scout
              System size, tariff, bill, and location context

Service 4: Rooftop Feasibility Analysis
  OpenCV-assisted video analysis, calibration, and modeled rooftop sizing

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
- OpenCV for rooftop/video computer-vision analysis

### External APIs and AI

- NASA POWER API for solar/climate data
- OpenStreetMap Nominatim for location lookup
- Google Gemini API for contextual explanations and bill parsing

### Deployment

- Vercel

---

## Key Routes

- `/` - Landing page
- `/login` - Login page
- `/engine` - Service overview / system explainer
- `/service1` - Solar Feasibility
- `/service2` - The 20-Year Vision
- `/service3` - Subsidy Scout
- `/service4` - Rooftop Feasibility Analysis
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

The rooftop requirements file currently lists OpenCV under `lib/rooftop/requirements.txt`.

---

## Current Scope and Limitations

- State subsidy values are configured estimates, not live policy feeds.
- Subsidy Scout is designed for decision support and demonstration, not official eligibility certification.
- Rooftop area estimates depend on video quality, OpenCV detection quality, and user calibration accuracy.
- The rooftop workflow is not survey-grade.
- Grid Guardian optimizes a modeled neighborhood network; it is not a live utility dispatch system.
- Gemini is used for explanations and parsing support, not as the core solver for optimization.

---

## Future Improvements

Possible future enhancements include:

- Broader rooftop imagery sources
- More formal rooftop measurement and obstruction detection
- Expanded policy datasets with update workflows
- More configurable microgrid topologies
- Utility tariff integration
- Deployment packaging for Python dependencies across hosting environments

---

## Contributors

- **Nivedana** - Full-stack development, platform architecture, backend logic
- **Ayush** - UI design and interface contributions
