
export function chartSegments(points) {
  const segments = [];
  let current = [];
  for (const point of points) {
    if (point.score === null) {
      if (current.length) segments.push(current);
      current = [];
    } else {
      current.push(point);
    }
  }
  if (current.length) segments.push(current);
  return segments;
}

