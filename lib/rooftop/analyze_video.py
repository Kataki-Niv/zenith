import json
import math
import os
import sys
import base64
from typing import Any


def emit(payload: dict[str, Any]) -> None:
    print(json.dumps(payload))


try:
    import cv2
    import numpy as np
except Exception as exc:
    emit(
        {
            "success": False,
            "error": "OpenCV is not available in the Python environment.",
            "details": str(exc),
            "analysis": {
                "framesAnalyzed": 0,
                "selectedFrameIndex": -1,
                "imageWidth": 0,
                "imageHeight": 0,
                "roofCandidate": None,
                "confidence": 0,
                "consistencyScore": 0,
                "warnings": ["Install opencv-python-headless before running rooftop analysis."],
            },
        }
    )
    sys.exit(0)


MAX_DIMENSION = 960


def clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def round_metric(value: float) -> float:
    return round(float(value), 4)


def point_list(contour: Any, scale: float) -> list[dict[str, int]]:
    points = contour.reshape(-1, 2)
    return [
        {"x": int(round(float(x) / scale)), "y": int(round(float(y) / scale))}
        for x, y in points
    ]


def polygon_area_original(contour: Any, scale: float) -> float:
    if scale <= 0:
        return 0
    return float(cv2.contourArea(contour)) / (scale * scale)


def preprocess(frame: Any) -> tuple[Any, float]:
    height, width = frame.shape[:2]
    scale = min(1.0, MAX_DIMENSION / max(width, height))

    if scale < 1.0:
        resized = cv2.resize(
            frame,
            (int(width * scale), int(height * scale)),
            interpolation=cv2.INTER_AREA,
        )
    else:
        resized = frame.copy()

    gray = cv2.cvtColor(resized, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    median = float(np.median(blurred))
    lower = int(max(30, 0.66 * median))
    upper = int(min(220, 1.33 * median + 20))
    edges = cv2.Canny(blurred, lower, upper)
    kernel = np.ones((5, 5), np.uint8)
    closed = cv2.morphologyEx(edges, cv2.MORPH_CLOSE, kernel, iterations=2)
    dilated = cv2.dilate(closed, kernel, iterations=1)

    return dilated, scale


def candidate_score(contour: Any, image_width: int, image_height: int) -> dict[str, float]:
    image_area = float(image_width * image_height)
    area = float(cv2.contourArea(contour))
    if image_area <= 0 or area <= 0:
        return {"score": 0, "areaRatio": 0, "extent": 0, "centerScore": 0}

    x, y, w, h = cv2.boundingRect(contour)
    bounding_area = float(max(w * h, 1))
    extent = clamp(area / bounding_area, 0, 1)
    area_ratio = clamp(area / image_area, 0, 1)

    center_x = x + w / 2
    center_y = y + h / 2
    dist_x = abs(center_x - image_width / 2) / max(image_width / 2, 1)
    dist_y = abs(center_y - image_height / 2) / max(image_height / 2, 1)
    center_score = clamp(1 - math.sqrt(dist_x * dist_x + dist_y * dist_y) / 1.414, 0, 1)

    aspect = w / max(h, 1)
    aspect_score = clamp(1 - abs(math.log(max(aspect, 0.01))) / math.log(5), 0, 1)

    score = area_ratio * 0.45 + extent * 0.25 + center_score * 0.2 + aspect_score * 0.1
    return {
        "score": score,
        "areaRatio": area_ratio,
        "extent": extent,
        "centerScore": center_score,
        "aspectRatio": aspect,
    }


def find_roof_candidate(frame: Any) -> dict[str, Any] | None:
    processed, scale = preprocess(frame)
    height, width = processed.shape[:2]
    contours, _ = cv2.findContours(processed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    best: dict[str, Any] | None = None
    min_area = width * height * 0.03

    for contour in contours:
      area = cv2.contourArea(contour)
      if area < min_area:
          continue

      perimeter = cv2.arcLength(contour, True)
      if perimeter <= 0:
          continue

      approx = cv2.approxPolyDP(contour, 0.025 * perimeter, True)
      if len(approx) < 4:
          hull = cv2.convexHull(contour)
          approx = cv2.approxPolyDP(hull, 0.025 * cv2.arcLength(hull, True), True)

      if len(approx) < 4 or len(approx) > 10:
          continue

      x, y, w, h = cv2.boundingRect(approx)
      aspect = w / max(h, 1)
      if aspect < 0.25 or aspect > 4.5:
          continue

      scores = candidate_score(approx, width, height)
      if scores["areaRatio"] < 0.03 or scores["extent"] < 0.18:
          continue

      original_area = polygon_area_original(approx, scale)
      original_points = point_list(approx, scale)
      original_bbox = {
          "x": int(round(x / scale)),
          "y": int(round(y / scale)),
          "width": int(round(w / scale)),
          "height": int(round(h / scale)),
      }

      candidate = {
          "boundaryPoints": original_points,
          "pixelArea": round(original_area, 2),
          "boundingBox": original_bbox,
          "areaRatio": round_metric(scores["areaRatio"]),
          "score": round_metric(scores["score"]),
          "source": "opencv-contour",
      }

      if best is None or candidate["score"] > best["score"]:
          best = candidate

    return best


def encode_frame(frame: Any) -> dict[str, Any] | None:
    ok, encoded = cv2.imencode(
        ".jpg",
        frame,
        [int(cv2.IMWRITE_JPEG_QUALITY), 82],
    )

    if not ok:
        return None

    height, width = frame.shape[:2]
    data = base64.b64encode(encoded).decode("ascii")

    return {
        "mimeType": "image/jpeg",
        "width": width,
        "height": height,
        "dataUrl": f"data:image/jpeg;base64,{data}",
    }


def consistency_score(candidates: list[dict[str, Any]], image_area: float) -> float:
    if len(candidates) <= 1 or image_area <= 0:
        return 1.0 if candidates else 0.0

    area_ratios = [float(candidate["pixelArea"]) / image_area for candidate in candidates]
    mean_area = sum(area_ratios) / len(area_ratios)
    if mean_area <= 0:
        return 0.0

    normalized_area_spread = (
        sum(abs(value - mean_area) for value in area_ratios) / len(area_ratios)
    ) / mean_area

    centers = []
    for candidate in candidates:
        box = candidate["boundingBox"]
        centers.append((box["x"] + box["width"] / 2, box["y"] + box["height"] / 2))

    mean_x = sum(x for x, _ in centers) / len(centers)
    mean_y = sum(y for _, y in centers) / len(centers)
    diagonal = math.sqrt(image_area)
    center_spread = (
        sum(math.dist((x, y), (mean_x, mean_y)) for x, y in centers) / len(centers)
    ) / max(diagonal, 1)

    score = 1 - clamp(normalized_area_spread * 0.7 + center_spread * 1.5, 0, 1)
    return round_metric(score)


def analyze_image(image_path: str) -> dict[str, Any]:
    warnings: list[str] = []

    if not os.path.exists(image_path):
        return {
            "success": False,
            "error": "Uploaded image file was not found.",
            "analysis": empty_analysis(warnings),
        }

    frame = cv2.imread(image_path, cv2.IMREAD_COLOR)
    if frame is None:
        return {
            "success": False,
            "error": "Could not decode uploaded image. The file may be unsupported or corrupted.",
            "analysis": empty_analysis(warnings),
        }

    height, width = frame.shape[:2]
    candidate = find_roof_candidate(frame)
    frame_results: list[dict[str, Any]] = [
        {
            "frameIndex": 0,
            "timeRatio": 0,
            "candidateFound": candidate is not None,
        }
    ]

    if not candidate:
        warnings.append("No plausible roof boundary contour was found in the uploaded image.")
        return {
            "success": False,
            "error": "No plausible roof contour found.",
            "analysis": {
                "framesRequested": 1,
                "framesAnalyzed": 0,
                "selectedFrameIndex": -1,
                "imageWidth": width,
                "imageHeight": height,
                "roofCandidate": None,
                "confidence": 0,
                "consistencyScore": 0,
                "frameResults": frame_results,
                "warnings": warnings,
                "limitations": limitations(),
            },
        }

    image_area = float(max(width * height, 1))
    selected_frame = encode_frame(frame)
    frame_results[0].update(
        {
            "pixelArea": candidate["pixelArea"],
            "areaRatio": candidate["areaRatio"],
            "score": candidate["score"],
        }
    )
    consistency = consistency_score([candidate], image_area)

    confidence = round_metric(
        clamp(candidate["score"] * 0.65 + consistency * 0.35, 0, 1)
    )

    return {
        "success": True,
        "analysis": {
            "framesRequested": 1,
            "framesAnalyzed": 1,
            "selectedFrameIndex": 0,
            "selectedFrameTimeRatio": 0,
            "imageWidth": width,
            "imageHeight": height,
            "roofCandidate": {
                "boundaryPoints": candidate["boundaryPoints"],
                "pixelArea": candidate["pixelArea"],
                "boundingBox": candidate["boundingBox"],
                "areaRatio": candidate["areaRatio"],
                "source": candidate["source"],
            },
            "selectedFrame": selected_frame,
            "confidence": confidence,
            "consistencyScore": consistency,
            "frameResults": frame_results,
            "warnings": warnings,
            "limitations": limitations(),
        },
    }


def empty_analysis(
    warnings: list[str], image_width: int = 0, image_height: int = 0
) -> dict[str, Any]:
    return {
        "framesRequested": 0,
        "framesAnalyzed": 0,
        "selectedFrameIndex": -1,
        "imageWidth": image_width,
        "imageHeight": image_height,
        "roofCandidate": None,
        "confidence": 0,
        "consistencyScore": 0,
        "frameResults": [],
        "warnings": warnings,
        "limitations": limitations(),
    }


def limitations() -> list[str]:
    return [
        "This is a pixel-based roof geometry estimate, not calibrated real-world area.",
        "Square-foot area, usable solar area, and panel layout require a known dimension or calibration step.",
        "No exact 3D reconstruction is inferred from the uploaded rooftop image.",
    ]


def main() -> None:
    if len(sys.argv) < 2:
        emit(
            {
                "success": False,
                "error": "Image path argument is required.",
                "analysis": empty_analysis(["No uploaded image path was provided."]),
            }
        )
        return

    try:
        emit(analyze_image(sys.argv[1]))
    except Exception as exc:
        emit(
            {
                "success": False,
                "error": "OpenCV rooftop analysis failed.",
                "details": str(exc),
                "analysis": empty_analysis([str(exc)]),
            }
        )


if __name__ == "__main__":
    main()
