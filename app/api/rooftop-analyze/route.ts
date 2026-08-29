import { execFile } from "child_process";
import { randomUUID } from "crypto";
import { mkdir, rm, writeFile } from "fs/promises";
import { tmpdir } from "os";
import { extname, join } from "path";

export const runtime = "nodejs";

const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const SCRIPT_PATH = "lib/rooftop/analyze_video.py";
const ANALYSIS_TIMEOUT_MS = 45000;

type RooftopAnalysisResponse = {
  success: boolean;
  error?: string;
  details?: string;
  analysis?: unknown;
};

function isImageFile(value: FormDataEntryValue | null): value is File {
  return (
    value instanceof File &&
    ["image/jpeg", "image/png", "image/webp"].includes(value.type)
  );
}

function safeImageExtension(fileName: string) {
  const extension = extname(fileName).toLowerCase();
  return extension && [".jpg", ".jpeg", ".png", ".webp"].includes(extension)
    ? extension
    : ".jpg";
}

function runPythonAnalysis(imagePath: string) {
  return new Promise<RooftopAnalysisResponse>((resolve, reject) => {
    execFile(
      "python",
      [SCRIPT_PATH, imagePath],
      {
        cwd: process.cwd(),
        timeout: ANALYSIS_TIMEOUT_MS,
        maxBuffer: 12 * 1024 * 1024,
      },
      (error, stdout, stderr) => {
        if (error) {
          reject(new Error(stderr || error.message));
          return;
        }

        try {
          resolve(JSON.parse(stdout) as RooftopAnalysisResponse);
        } catch {
          reject(new Error("Rooftop analysis returned invalid JSON."));
        }
      }
    );
  });
}

export async function POST(req: Request): Promise<Response> {
  let formData: FormData;

  try {
    formData = await req.formData();
  } catch {
    return Response.json(
      {
        success: false,
        error: "Invalid form data.",
        analysis: null,
      },
      { status: 400 }
    );
  }

  const image = formData.get("image");

  if (!isImageFile(image)) {
    return Response.json(
      {
        success: false,
        error: "A JPG, PNG, or WEBP rooftop image is required in the 'image' form field.",
        analysis: null,
      },
      { status: 400 }
    );
  }

  if (image.size <= 0) {
    return Response.json(
      {
        success: false,
        error: "Uploaded image is empty.",
        analysis: null,
      },
      { status: 400 }
    );
  }

  if (image.size > MAX_IMAGE_BYTES) {
    return Response.json(
      {
        success: false,
        error: "Uploaded image is too large for rooftop analysis.",
        analysis: null,
      },
      { status: 413 }
    );
  }

  const tempDir = join(tmpdir(), `zenith-rooftop-${randomUUID()}`);
  const imagePath = join(tempDir, `upload${safeImageExtension(image.name)}`);

  try {
    await mkdir(tempDir, { recursive: true });
    await writeFile(imagePath, Buffer.from(await image.arrayBuffer()));

    const result = await runPythonAnalysis(imagePath);
    const status = result.success ? 200 : 422;

    return Response.json(result, { status });
  } catch (error) {
    return Response.json(
      {
        success: false,
        error: "Rooftop image analysis failed.",
        details: error instanceof Error ? error.message : "Unknown analysis error.",
        analysis: null,
      },
      { status: 500 }
    );
  } finally {
    await rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}
