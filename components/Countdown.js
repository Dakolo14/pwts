'use client';
import { useEffect, useState } from 'react';

function diff(target) {
  const ms = Math.max(0, new Date(target).getTime() - Date.now());
  return {
    days: Math.floor(ms / 86400000),
    hours: Math.floor(ms / 3600000) % 24,
    min: Math.floor(ms / 60000) % 60,
    sec: Math.floor(ms / 1000) % 60,
    done: ms === 0,
  };
}

const pad = (n) => String(n).padStart(2, '0');

export default function Countdown({ target, light = false }) {
  const [t, setT] = useState(null);
  useEffect(() => {
    setT(diff(target));
    const id = setInterval(() => setT(diff(target)), 1000);
    return () => clearInterval(id);
  }, [target]);

  const cells = [
    ['days', 'Days'],
    ['hours', 'Hours'],
    ['min', 'Min'],
    ['sec', 'Sec'],
  ];
  if (t?.done) return <div className={`countdown ${light ? 'light' : ''}`}><span className="cd-live">We're live 🎉</span></div>;
  return (
    <div className={`countdown ${light ? 'light' : ''}`} aria-label="Countdown to the party">
      {cells.map(([k, label]) => (
        <div className="cd-cell" key={k}>
          <span className="cd-num">{t ? pad(t[k]) : '--'}</span>
          <span className="cd-label">{label}</span>
        </div>
      ))}
    </div>
  );
}
