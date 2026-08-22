import { execFile } from "child_process";
import { randomUUID } from "crypto";
import { mkdir, rm, writeFile } from "fs/promises";
import { tmpdir } from "os";
import { extname, join } from "path";

export const runtime = "nodejs";

const MAX_VIDEO_BYTES = 80 * 1024 * 1024;
const SCRIPT_PATH = "lib/rooftop/analyze_video.py";
const ANALYSIS_TIMEOUT_MS = 45000;

type RooftopAnalysisResponse = {
  success: boolean;
  error?: string;
  details?: string;
  analysis?: unknown;
};

function isVideoFile(value: FormDataEntryValue | null): value is File {
  return value instanceof File && value.type.startsWith("video/");
}

function safeVideoExtension(fileName: string) {
  const extension = extname(fileName).toLowerCase();
  return extension && extension.length <= 8 ? extension : ".mp4";
}

function runPythonAnalysis(videoPath: string) {
  return new Promise<RooftopAnalysisResponse>((resolve, reject) => {
    execFile(
      "python",
      [SCRIPT_PATH, videoPath],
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

  const video = formData.get("video");

  if (!isVideoFile(video)) {
    return Response.json(
      {
        success: false,
        error: "A video file is required in the 'video' form field.",
        analysis: null,
      },
      { status: 400 }
    );
  }

  if (video.size <= 0) {
    return Response.json(
      {
        success: false,
        error: "Uploaded video is empty.",
        analysis: null,
      },
      { status: 400 }
    );
  }

  if (video.size > MAX_VIDEO_BYTES) {
    return Response.json(
      {
        success: false,
        error: "Uploaded video is too large for rooftop analysis.",
        analysis: null,
      },
      { status: 413 }
    );
  }

  const tempDir = join(tmpdir(), `zenith-rooftop-${randomUUID()}`);
  const videoPath = join(tempDir, `upload${safeVideoExtension(video.name)}`);

  try {
    await mkdir(tempDir, { recursive: true });
    await writeFile(videoPath, Buffer.from(await video.arrayBuffer()));

    const result = await runPythonAnalysis(videoPath);
    const status = result.success ? 200 : 422;

    return Response.json(result, { status });
  } catch (error) {
    return Response.json(
      {
        success: false,
        error: "Rooftop OpenCV analysis failed.",
        details: error instanceof Error ? error.message : "Unknown analysis error.",
        analysis: null,
      },
      { status: 500 }
    );
  } finally {
    await rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}
