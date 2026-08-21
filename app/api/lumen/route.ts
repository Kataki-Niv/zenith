import { execFile } from "child_process";

type HomeInput = {
  id: string;
  solar: number;
  demand: number;
  battery: number;
};

type LumenInput = {
  homes: HomeInput[];
  grid_price: number;
  p2p_price: number;
};

const expectedHomeIds = ["Home1", "Home2B", "Home2", "Home3", "Home4"];

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function validatePayload(payload: unknown): {
  data?: LumenInput;
  issues?: string[];
} {
  const issues: string[] = [];

  if (!payload || typeof payload !== "object") {
    return { issues: ["Request body must be an object."] };
  }

  const candidate = payload as Partial<LumenInput>;

  if (!Array.isArray(candidate.homes)) {
    issues.push("homes must be an array.");
  } else {
    const receivedIds = candidate.homes.map((home) => home?.id);
    const missingIds = expectedHomeIds.filter((id) => !receivedIds.includes(id));
    const extraIds = receivedIds.filter((id) => !expectedHomeIds.includes(String(id)));

    if (candidate.homes.length !== expectedHomeIds.length) {
      issues.push(`homes must contain exactly ${expectedHomeIds.length} entries.`);
    }

    if (missingIds.length > 0) {
      issues.push(`Missing home ids: ${missingIds.join(", ")}.`);
    }

    if (extraIds.length > 0) {
      issues.push(`Unexpected home ids: ${extraIds.join(", ")}.`);
    }

    candidate.homes.forEach((home, index) => {
      if (!home || typeof home !== "object") {
        issues.push(`homes[${index}] must be an object.`);
        return;
      }

      (["solar", "demand", "battery"] as const).forEach((field) => {
        const value = home[field];

        if (!isFiniteNumber(value)) {
          issues.push(`${home.id || `homes[${index}]`}.${field} must be a number.`);
        } else if (value < 0) {
          issues.push(`${home.id || `homes[${index}]`}.${field} cannot be negative.`);
        }
      });
    });
  }

  if (!isFiniteNumber(candidate.grid_price)) {
    issues.push("grid_price must be a number.");
  } else if (candidate.grid_price <= 0) {
    issues.push("grid_price must be positive.");
  }

  if (!isFiniteNumber(candidate.p2p_price)) {
    issues.push("p2p_price must be a number.");
  } else if (candidate.p2p_price <= 0) {
    issues.push("p2p_price must be positive.");
  }

  if (issues.length > 0) {
    return { issues };
  }

  const homesById = new Map(
    candidate.homes?.map((home) => [home.id, home as HomeInput])
  );

  return {
    data: {
      homes: expectedHomeIds.map((id) => homesById.get(id) as HomeInput),
      grid_price: candidate.grid_price as number,
      p2p_price: candidate.p2p_price as number,
    },
  };
}

export async function POST(req: Request): Promise<Response> {
  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return Response.json(
      { error: "Invalid JSON body.", issues: ["Request body must be valid JSON."] },
      { status: 400 }
    );
  }

  const validation = validatePayload(body);

  if (!validation.data) {
    return Response.json(
      {
        error: "Invalid optimization input.",
        issues: validation.issues ?? [],
      },
      { status: 400 }
    );
  }

  return new Promise<Response>((resolve) => {
    execFile(
      "python",
      ["lib/lumen/run.py", JSON.stringify(validation.data)],
      { cwd: process.cwd() },
      (error, stdout, stderr) => {
        if (error) {
          resolve(
            Response.json(
              {
                error: "Failed to run optimization engine.",
                details: stderr || error.message,
              },
              { status: 500 }
            )
          );
          return;
        }

        try {
          const result = JSON.parse(stdout);

          if (result?.error) {
            resolve(
              Response.json(
                {
                  error: "Optimization engine returned an error.",
                  details: result.error,
                  solverStatus: result.solverStatus,
                },
                { status: 500 }
              )
            );
            return;
          }

          resolve(Response.json(result));
        } catch {
          resolve(
            Response.json(
              {
                error: "Optimization engine returned invalid JSON.",
                raw: stdout,
              },
              { status: 500 }
            )
          );
        }
      }
    );
  });
}
