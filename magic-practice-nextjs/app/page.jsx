'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Sparkles, Wand2, Crown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell, Tooltip } from 'recharts';

const STORAGE_KEY = 'magic-practice-data';
const PRACTICE_SECONDS = 180; // 3분

// 레벨 시스템: 1 세트 = 10 EXP. 누적 EXP 기준 임계값.
// Lv1→2: 30 EXP (3세트), Lv2→3: 50 EXP (5세트), ...
const LEVEL_THRESHOLDS = [0, 30, 80, 150, 250, 400, 600, 900, 1300, 1800];

const getLevelInfo = (totalSets) => {
  const totalExp = totalSets * 10;
  let level = 1;
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (totalExp >= LEVEL_THRESHOLDS[i]) {
      level = i + 1;
      break;
    }
  }
  // Lv10 이후: 매 레벨당 +500 EXP
  const maxThreshold = LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1];
  if (totalExp >= maxThreshold) {
    level = LEVEL_THRESHOLDS.length + Math.floor((totalExp - maxThreshold) / 500);
  }

  const currentLevelExp = level <= LEVEL_THRESHOLDS.length
    ? LEVEL_THRESHOLDS[level - 1]
    : maxThreshold + (level - LEVEL_THRESHOLDS.length) * 500;
  const nextLevelExp = level + 1 <= LEVEL_THRESHOLDS.length
    ? LEVEL_THRESHOLDS[level]
    : maxThreshold + (level + 1 - LEVEL_THRESHOLDS.length) * 500;

  const expInLevel = totalExp - currentLevelExp;
  const expNeeded = nextLevelExp - currentLevelExp;

  let rank;
  if (level <= 2) rank = '견습 마술사';
  else if (level <= 4) rank = '수련 마술사';
  else if (level <= 6) rank = '숙련 마술사';
  else if (level <= 8) rank = '마스터 마술사';
  else if (level <= 10) rank = '대마술사';
  else rank = '전설의 마술사';

  return {
    level,
    rank,
    totalExp,
    expInLevel,
    expNeeded,
    progress: (expInLevel / expNeeded) * 100,
  };
};

// 날짜 헬퍼
const getDateKey = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getLast10Days = () => {
  const days = [];
  for (let i = 9; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({
      key: getDateKey(d),
      label: `${d.getMonth() + 1}/${d.getDate()}`,
      isToday: i === 0,
    });
  }
  return days;
};

// 픽셀 마술사 캐릭터
const PixelMagician = ({ active }) => {
  const C = {
    H: '#3a1f5e',  // 모자 진보라
    G: '#d4af37',  // 금색 (모자 띠, 별, 마술봉 끝)
    S: '#f0d4a8',  // 살색
    E: '#0a0510',  // 눈동자
    R: '#5a2a8a',  // 망토 보라
    D: '#3a1a5a',  // 망토 그림자
    M: '#2a1530',  // 입/콧수염
    W: '#7a4a20',  // 마술봉 갈색
    B: '#1a0e20',  // 부츠
  };
  // 14 wide x 14 tall, 마술봉이 오른쪽으로 뻗어나감
  const art = [
    '.....HH.......',
    '....HHHH......',
    '...HHHGHH.....',  // 모자에 별(G)
    '..HHHHHHHH....',
    '.HHHHHHHHHH...',
    'GGGGGGGGGGGG..',  // 모자 띠 (금색)
    '...SSSSSS.....',
    '..SEESSEES....',
    '..SSSSSSSS....',
    '...SMMMS......',
    '..RRRRRRR.....',
    '.RRRRRRRRR....',
    '.DRRRRRRRRWWWG',  // 망토 + 팔 + 마술봉
    '..DD..DD......',
  ];
  const P = 7; // 픽셀 크기
  const W = 14;
  const H = 14;
  return (
    <div
      style={{
        display: 'inline-block',
        animation: active ? 'none' : 'idleBob 1.8s ease-in-out infinite',
        transition: 'animation 0.3s',
      }}
    >
      <svg
        width={W * P}
        height={H * P}
        viewBox={`0 0 ${W * P} ${H * P}`}
        style={{ imageRendering: 'pixelated', display: 'block', shapeRendering: 'crispEdges' }}
      >
        {art.map((row, y) =>
          row.split('').map((ch, x) => {
            if (ch === '.') return null;
            return (
              <rect
                key={`${x}-${y}`}
                x={x * P}
                y={y * P}
                width={P}
                height={P}
                fill={C[ch] || '#fff'}
              />
            );
          })
        )}
      </svg>
    </div>
  );
};

export default function MagicPracticeTracker() {
  const [secondsLeft, setSecondsLeft] = useState(PRACTICE_SECONDS);
  const [isRunning, setIsRunning] = useState(false);
  const [practiceData, setPracticeData] = useState({});
  const [loading, setLoading] = useState(true);
  const [justCompleted, setJustCompleted] = useState(false);
  const [levelUpData, setLevelUpData] = useState(null);
  const intervalRef = useRef(null);

  // 데이터 로드 (localStorage)
  useEffect(() => {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      if (value) {
        setPracticeData(JSON.parse(value));
      }
    } catch (e) {
      // 키 없음 — 정상
    }
    setLoading(false);
  }, []);

  // 타이머
  useEffect(() => {
    if (isRunning && secondsLeft > 0) {
      intervalRef.current = setInterval(() => {
        setSecondsLeft((s) => s - 1);
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [isRunning, secondsLeft]);

  // 완료 처리
  useEffect(() => {
    if (secondsLeft === 0 && isRunning) {
      setIsRunning(false);
      handleComplete();
    }
  }, [secondsLeft, isRunning]);

  const handleComplete = () => {
    const today = getDateKey();
    const newData = { ...practiceData, [today]: (practiceData[today] || 0) + 1 };

    // 레벨업 체크
    const prevTotalSets = Object.values(practiceData).reduce((s, n) => s + n, 0);
    const newTotalSets = prevTotalSets + 1;
    const prevLv = getLevelInfo(prevTotalSets).level;
    const newLvInfo = getLevelInfo(newTotalSets);

    setPracticeData(newData);
    setJustCompleted(true);

    // SET+1 애니메이션 후 레벨업 연출
    if (newLvInfo.level > prevLv) {
      setTimeout(() => {
        setLevelUpData(newLvInfo);
        setTimeout(() => setLevelUpData(null), 3000);
      }, 1800);
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newData));
    } catch (e) {
      console.error('저장 실패', e);
    }

    // 보상 애니메이션 후 리셋
    setTimeout(() => {
      setSecondsLeft(PRACTICE_SECONDS);
      setJustCompleted(false);
    }, 2200);
  };

  const handleStartPause = () => {
    if (secondsLeft === 0) {
      setSecondsLeft(PRACTICE_SECONDS);
    }
    setIsRunning(!isRunning);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(PRACTICE_SECONDS);
  };

  const todayKey = getDateKey();
  const todaySets = practiceData[todayKey] || 0;
  const totalSets = Object.values(practiceData).reduce((s, n) => s + n, 0);
  const levelInfo = getLevelInfo(totalSets);
  const progress = ((PRACTICE_SECONDS - secondsLeft) / PRACTICE_SECONDS) * 100;
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const timeDisplay = `${minutes}:${String(seconds).padStart(2, '0')}`;

  const last10Days = getLast10Days();
  const chartData = last10Days.map((d) => ({
    label: d.label,
    sets: practiceData[d.key] || 0,
    isToday: d.isToday,
  }));

  const maxSets = Math.max(...chartData.map((d) => d.sets), 1);

  // SVG 원형 프로그레스
  const radius = 130;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div
      style={{
        fontFamily: "'Manrope', sans-serif",
        background: 'radial-gradient(ellipse at top, #1a1430 0%, #0a0815 50%, #050308 100%)',
        minHeight: '100vh',
        color: '#f4e4c1',
        padding: '32px 20px',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* 배경 별 장식 */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.4 }}>
        {[...Array(40)].map((_, i) => {
          const top = (i * 37) % 100;
          const left = (i * 53) % 100;
          const size = (i % 3) + 1;
          const delay = (i % 7) * 0.3;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                top: `${top}%`,
                left: `${left}%`,
                width: `${size}px`,
                height: `${size}px`,
                background: '#d4af37',
                borderRadius: '50%',
                animation: `twinkle 3s ease-in-out infinite`,
                animationDelay: `${delay}s`,
                opacity: 0.6,
              }}
            />
          );
        })}
      </div>

      {/* 완료 보상 오버레이 */}
      {justCompleted && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              fontFamily: "'Cinzel', serif",
              fontSize: '56px',
              fontWeight: 700,
              color: '#d4af37',
              textShadow: '0 0 40px rgba(212, 175, 55, 0.8), 0 0 80px rgba(212, 175, 55, 0.4)',
              animation: 'rewardPop 2.2s ease-out',
              letterSpacing: '0.05em',
            }}
          >
            +1 SET
          </div>
        </div>
      )}

      {/* 레벨업 오버레이 */}
      {levelUpData && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div
            style={{
              position: 'absolute',
              width: '600px',
              height: '600px',
              maxWidth: '100vw',
              maxHeight: '100vh',
              background: 'radial-gradient(circle, rgba(212, 175, 55, 0.35) 0%, rgba(212, 175, 55, 0.08) 40%, transparent 65%)',
              animation: 'levelUpBurst 3s ease-out',
            }}
          />
          <div
            style={{
              fontFamily: "'Cinzel', serif",
              fontSize: '14px',
              letterSpacing: '0.5em',
              color: '#d4af37',
              animation: 'levelUpFade 3s ease-out',
              zIndex: 1,
              textTransform: 'uppercase',
            }}
          >
            Level Up
          </div>
          <div
            style={{
              fontFamily: "'Cinzel', serif",
              fontSize: '72px',
              fontWeight: 700,
              color: '#f4d97a',
              textShadow: '0 0 40px rgba(212, 175, 55, 1), 0 0 80px rgba(212, 175, 55, 0.6)',
              animation: 'levelUpNumber 3s ease-out',
              zIndex: 1,
              lineHeight: 1,
            }}
          >
            Lv {levelUpData.level}
          </div>
          <div
            style={{
              fontSize: '18px',
              letterSpacing: '0.2em',
              color: '#f4e4c1',
              animation: 'levelUpFade 3s ease-out',
              animationDelay: '0.2s',
              zIndex: 1,
              fontWeight: 500,
            }}
          >
            {levelUpData.rank}
          </div>
        </div>
      )}

      <style>{`
        @keyframes twinkle {
          0%, 100% { opacity: 0.2; transform: scale(1); }
          50% { opacity: 0.9; transform: scale(1.4); }
        }
        @keyframes rewardPop {
          0% { opacity: 0; transform: scale(0.5); }
          20% { opacity: 1; transform: scale(1.2); }
          40% { transform: scale(1); }
          100% { opacity: 0; transform: scale(1.5) translateY(-40px); }
        }
        @keyframes pulse-gold {
          0%, 100% { filter: drop-shadow(0 0 8px rgba(212, 175, 55, 0.4)); }
          50% { filter: drop-shadow(0 0 24px rgba(212, 175, 55, 0.9)); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .timer-ring-active {
          animation: pulse-gold 2s ease-in-out infinite;
        }
        .star-filled {
          animation: fadeUp 0.5s ease-out backwards;
        }
        @keyframes levelUpBurst {
          0% { opacity: 0; transform: scale(0.4); }
          30% { opacity: 1; transform: scale(1); }
          100% { opacity: 0; transform: scale(2); }
        }
        @keyframes levelUpFade {
          0% { opacity: 0; transform: translateY(20px); }
          15% { opacity: 1; transform: translateY(0); }
          85% { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(-20px); }
        }
        @keyframes levelUpNumber {
          0% { opacity: 0; transform: scale(0.3) rotate(-8deg); }
          20% { opacity: 1; transform: scale(1.25) rotate(0deg); }
          35% { transform: scale(1); }
          85% { opacity: 1; transform: scale(1); }
          100% { opacity: 0; transform: scale(1.3); }
        }
        @keyframes idleBob {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        @keyframes magicShootA {
          0% { transform: translate(0, 0) scale(1); opacity: 0; }
          12% { opacity: 1; }
          50% { transform: translate(140px, -12px) scale(0.75); opacity: 1; }
          100% { transform: translate(290px, -3px) scale(0.2); opacity: 0; }
        }
        @keyframes magicShootB {
          0% { transform: translate(0, 0) scale(1); opacity: 0; }
          12% { opacity: 1; }
          50% { transform: translate(140px, 10px) scale(0.75); opacity: 1; }
          100% { transform: translate(290px, 3px) scale(0.2); opacity: 0; }
        }
        @keyframes wandGlow {
          0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.7; }
          50% { transform: translate(-50%, -50%) scale(1.8); opacity: 1; }
        }
      `}</style>

      <div style={{ maxWidth: '520px', margin: '0 auto', position: 'relative', zIndex: 1 }}>
        {/* 헤더 */}
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '8px' }}>
            <Wand2 size={20} style={{ color: '#d4af37' }} />
            <h1
              style={{
                fontFamily: "'Cinzel', serif",
                fontSize: '30px',
                fontWeight: 600,
                letterSpacing: '0.12em',
                margin: 0,
                color: '#f4e4c1',
              }}
            >
              Magic Practice
            </h1>
            <Wand2 size={20} style={{ color: '#d4af37', transform: 'scaleX(-1)' }} />
          </div>
          <p
            style={{
              fontSize: '13px',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: '#8a7a5a',
              margin: 0,
            }}
          >
            마술 연습 기록
          </p>
        </div>

        {/* 레벨/랭크 카드 */}
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(212, 175, 55, 0.18) 0%, rgba(212, 175, 55, 0.04) 100%)',
            border: '1px solid rgba(212, 175, 55, 0.3)',
            borderRadius: '16px',
            padding: '16px 20px',
            marginBottom: '20px',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '12px',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Crown size={16} style={{ color: '#d4af37' }} />
              <span
                style={{
                  fontFamily: "'Cinzel', serif",
                  fontSize: '15px',
                  fontWeight: 600,
                  color: '#d4af37',
                  letterSpacing: '0.08em',
                }}
              >
                Lv {levelInfo.level}
              </span>
              <span
                style={{
                  fontSize: '13px',
                  color: '#f4e4c1',
                  letterSpacing: '0.04em',
                }}
              >
                · {levelInfo.rank}
              </span>
            </div>
            <span style={{ fontSize: '11px', color: '#8a7a5a', letterSpacing: '0.05em' }}>
              {levelInfo.expInLevel} / {levelInfo.expNeeded} EXP
            </span>
          </div>
          {/* EXP 바 */}
          <div
            style={{
              height: '6px',
              background: 'rgba(212, 175, 55, 0.12)',
              borderRadius: '3px',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${Math.min(levelInfo.progress, 100)}%`,
                background: 'linear-gradient(90deg, #9c7c1f 0%, #d4af37 50%, #f4d97a 100%)',
                borderRadius: '3px',
                transition: 'width 0.8s ease-out',
                boxShadow: '0 0 10px rgba(212, 175, 55, 0.6)',
              }}
            />
          </div>
        </div>

        {/* 픽셀 마술사 스테이지 */}
        <div
          style={{
            position: 'relative',
            height: '120px',
            marginBottom: '20px',
            background: 'linear-gradient(180deg, rgba(30, 22, 50, 0.5) 0%, rgba(15, 10, 28, 0.5) 100%)',
            border: '1px solid rgba(212, 175, 55, 0.2)',
            borderRadius: '14px',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            paddingLeft: '20px',
          }}
        >
          {/* 배경 미니 별들 */}
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            {[...Array(14)].map((_, i) => {
              const top = ((i * 17) % 85) + 8;
              const left = ((i * 29) % 92) + 4;
              const size = (i % 2) + 1;
              return (
                <div
                  key={i}
                  style={{
                    position: 'absolute',
                    top: `${top}%`,
                    left: `${left}%`,
                    width: `${size}px`,
                    height: `${size}px`,
                    background: '#d4af37',
                    opacity: 0.5,
                    animation: `twinkle 3s ease-in-out infinite`,
                    animationDelay: `${(i % 6) * 0.35}s`,
                  }}
                />
              );
            })}
          </div>

          {/* 픽셀 캐릭터 */}
          <div style={{ position: 'relative', zIndex: 1 }}>
            <PixelMagician active={isRunning} />
          </div>

          {/* 마술봉 끝 발광 + 파티클 (연습 중일 때만) */}
          {isRunning && (
            <>
              {/* 마술봉 끝 빛 */}
              <div
                style={{
                  position: 'absolute',
                  left: '125px',
                  top: '50%',
                  marginTop: '35px',
                  width: '8px',
                  height: '8px',
                  background: '#f4d97a',
                  borderRadius: '50%',
                  boxShadow: '0 0 18px #d4af37, 0 0 32px rgba(212, 175, 55, 0.6)',
                  animation: 'wandGlow 0.7s ease-in-out infinite',
                  zIndex: 1,
                  pointerEvents: 'none',
                }}
              />
              {/* 마법 파티클들 */}
              <div
                style={{
                  position: 'absolute',
                  left: '125px',
                  top: '50%',
                  marginTop: '35px',
                  zIndex: 2,
                  pointerEvents: 'none',
                }}
              >
                {[...Array(7)].map((_, i) => (
                  <div
                    key={i}
                    style={{
                      position: 'absolute',
                      width: '5px',
                      height: '5px',
                      background: i % 3 === 0 ? '#fff5cc' : '#f4d97a',
                      borderRadius: '50%',
                      boxShadow: '0 0 8px #d4af37, 0 0 14px rgba(212, 175, 55, 0.6)',
                      animation: `magicShoot${i % 2 === 0 ? 'A' : 'B'} 1.4s ease-out infinite`,
                      animationDelay: `${i * 0.2}s`,
                    }}
                  />
                ))}
              </div>
            </>
          )}

          {/* 우측 상태 라벨 */}
          <div
            style={{
              position: 'absolute',
              right: '16px',
              bottom: '10px',
              fontSize: '10px',
              letterSpacing: '0.25em',
              textTransform: 'uppercase',
              color: isRunning ? '#d4af37' : '#5a4a3a',
              transition: 'color 0.3s',
            }}
          >
            {isRunning ? '✦ 시전 중' : '대기'}
          </div>
        </div>

        {/* 타이머 카드 */}
        <div
          style={{
            background: 'linear-gradient(180deg, rgba(40, 30, 60, 0.7) 0%, rgba(25, 20, 40, 0.7) 100%)',
            border: '1px solid rgba(212, 175, 55, 0.25)',
            borderRadius: '24px',
            padding: '40px 24px 32px',
            backdropFilter: 'blur(8px)',
            marginBottom: '24px',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)',
          }}
        >
          {/* 원형 타이머 */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '28px' }}>
            <div style={{ position: 'relative', width: '300px', height: '300px' }} className={isRunning ? 'timer-ring-active' : ''}>
              <svg width="300" height="300" style={{ transform: 'rotate(-90deg)' }}>
                {/* 배경 원 */}
                <circle
                  cx="150"
                  cy="150"
                  r={radius}
                  fill="none"
                  stroke="rgba(212, 175, 55, 0.12)"
                  strokeWidth="6"
                />
                {/* 프로그레스 원 */}
                <circle
                  cx="150"
                  cy="150"
                  r={radius}
                  fill="none"
                  stroke="url(#goldGradient)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  style={{ transition: 'stroke-dashoffset 1s linear' }}
                />
                <defs>
                  <linearGradient id="goldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#f4d97a" />
                    <stop offset="50%" stopColor="#d4af37" />
                    <stop offset="100%" stopColor="#9c7c1f" />
                  </linearGradient>
                </defs>
              </svg>
              {/* 가운데 시간 표시 */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    fontFamily: "'Cinzel', serif",
                    fontSize: '64px',
                    fontWeight: 500,
                    color: '#f4e4c1',
                    letterSpacing: '0.02em',
                    lineHeight: 1,
                  }}
                >
                  {timeDisplay}
                </div>
                <div
                  style={{
                    fontSize: '11px',
                    letterSpacing: '0.3em',
                    textTransform: 'uppercase',
                    color: '#8a7a5a',
                    marginTop: '12px',
                  }}
                >
                  {isRunning ? '연습 중' : secondsLeft === PRACTICE_SECONDS ? '준비' : '일시정지'}
                </div>
              </div>
            </div>
          </div>

          {/* 컨트롤 */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginBottom: '32px' }}>
            <button
              onClick={handleStartPause}
              style={{
                background: isRunning
                  ? 'linear-gradient(135deg, #2a2040 0%, #1a1530 100%)'
                  : 'linear-gradient(135deg, #d4af37 0%, #9c7c1f 100%)',
                color: isRunning ? '#f4e4c1' : '#1a1430',
                border: isRunning ? '1px solid rgba(212, 175, 55, 0.3)' : 'none',
                borderRadius: '999px',
                padding: '14px 36px',
                fontSize: '14px',
                fontWeight: 600,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'transform 0.2s, box-shadow 0.2s',
                boxShadow: isRunning ? 'none' : '0 8px 24px rgba(212, 175, 55, 0.3)',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'translateY(0)')}
            >
              {isRunning ? <Pause size={16} /> : <Play size={16} />}
              {isRunning ? '일시정지' : secondsLeft === PRACTICE_SECONDS ? '시작' : '계속'}
            </button>
            <button
              onClick={handleReset}
              style={{
                background: 'transparent',
                color: '#8a7a5a',
                border: '1px solid rgba(138, 122, 90, 0.4)',
                borderRadius: '999px',
                padding: '14px 20px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#f4e4c1';
                e.currentTarget.style.borderColor = 'rgba(212, 175, 55, 0.6)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#8a7a5a';
                e.currentTarget.style.borderColor = 'rgba(138, 122, 90, 0.4)';
              }}
            >
              <RotateCcw size={16} />
            </button>
          </div>

          {/* 오늘 세트 카운트 — 별 채우기 */}
          <div
            style={{
              borderTop: '1px solid rgba(212, 175, 55, 0.15)',
              paddingTop: '24px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '14px' }}>
              <span
                style={{
                  fontSize: '11px',
                  letterSpacing: '0.25em',
                  textTransform: 'uppercase',
                  color: '#8a7a5a',
                }}
              >
                오늘의 세트
              </span>
              <span
                style={{
                  fontFamily: "'Cinzel', serif",
                  fontSize: '28px',
                  fontWeight: 600,
                  color: '#d4af37',
                }}
              >
                {todaySets}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
              {[...Array(Math.max(todaySets, 5))].map((_, i) => {
                const filled = i < todaySets;
                return (
                  <Sparkles
                    key={i}
                    size={24}
                    className={filled ? 'star-filled' : ''}
                    style={{
                      color: filled ? '#d4af37' : 'rgba(138, 122, 90, 0.25)',
                      fill: filled ? '#d4af37' : 'none',
                      filter: filled ? 'drop-shadow(0 0 6px rgba(212, 175, 55, 0.6))' : 'none',
                      animationDelay: `${i * 0.08}s`,
                      transition: 'all 0.3s',
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* 10일 차트 */}
        <div
          style={{
            background: 'linear-gradient(180deg, rgba(40, 30, 60, 0.7) 0%, rgba(25, 20, 40, 0.7) 100%)',
            border: '1px solid rgba(212, 175, 55, 0.25)',
            borderRadius: '24px',
            padding: '28px 20px 20px',
            backdropFilter: 'blur(8px)',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '20px', padding: '0 8px' }}>
            <span
              style={{
                fontSize: '11px',
                letterSpacing: '0.25em',
                textTransform: 'uppercase',
                color: '#8a7a5a',
              }}
            >
              최근 10일
            </span>
            <span style={{ fontSize: '12px', color: '#8a7a5a' }}>
              총 {chartData.reduce((sum, d) => sum + d.sets, 0)} sets
            </span>
          </div>
          <div style={{ width: '100%', height: 180 }}>
            <ResponsiveContainer>
              <BarChart data={chartData} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#8a7a5a', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  hide
                  domain={[0, Math.max(maxSets + 1, 5)]}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(212, 175, 55, 0.08)' }}
                  contentStyle={{
                    background: '#1a1430',
                    border: '1px solid rgba(212, 175, 55, 0.4)',
                    borderRadius: '8px',
                    color: '#f4e4c1',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`${value} sets`, '']}
                  labelStyle={{ color: '#d4af37' }}
                />
                <Bar dataKey="sets" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell
                      key={index}
                      fill={entry.isToday ? '#d4af37' : 'rgba(212, 175, 55, 0.35)'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 푸터 */}
        <div style={{ textAlign: 'center', marginTop: '24px', fontSize: '11px', color: '#5a4a3a', letterSpacing: '0.2em' }}>
          3 MIN · 1 SET = 10 EXP · LEVEL UP
        </div>
      </div>
    </div>
  );
}
