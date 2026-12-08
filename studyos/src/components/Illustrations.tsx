import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Brain,
  Calculator,
  Code2,
  FlaskConical,
  Globe,
  Landmark,
  Sigma,
  Sparkles,
} from 'lucide-react';
import { MotionPreference, SubjectIcon } from '../types/study';
import { PlantStageName } from '../utils/studyLogic';
import { shouldReduceMotion } from '../utils/themeEngine';

export function StudyOSLogo({
  size = 32,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* Architectural rounded badge */}
      <rect
        x="2"
        y="2"
        width="36"
        height="36"
        rx="10"
        fill="var(--primary)"
      />
      <rect
        x="2.75"
        y="2.75"
        width="34.5"
        height="34.5"
        rx="9.25"
        stroke="var(--on-primary)"
        strokeOpacity="0.18"
        strokeWidth="1.5"
      />
      {/* Abstract interlocking S-folio spine */}
      <path
        d="M25.5 11.5H16.5C13.7 11.5 11.5 13.6 11.5 16.3C11.5 19.1 13.7 20.6 16.8 21.3L22.8 22.6C25.3 23.2 26.8 24.4 26.8 26.6C26.8 28.9 24.9 30.5 22.1 30.5H13.5"
        stroke="var(--on-primary)"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Architectural folio corner fold */}
      <path
        d="M11.5 29.5L15.5 25.5"
        stroke="var(--on-primary)"
        strokeOpacity="0.48"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Warm orbital focus spark */}
      <circle
        cx="28.5"
        cy="11.5"
        r="4.2"
        fill="var(--reward)"
        stroke="var(--primary)"
        strokeWidth="1.6"
      />
      <circle cx="28.5" cy="11.5" r="1.35" fill="var(--on-primary)" />
    </svg>
  );
}

export function SubjectGlyph({
  icon,
  className = 'w-4 h-4',
}: {
  icon: SubjectIcon;
  className?: string;
}) {
  switch (icon) {
    case 'code':
      return <Code2 className={className} strokeWidth={1.9} aria-hidden="true" />;
    case 'sigma':
      return <Sigma className={className} strokeWidth={1.9} aria-hidden="true" />;
    case 'brain':
      return <Brain className={className} strokeWidth={1.9} aria-hidden="true" />;
    case 'landmark':
      return <Landmark className={className} strokeWidth={1.9} aria-hidden="true" />;
    case 'flask':
      return <FlaskConical className={className} strokeWidth={1.9} aria-hidden="true" />;
    case 'calculator':
      return <Calculator className={className} strokeWidth={1.9} aria-hidden="true" />;
    case 'globe':
      return <Globe className={className} strokeWidth={1.9} aria-hidden="true" />;
    case 'book':
    default:
      return <BookOpen className={className} strokeWidth={1.9} aria-hidden="true" />;
  }
}

export function CountUpNumber({
  value,
  suffix = '',
  motionPref = 'system',
  className = '',
}: {
  value: number;
  suffix?: string;
  motionPref?: MotionPreference;
  className?: string;
}) {
  const reduced = shouldReduceMotion(motionPref);
  const [displayVal, setDisplayVal] = useState(() => (reduced ? value : 0));
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (reduced || hasAnimatedRef.current) {
      setDisplayVal(value);
      return;
    }
    hasAnimatedRef.current = true;
    const duration = 500;
    let start: number | null = null;
    let rafId = 0;

    const tick = (now: number) => {
      if (start === null) start = now;
      const elapsed = Math.max(0, now - start);
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayVal(Math.round(value * eased));
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setDisplayVal(value);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [value, reduced]);

  return (
    <span className={className} aria-label={`${value}${suffix}`}>
      <span aria-hidden="true">
        {displayVal}
        {suffix}
      </span>
    </span>
  );
}

export function ProgressRing({
  pct,
  size = 86,
  strokeWidth = 7,
  colorVar = 'var(--primary)',
  centerLabel,
  centerSublabel,
  ariaLabel,
  motionPref = 'system',
}: {
  pct: number;
  size?: number;
  strokeWidth?: number;
  colorVar?: string;
  centerLabel: string;
  centerSublabel?: string;
  ariaLabel: string;
  motionPref?: MotionPreference;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  const reduced = shouldReduceMotion(motionPref);
  const [animatedPct, setAnimatedPct] = useState(() => (reduced ? clamped : 0));
  const animatedOnceRef = useRef(false);

  useEffect(() => {
    if (reduced) {
      setAnimatedPct(clamped);
      return;
    }
    if (!animatedOnceRef.current) {
      animatedOnceRef.current = true;
      const raf = window.requestAnimationFrame(() => {
        setAnimatedPct(clamped);
      });
      return () => window.cancelAnimationFrame(raf);
    }
    setAnimatedPct(clamped);
  }, [clamped, reduced]);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - animatedPct / 100);

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--ring-track)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={colorVar}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: reduced ? 'none' : 'stroke-dashoffset 720ms var(--ease-out)',
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-none">
        <span className="font-mono text-sm font-bold tabular-nums text-[var(--text)]">
          {centerLabel}
        </span>
        {centerSublabel && (
          <span className="text-[10px] font-medium text-[var(--muted)] mt-0.5">
            {centerSublabel}
          </span>
        )}
      </div>
    </div>
  );
}

export function GrowPlantIllustration({
  stage,
  className = 'w-14 h-14',
}: {
  stage: PlantStageName;
  className?: string;
}) {
  return (
    <svg
      key={stage}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`${className} anim-plant-pop`}
    >
      {/* Subtle sunlit halo behind upper specimen on Bloom & Canopy */}
      {(stage === 'bloom' || stage === 'canopy') && (
        <circle
          cx="32"
          cy="22"
          r={stage === 'canopy' ? 19 : 15}
          fill="var(--primary-soft)"
          opacity={stage === 'canopy' ? 0.9 : 0.65}
        />
      )}

      {/* Soil mound & warm pebbles */}
      <path
        d="M21 42C24 39.2 40 39.2 43 42"
        fill="var(--surface-2)"
        stroke="var(--border-strong)"
        strokeWidth="1.4"
      />
      <circle cx="25.5" cy="41.3" r="1" fill="var(--reward)" />
      <circle cx="38.5" cy="41.4" r="1" fill="var(--border-strong)" />

      {/* Pot & Terracotta Rim */}
      <path
        d="M20 45H44L40.8 56.2C40.5 57.3 39.5 58 38.4 58H25.6C24.5 58 23.5 57.3 23.2 56.2L20 45Z"
        fill="var(--surface-2)"
        stroke="var(--border-strong)"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M22.2 49.5H41.8"
        stroke="var(--border)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <rect
        x="17.5"
        y="41.5"
        width="29"
        height="4.8"
        rx="2.4"
        fill="var(--surface)"
        stroke="var(--border-strong)"
        strokeWidth="1.7"
      />

      {/* Lively swaying botanical specimen */}
      <g className={stage === 'seed' ? '' : 'plant-breeze'}>
        {stage === 'seed' && (
          <g>
            <ellipse
              cx="32"
              cy="38.2"
              rx="4.3"
              ry="3.1"
              fill="var(--reward-soft)"
              stroke="var(--reward)"
              strokeWidth="1.6"
            />
            <path
              d="M32 35V31.5"
              stroke="var(--success)"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
            <circle cx="32" cy="29.5" r="1.2" fill="var(--primary)" />
          </g>
        )}

        {stage === 'sprout' && (
          <g>
            <path d="M32 41.5V27" stroke="var(--success)" strokeWidth="2.1" strokeLinecap="round" />
            <path
              d="M32 31C26.5 30 23.5 25.5 25.5 22C29 21 32 25 32 31Z"
              fill="var(--success-soft)"
              stroke="var(--success)"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path d="M32 30L27.5 24.8" stroke="var(--success)" strokeWidth="1.1" strokeLinecap="round" />
            <path
              d="M32 33C36.8 32 39.8 28.5 38 25C35.2 24 32 27.5 32 33Z"
              fill="var(--success-soft)"
              stroke="var(--success)"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <circle cx="28" cy="20.5" r="1.1" fill="var(--reward)" />
          </g>
        )}

        {stage === 'leaf' && (
          <g>
            <path d="M32 41.5V20" stroke="var(--success)" strokeWidth="2.2" strokeLinecap="round" />
            <path
              d="M32 34C24.5 33.8 20.5 28 22.8 23.8C27 22.8 31 27.2 32 34Z"
              fill="var(--success-soft)"
              stroke="var(--success)"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path d="M31.4 33L25 26.5" stroke="var(--success)" strokeWidth="1.1" strokeLinecap="round" />
            <path
              d="M32 29.5C39.5 29.3 43.5 23.8 41.2 19.6C37 18.6 33 23 32 29.5Z"
              fill="var(--success-soft)"
              stroke="var(--success)"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path d="M32.6 28.5L38.8 22.2" stroke="var(--success)" strokeWidth="1.1" strokeLinecap="round" />
            <path
              d="M32 22.5C28.2 18.5 28.2 13 32 11.5C35.8 13 35.8 18.5 32 22.5Z"
              fill="var(--primary-soft)"
              stroke="var(--primary)"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <circle cx="32" cy="16" r="1.2" fill="var(--reward)" />
          </g>
        )}

        {stage === 'bush' && (
          <g>
            <path d="M32 41.5V18.5" stroke="var(--success)" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M32 34C28 31 24 29 22 25" stroke="var(--success)" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M32 31C36 28 40 26 42 22" stroke="var(--success)" strokeWidth="1.6" strokeLinecap="round" />
            {/* Lower foliage */}
            <path
              d="M27.5 31C21.5 31.5 18 27 20 23C24 22 27 25.8 27.5 31Z"
              fill="var(--success-soft)"
              stroke="var(--success)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M36.5 28.5C42.5 29 46 24.5 44 20.5C40 19.5 37 23.5 36.5 28.5Z"
              fill="var(--success-soft)"
              stroke="var(--success)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Mid foliage */}
            <path
              d="M32 25C25.5 24 22.5 19.5 25 15.5C28.8 15 31.5 19 32 25Z"
              fill="var(--success-soft)"
              stroke="var(--success)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M32 24.5C38.5 23.5 41.5 19 39 15C35.2 14.5 32.5 18.5 32 24.5Z"
              fill="var(--success-soft)"
              stroke="var(--success)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M32 19.5C29 15 29.5 10.5 32 9.5C34.5 10.5 35 15 32 19.5Z"
              fill="var(--primary-soft)"
              stroke="var(--primary)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <circle cx="22.5" cy="16" r="1.2" fill="var(--reward)" />
            <circle cx="42" cy="14.5" r="1.1" fill="var(--primary)" />
          </g>
        )}

        {stage === 'bud' && (
          <g>
            <path d="M32 41.5V16" stroke="var(--success)" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M32 33L24 25" stroke="var(--success)" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M32 30L40.5 22.5" stroke="var(--success)" strokeWidth="1.6" strokeLinecap="round" />
            <path
              d="M27 29.5C20.5 30 17.5 25 19.5 21C23.5 20 26.8 24.2 27 29.5Z"
              fill="var(--success-soft)"
              stroke="var(--success)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M37 27C43.5 27.5 46.5 22.5 44.5 18.5C40.5 17.5 37.2 21.8 37 27Z"
              fill="var(--success-soft)"
              stroke="var(--success)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M32 24.5C26 23.5 24 19 26.5 15.5C29.5 15 31.8 19 32 24.5Z"
              fill="var(--success-soft)"
              stroke="var(--success)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Twin glowing flower buds */}
            <circle cx="32" cy="13.5" r="4.8" fill="var(--reward-soft)" stroke="var(--reward)" strokeWidth="1.7" />
            <path d="M29.2 15.8C30.5 12.2 33.5 12.2 34.8 15.8" stroke="var(--primary)" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="22.8" cy="22.8" r="2.6" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="1.4" />
          </g>
        )}

        {stage === 'bloom' && (
          <g>
            <path d="M32 41.5V16.5" stroke="var(--success)" strokeWidth="2.2" strokeLinecap="round" />
            <path
              d="M32 34.5C24.5 34.5 19.5 29 21.8 24.5C26 23.5 30.8 28 32 34.5Z"
              fill="var(--success-soft)"
              stroke="var(--success)"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path d="M31.2 33.5L24.5 27" stroke="var(--success)" strokeWidth="1.1" strokeLinecap="round" />
            <path
              d="M32 30.5C39.5 30.5 44.5 25 42.2 20.5C38 19.5 33.2 24 32 30.5Z"
              fill="var(--success-soft)"
              stroke="var(--success)"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path d="M32.8 29.5L39.5 23" stroke="var(--success)" strokeWidth="1.1" strokeLinecap="round" />
            {/* 6-petal crisp bloom */}
            <circle cx="32" cy="8.8" r="3.6" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="1.5" />
            <circle cx="26.2" cy="12.2" r="3.6" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="1.5" />
            <circle cx="37.8" cy="12.2" r="3.6" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="1.5" />
            <circle cx="26.5" cy="18.2" r="3.6" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="1.5" />
            <circle cx="37.5" cy="18.2" r="3.6" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="1.5" />
            <circle cx="32" cy="14.5" r="3.6" fill="var(--reward)" stroke="var(--surface)" strokeWidth="1.2" />
            {/* Pollen sparks */}
            <circle cx="20" cy="12" r="1.2" fill="var(--reward)" />
            <circle cx="44" cy="10.5" r="1.3" fill="var(--primary)" />
          </g>
        )}

        {stage === 'canopy' && (
          <g>
            {/* Primary + secondary arching stems */}
            <path d="M32 41.5C31.5 31 32 23 32 14.5" stroke="var(--success)" strokeWidth="2.3" strokeLinecap="round" />
            <path d="M32 35C26 30 22 25.5 20.5 19" stroke="var(--success)" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M32 33C38 29 42 25 44 19.5" stroke="var(--success)" strokeWidth="1.8" strokeLinecap="round" />
            {/* Rich multi-leaf canopy */}
            <path
              d="M31.5 36.5C23 36.8 18.5 31.5 20.8 27C25 25.8 30 30 31.5 36.5Z"
              fill="var(--success-soft)"
              stroke="var(--success)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M32.5 34.5C41 34.8 45.5 29.5 43.2 25C39 23.8 34 28 32.5 34.5Z"
              fill="var(--success-soft)"
              stroke="var(--success)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M27.5 27.5C21.5 26 19.5 21.5 22 18C25.5 17.8 28 21.5 27.5 27.5Z"
              fill="var(--success-soft)"
              stroke="var(--success)"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M37 26.5C43 25 45 20.5 42.5 17C39 16.8 36.5 20.5 37 26.5Z"
              fill="var(--success-soft)"
              stroke="var(--success)"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Main crown flower */}
            <circle cx="32" cy="7.5" r="3.4" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="1.5" />
            <circle cx="26.5" cy="10.8" r="3.4" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="1.5" />
            <circle cx="37.5" cy="10.8" r="3.4" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="1.5" />
            <circle cx="27" cy="16.5" r="3.4" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="1.5" />
            <circle cx="37" cy="16.5" r="3.4" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="1.5" />
            <circle cx="32" cy="13" r="3.5" fill="var(--reward)" stroke="var(--surface)" strokeWidth="1.2" />
            {/* Side twin blossom */}
            <circle cx="19.5" cy="16.2" r="2.6" fill="var(--reward-soft)" stroke="var(--reward)" strokeWidth="1.4" />
            <circle cx="19.5" cy="16.2" r="1.2" fill="var(--primary)" />
            <circle cx="44.8" cy="17.2" r="2.6" fill="var(--reward-soft)" stroke="var(--reward)" strokeWidth="1.4" />
            <circle cx="44.8" cy="17.2" r="1.2" fill="var(--primary)" />
            {/* Floating sparkles */}
            <circle cx="14.5" cy="11" r="1.3" fill="var(--reward)" />
            <circle cx="49" cy="11.5" r="1.4" fill="var(--primary)" />
            <circle cx="24" cy="5.5" r="1" fill="var(--success)" />
            <circle cx="40.5" cy="6" r="1" fill="var(--reward)" />
          </g>
        )}
      </g>
    </svg>
  );
}

export function EmptyStateIllustration({
  variant,
  className = 'w-24 h-20',
}: {
  variant: 'tasks' | 'subjects' | 'sessions' | 'exams';
  className?: string;
}) {
  return (
    <svg viewBox="0 0 120 96" fill="none" aria-hidden="true" className={className}>
      {/* Soft flat accent shape shared across unified style */}
      <circle cx="60" cy="48" r="34" fill="var(--primary-soft)" />
      {/* Subtle botanical leaf lines tailored gracefully for Sage & light themes */}
      <path
        d="M22 66C24 58 30 54 36 54C34 61 29 66 22 66Z"
        fill="var(--success-soft)"
        stroke="var(--border-strong)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {variant === 'tasks' && (
        <g>
          <rect x="34" y="24" width="52" height="52" rx="10" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.8" />
          <rect x="44" y="37" width="10" height="10" rx="3" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="1.6" />
          <path d="M46.5 42L48.5 44L52 39.5" stroke="var(--primary)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="60" y1="42" x2="77" y2="42" stroke="var(--text)" strokeWidth="2" strokeLinecap="round" />
          <rect x="44" y="54" width="10" height="10" rx="3" stroke="var(--border-strong)" strokeWidth="1.6" />
          <line x1="60" y1="59" x2="74" y2="59" stroke="var(--muted)" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}
      {variant === 'subjects' && (
        <g>
          <rect x="30" y="28" width="26" height="44" rx="6" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.8" />
          <rect x="46" y="22" width="28" height="50" rx="6" fill="var(--surface)" stroke="var(--primary)" strokeWidth="1.8" />
          <rect x="64" y="30" width="26" height="42" rx="6" fill="var(--surface-2)" stroke="var(--border-strong)" strokeWidth="1.8" />
          <circle cx="60" cy="34" r="4" fill="var(--reward)" />
          <line x1="53" y1="48" x2="67" y2="48" stroke="var(--muted)" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}
      {variant === 'sessions' && (
        <g>
          <circle cx="60" cy="50" r="24" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.8" />
          <circle cx="60" cy="50" r="18" stroke="var(--primary)" strokeWidth="2.4" strokeDasharray="84 30" strokeLinecap="round" />
          <path d="M60 40V50L67 54" stroke="var(--text)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="53" y1="21" x2="67" y2="21" stroke="var(--border-strong)" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {variant === 'exams' && (
        <g>
          <rect x="32" y="26" width="56" height="48" rx="9" fill="var(--surface)" stroke="var(--border-strong)" strokeWidth="1.8" />
          <line x1="32" y1="39" x2="88" y2="39" stroke="var(--border)" strokeWidth="1.6" />
          <circle cx="46" cy="54" r="5" fill="var(--reward-soft)" stroke="var(--reward)" strokeWidth="1.6" />
          <line x1="57" y1="54" x2="77" y2="54" stroke="var(--text)" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

export function OceanWaveDivider() {
  return (
    <svg
      viewBox="0 0 600 18"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="ocean-wave-divider w-full h-3.5 opacity-60"
    >
      <path
        d="M0 9C35 2 70 2 105 9C140 16 175 16 210 9C245 2 280 2 315 9C350 16 385 16 420 9C455 2 490 2 525 9C560 16 585 14 600 9"
        stroke="var(--primary)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ConfettiBurst({
  active,
  motionPref = 'system',
}: {
  active: boolean;
  motionPref?: MotionPreference;
}) {
  if (!active) return null;
  const reduced = shouldReduceMotion(motionPref);

  if (reduced) {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border border-[var(--reward)] text-[var(--reward)] bg-[var(--reward-soft)]"
      >
        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Daily goal reached</span>
      </span>
    );
  }

  const pieces = [
    { cx: '-52px', cy: '-42px', cr: '-140deg', bg: 'var(--primary)' },
    { cx: '-24px', cy: '-62px', cr: '120deg', bg: 'var(--reward)' },
    { cx: '12px', cy: '-68px', cr: '-90deg', bg: 'var(--success)' },
    { cx: '46px', cy: '-48px', cr: '160deg', bg: 'var(--primary)' },
    { cx: '64px', cy: '-24px', cr: '-180deg', bg: 'var(--reward)' },
    { cx: '-68px', cy: '-18px', cr: '110deg', bg: 'var(--success)' },
    { cx: '26px', cy: '-38px', cr: '210deg', bg: 'var(--link)' },
    { cx: '-12px', cy: '-44px', cr: '-130deg', bg: 'var(--reward)' },
  ];

  return (
    <div aria-hidden="true" className="pointer-events-none relative inline-block w-0 h-0">
      {pieces.map((p, idx) => (
        <span
          key={idx}
          className="absolute w-2 h-2 rounded-[2px]"
          style={{
            backgroundColor: p.bg,
            animation: 'studyConfettiFall 1200ms var(--ease-out) forwards',
            ['--cx' as string]: p.cx,
            ['--cy' as string]: p.cy,
            ['--cr' as string]: p.cr,
          }}
        />
      ))}
    </div>
  );
}
