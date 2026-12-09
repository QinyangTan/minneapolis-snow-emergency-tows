/** Local, mirrored frame-difference controls. No identity or hand model. */
export function motionZone(current, previous, width, height) {
  if (!previous || current.length !== previous.length) return 0;
  const counts = [0, 0, 0];
  const pixels = [0, 0, 0];
  for (let y = Math.floor(height * 0.15); y < Math.floor(height * 0.85); y++) {
    for (let x = 0; x < width; x++) {
      const zone = Math.min(2, Math.floor(x * 3 / width));
      const i = (y * width + x) * 4;
      pixels[zone]++;
      const delta = (Math.abs(current[i] - previous[i]) + Math.abs(current[i+1] - previous[i+1]) + Math.abs(current[i+2] - previous[i+2])) / 3;
      if (delta > 30) counts[zone]++;
    }
  }
  const scores = counts.map((n, i) => n / Math.max(1, pixels[i]));
  const ranked = scores.map((score, i) => ({score, day: i + 1})).sort((a, b) => b.score - a.score);
  // Ignore dim/no motion, whole-frame lighting changes and ambiguous movement.
  return ranked[0].score >= 0.055 && ranked[0].score < 0.65 && ranked[0].score > ranked[1].score * 1.8 ? ranked[0].day : 0;
}

export function createMotionGate() {
  let candidate = 0, since = 0, lastMotion = 0, cooldown = 0;
  return (day, now) => {
    if (now < cooldown) return { day: 0, progress: 0 };
    if (!day) {
      if (now - lastMotion > 250) { candidate = 0; since = now; }
      return { day: 0, progress: 0 };
    }
    if (candidate !== day || now - lastMotion > 250) { candidate = day; since = now; }
    lastMotion = now;
    const progress = Math.min(1, (now - since) / 650);
    if (progress === 1) { cooldown = now + 1800; candidate = 0; return { day, progress: 1 }; }
    return { day: 0, progress };
  };
}
