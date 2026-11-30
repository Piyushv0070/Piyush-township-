export interface Point2D {
  x: number;
  y: number;
}

/**
 * Calculates the polygon centroid for anchor labels and camera targeting
 */
export function calculateCentroid(points: Point2D[]): Point2D {
  if (!points || points.length === 0) return { x: 0, y: 0 };
  if (points.length === 1) return { ...points[0] };

  let totalX = 0;
  let totalY = 0;
  for (const pt of points) {
    totalX += pt.x;
    totalY += pt.y;
  }
  return {
    x: Math.round((totalX / points.length) * 100) / 100,
    y: Math.round((totalY / points.length) * 100) / 100,
  };
}

/**
 * Calculates polygon area in pixels using Shoelace formula
 */
export function calculatePolygonAreaPx(points: Point2D[]): number {
  if (!points || points.length < 3) return 0;
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length;
    area += points[i].x * points[j].y;
    area -= points[j].x * points[i].y;
  }
  return Math.abs(area) / 2;
}

/**
 * Converts polygon bounding dimensions to feet based on scale factor
 */
export function calculateDimensionsFromCoords(points: Point2D[], scaleFtPerPx = 0.25): { widthFt: number; depthFt: number } {
  if (!points || points.length < 2) return { widthFt: 30, depthFt: 50 };

  const xs = points.map(p => p.x);
  const ys = points.map(p => p.y);

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const widthPx = maxX - minX;
  const heightPx = maxY - minY;

  const widthFt = Math.max(15, Math.round((widthPx * scaleFtPerPx) / 5) * 5);
  const depthFt = Math.max(25, Math.round((heightPx * scaleFtPerPx) / 5) * 5);

  return { widthFt, depthFt };
}
