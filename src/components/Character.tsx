import type { SpriteKind } from '../types';

interface CharacterProps {
  kind: SpriteKind;
  className?: string;
  rotation?: number;
}

export function Character({ kind, className = '', rotation }: CharacterProps) {
  const style = rotation === undefined ? undefined : { transform: `rotate(${rotation}deg)` };
  if (kind === 'rocket') {
    return (
      <svg className={className} style={style} viewBox="0 0 80 80" aria-hidden="true">
        <path d="M25 51C21 34 31 16 53 10c6 21-1 39-17 47Z" fill="#fb7185" stroke="#24304a" strokeWidth="3" />
        <circle cx="47" cy="27" r="7" fill="#d9f7ff" stroke="#24304a" strokeWidth="3" />
        <path d="m27 48-13 4 9-16m15 22-4 13 16-9" fill="#fbbf24" stroke="#24304a" strokeWidth="3" strokeLinejoin="round" />
        <path d="m26 54-5 13 14-7" fill="#fb923c" />
      </svg>
    );
  }
  if (kind === 'beetle') {
    return (
      <svg className={className} style={style} viewBox="0 0 80 80" aria-hidden="true">
        <path d="M26 30 18 18m36 12 8-12" stroke="#24304a" strokeWidth="3" strokeLinecap="round" />
        <circle cx="18" cy="16" r="4" fill="#a78bfa" />
        <circle cx="62" cy="16" r="4" fill="#a78bfa" />
        <ellipse cx="40" cy="45" rx="23" ry="25" fill="#8b75f5" stroke="#24304a" strokeWidth="3" />
        <path d="M40 23v44M18 42H9m53 0h9M21 57l-8 7m46-7 8 7" stroke="#24304a" strokeWidth="3" strokeLinecap="round" />
        <circle cx="32" cy="38" r="3" fill="#fff" />
        <circle cx="48" cy="38" r="3" fill="#fff" />
        <path d="M35 51q5 5 10 0" fill="none" stroke="#24304a" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'ball') {
    return (
      <svg className={className} style={style} viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="40" r="28" fill="#fb923c" stroke="#24304a" strokeWidth="3" />
        <path d="M15 31q22 9 50 0M19 54q19-15 42 0M31 13q10 20 1 54M53 18q-14 20-5 49" fill="none" stroke="#ffe8be" strokeWidth="4" />
        <circle cx="32" cy="37" r="3" fill="#24304a" />
        <circle cx="48" cy="37" r="3" fill="#24304a" />
        <path d="M34 47q6 5 12 0" fill="none" stroke="#24304a" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg className={className} style={style} viewBox="0 0 80 80" aria-hidden="true">
      <path d="m19 34 4-23 18 15 18-15 3 24" fill="#f6ad55" stroke="#24304a" strokeWidth="3" strokeLinejoin="round" />
      <path d="M15 40c0-15 11-24 25-24s25 9 25 24v11c0 12-10 20-25 20S15 63 15 51Z" fill="#fb923c" stroke="#24304a" strokeWidth="3" />
      <path d="M23 45q7-7 14 0m7 0q7-7 14 0" fill="none" stroke="#24304a" strokeWidth="3" strokeLinecap="round" />
      <circle cx="31" cy="45" r="2" fill="#24304a" />
      <circle cx="49" cy="45" r="2" fill="#24304a" />
      <path d="m37 53 3 3 3-3m-8 8q5 4 10 0" fill="none" stroke="#24304a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
