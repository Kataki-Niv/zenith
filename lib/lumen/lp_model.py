from pulp import LpMinimize, LpProblem, LpStatus, LpVariable, PULP_CBC_CMD, value


HOME_IDS = ["Home1", "Home2B", "Home2", "Home3", "Home4"]
HUB_ID = "Hub"

VISIBLE_CONNECTIONS = [
    ("Home1", "Home2"),
    ("Home1", "Home2B"),
    ("Home1", "Hub"),
    ("Home2B", "Home2"),
    ("Home2B", "Hub"),
    ("Home2", "Home3"),
    ("Home2", "Hub"),
    ("Home2", "Home4"),
    ("Hub", "Home3"),
    ("Hub", "Home4"),
]


def _round_metric(number):
    return round(float(number or 0), 2)


def optimize_energy(data):
    homes = {home["id"]: home for home in data["homes"]}
    grid_price = float(data["grid_price"])
    p2p_price = float(data["p2p_price"])

    supply = {
        home_id: float(homes[home_id]["solar"]) + float(homes[home_id]["battery"])
        for home_id in HOME_IDS
    }
    demand = {home_id: float(homes[home_id]["demand"]) for home_id in HOME_IDS}

    problem = LpProblem("Zenith_Lumen_Optimization", LpMinimize)

    peer_flows = {
        (source, target): LpVariable(f"{source}_to_{target}", lowBound=0)
        for source, target in VISIBLE_CONNECTIONS
    }
    grid_imports = {
        home_id: LpVariable(f"grid_to_{home_id}", lowBound=0)
        for home_id in HOME_IDS
    }
    local_to_self = {
        home_id: LpVariable(f"local_to_{home_id}", lowBound=0)
        for home_id in HOME_IDS
    }
    unused_local = {
        home_id: LpVariable(f"unused_{home_id}", lowBound=0)
        for home_id in HOME_IDS
    }

    problem += (
        grid_price * sum(grid_imports.values())
        + p2p_price * sum(peer_flows.values())
    )

    for home_id in HOME_IDS:
        incoming = sum(
            variable
            for (source, target), variable in peer_flows.items()
            if target == home_id
        )
        outgoing = sum(
            variable
            for (source, target), variable in peer_flows.items()
            if source == home_id
        )

        problem += (
            local_to_self[home_id] + outgoing + unused_local[home_id]
            == supply[home_id]
        )
        problem += local_to_self[home_id] + incoming + grid_imports[home_id] == demand[home_id]

    hub_inflow = sum(
        variable
        for (source, target), variable in peer_flows.items()
        if target == HUB_ID
    )
    hub_outflow = sum(
        variable
        for (source, target), variable in peer_flows.items()
        if source == HUB_ID
    )
    problem += hub_inflow == hub_outflow

    problem.solve(PULP_CBC_CMD(msg=0))

    solver_status = LpStatus.get(problem.status, "Unknown")
    if solver_status != "Optimal":
        return {
            "error": "Optimization did not reach an optimal solution.",
            "solverStatus": solver_status,
        }

    flows = [
        {
            "from": source,
            "to": target,
            "amount": _round_metric(variable.varValue),
        }
        for (source, target), variable in peer_flows.items()
        if (variable.varValue or 0) > 0.0001
    ]

    grid_import = sum(variable.varValue or 0 for variable in grid_imports.values())
    shared = sum(flow["amount"] for flow in flows if flow["from"] != HUB_ID)
    baseline_grid_import = sum(
        max(demand[home_id] - supply[home_id], 0)
        for home_id in HOME_IDS
    )
    before_cost = baseline_grid_import * grid_price
    after_cost = value(problem.objective) or 0
    savings = before_cost - after_cost
    efficiency = (
        ((baseline_grid_import - grid_import) / baseline_grid_import) * 100
        if baseline_grid_import > 0
        else 100
    )

    return {
        "flows": flows,
        "beforeCost": _round_metric(before_cost),
        "afterCost": _round_metric(after_cost),
        "savings": _round_metric(savings),
        "efficiency": _round_metric(max(0, min(efficiency, 100))),
        "shared": _round_metric(shared),
        "gridImport": _round_metric(grid_import),
        "solverStatus": solver_status,
    }
