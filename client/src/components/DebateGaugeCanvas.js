import React, { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';

/**
 * Interactive HTML5 <canvas> semicircular debate balance gauge.
 * Renders a crisp high-DPI arc showing In Favor (%) vs Against (%) verdict score
 * with smooth requestAnimationFrame easing.
 */
function DebateGaugeCanvas({ verdict = 50 }) {
  const canvasRef = useRef(null);
  const currentValRef = useRef(50);
  const { theme } = useTheme();

  // verdict: 0 = 100% In Favor, 100 = 100% Against
  const forPercent = Math.max(0, Math.min(100, 100 - verdict));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 220;
    const height = 132;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const isDark = theme === 'dark';
    const trackColor = isDark ? '#1e293b' : '#e2e8f0';
    const textColor = isDark ? '#f8fafc' : '#0f172a';
    const mutedColor = isDark ? '#94a3b8' : '#64748b';
    const needleColor = isDark ? '#f8fafc' : '#0f172a';

    let animId;
    const target = forPercent;

    const draw = () => {
      const diff = target - currentValRef.current;
      if (Math.abs(diff) > 0.2) {
        currentValRef.current += diff * 0.14;
      } else {
        currentValRef.current = target;
      }

      const pct = currentValRef.current;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height - 22;
      const radius = 80;
      const lineWidth = 14;

      // Base track arc
      ctx.beginPath();
      ctx.arc(cx, cy, radius, Math.PI, 2 * Math.PI, false);
      ctx.strokeStyle = trackColor;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Split point angle: PI (left = For) -> 2*PI (right = Against)
      const splitAngle = Math.PI + (pct / 100) * Math.PI;

      // In Favor arc (left side, emerald)
      if (pct > 0.5) {
        const gradFor = ctx.createLinearGradient(cx - radius, cy, cx + radius, cy);
        gradFor.addColorStop(0, '#059669');
        gradFor.addColorStop(1, '#34d399');
        ctx.beginPath();
        ctx.arc(cx, cy, radius, Math.PI, splitAngle, false);
        ctx.strokeStyle = gradFor;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Against arc (right side, rose)
      if (pct < 99.5) {
        const gradAgainst = ctx.createLinearGradient(cx - radius, cy, cx + radius, cy);
        gradAgainst.addColorStop(0, '#fb7185');
        gradAgainst.addColorStop(1, '#e11d48');
        ctx.beginPath();
        ctx.arc(cx, cy, radius, splitAngle, 2 * Math.PI, false);
        ctx.strokeStyle = gradAgainst;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Marker dot on the arc
      const dotX = cx + Math.cos(splitAngle) * radius;
      const dotY = cy + Math.sin(splitAngle) * radius;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 7, 0, Math.PI * 2);
      ctx.fillStyle = needleColor;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = isDark ? '#111827' : '#ffffff';
      ctx.stroke();

      // Center score typography
      const roundedFor = Math.round(pct);
      const roundedAgainst = 100 - roundedFor;
      ctx.fillStyle = textColor;
      ctx.font = '800 22px "Plus Jakarta Sans", Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${roundedFor}% / ${roundedAgainst}%`, cx, cy - 26);

      ctx.fillStyle = mutedColor;
      ctx.font = '600 11px Inter, sans-serif';
      const leanLabel =
        roundedFor > 55
          ? 'Leaning In Favor'
          : roundedFor < 45
          ? 'Leaning Against'
          : 'Balanced Debate';
      ctx.fillText(leanLabel, cx, cy - 5);

      ctx.restore();

      if (Math.abs(target - currentValRef.current) > 0.2) {
        animId = window.requestAnimationFrame(draw);
      }
    };

    animId = window.requestAnimationFrame(draw);
    return () => {
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, [forPercent, theme]);

  return (
    <figure className="np-gauge-figure">
      <canvas
        ref={canvasRef}
        className="np-gauge-canvas"
        role="img"
        aria-label={`Debate balance gauge: ${forPercent}% in favor, ${100 - forPercent}% against`}
      />
      <figcaption className="np-gauge-caption">
        AI Persuasion Balance
      </figcaption>
    </figure>
  );
}

export default DebateGaugeCanvas;
