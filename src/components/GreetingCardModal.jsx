import React, { useState, useEffect, useCallback, useRef } from 'react';
import confetti from 'canvas-confetti';
import { X, ArrowLeft, Coffee, RotateCcw } from 'lucide-react';
import { soundManager } from '../utils/audioSynth.js';

const NO_MESSAGES = [
  '',
  'mali klng ng pindot',
  'bawal yan',
  'engkk',
  'nooo',
  'tumangi amp',
  'MAG ACEEPT KA KASI!!!',
  'ACCEPTTT NGANIII!'
];

export default function GreetingCardModal({
  isOpen,
  onClose,
  settings
}) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const [windowHeight, setWindowHeight] = useState(window.innerHeight);

  // Interactive Coffee Invite Accept / Decline State
  const [hasAccepted, setHasAccepted] = useState(false);
  const [noAttempts, setNoAttempts] = useState(0);
  const [noPos, setNoPos] = useState(null); // null = initial side-by-side position
  const lastDodgeRef = useRef(0);

  const recipient =
    !settings?.recipient || settings.recipient.toLowerCase() === 'chuchu'
      ? 'Bella'
      : settings.recipient;
  const sender = settings?.sender || 'Eljohn';

  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
      setWindowHeight(window.innerHeight);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Single flip card dimensions
  const pageWidth = 340;
  const pageHeight = 500;

  // Growth factor for Accept button each time Decline is triggered
  const acceptScale = Math.min(1.56, 1 + noAttempts * 0.1);

  const dodgeNoButton = useCallback(
    (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (hasAccepted) return;

      // Prevent double-triggering on touch + click
      const now = performance.now();
      if (now - lastDodgeRef.current < 160) return;
      lastDodgeRef.current = now;

      const btnW = 86;
      const btnH = 38;
      const minX = 28;
      const maxX = pageWidth - btnW - 28;
      const minY = 26;
      const maxY = pageHeight - btnH - 44;

      // Keep-out box around the growing Accept button (centered around y = 342)
      const acceptHalfW = Math.min(120, 48 * acceptScale + 14);
      const acceptHalfH = Math.min(44, 21 * acceptScale + 10);
      const acceptCenterX = pageWidth / 2;
      const acceptCenterY = 342;

      // Safe zone candidates to avoid overlapping message & details box (y ~ 68..288)
      const isValid = (cx, cy) => {
        const midX = cx + btnW / 2;
        const midY = cy + btnH / 2;

        // Avoid Accept button
        const hitsAccept =
          Math.abs(midX - acceptCenterX) < acceptHalfW + btnW * 0.45 &&
          Math.abs(midY - acceptCenterY) < acceptHalfH + btnH * 0.48;
        if (hitsAccept) return false;

        // Avoid message + details block (y ~ 66..292)
        if (cy + btnH > 66 && cy < 292) return false;

        // Avoid "Hi Bella," on top-left (x < 140, y < 66)
        if (cx < 140 && cy < 66) return false;

        // Avoid status message line right below buttons (y ~ 382..414)
        if (cy + btnH > 380 && cy < 414 && Math.abs(midX - acceptCenterX) < 120) return false;

        // Jump visibly away from previous position
        if (noPos && Math.hypot(cx - noPos.x, cy - noPos.y) < 70) return false;

        return true;
      };

      let best = null;
      for (let attempt = 0; attempt < 50; attempt++) {
        const cx = minX + Math.random() * (maxX - minX);
        const cy = minY + Math.random() * (maxY - minY);
        if (isValid(cx, cy)) {
          best = { x: Math.round(cx), y: Math.round(cy) };
          break;
        }
      }

      // Guaranteed clear fallback spots inside the card
      if (!best) {
        const spots = [
          { x: pageWidth - btnW - 28, y: 26 },
          { x: 28, y: pageHeight - btnH - 46 },
          { x: pageWidth - btnW - 28, y: pageHeight - btnH - 46 },
          { x: Math.round((pageWidth - btnW) / 2), y: pageHeight - btnH - 46 }
        ];
        const sorted = spots
          .map((s) => ({
            ...s,
            d: noPos ? Math.hypot(s.x - noPos.x, s.y - noPos.y) : 999
          }))
          .sort((a, b) => b.d - a.d);
        best = { x: sorted[0].x, y: sorted[0].y };
      }

      setNoPos(best);
      setNoAttempts((prev) => prev + 1);
      soundManager.playChime(460 + Math.random() * 140);
    },
    [hasAccepted, noPos, acceptScale]
  );

  const handleAccept = (e) => {
    e.stopPropagation();
    soundManager.playChime(784);
    setTimeout(() => soundManager.playChime(988), 110);
    setTimeout(() => soundManager.playChime(1175), 220);

    confetti({
      particleCount: 110,
      spread: 85,
      origin: { y: 0.55 },
      colors: ['#d4af5f', '#f4c430', '#fbf8f1', '#b8926a', '#f7b2a3', '#6f3e27']
    });
    setHasAccepted(true);
  };

  const handleReplay = (e) => {
    e.stopPropagation();
    setHasAccepted(false);
    setNoAttempts(0);
    setNoPos(null);
  };

  if (!isOpen) return null;

  const handleToggleFlip = () => {
    if (!isFlipped) {
      soundManager.playChime(784);
      setIsFlipped(true);
    } else {
      soundManager.playChime(587);
      setIsFlipped(false);
    }
  };

  const handleCloseModal = () => {
    setIsFlipped(false);
    setHasAccepted(false);
    setNoAttempts(0);
    setNoPos(null);
    onClose();
  };

  // Responsive scaling for single card
  const totalModalHeight = pageHeight + 115;
  const availableWidth = Math.max(260, windowWidth - 28);
  const availableHeight = Math.max(260, windowHeight - 36);
  const scaleRatio = Math.min(1, availableWidth / pageWidth, availableHeight / totalModalHeight);

  // Elegant high-contrast serif font stack (Orchid / Bodoni / Cormorant Garamond)
  const elegantFont =
    "'Orchid', 'Joules et Jacques', 'Bodoni Moda', 'Italiana', 'Cormorant Garamond', Georgia, serif";
  const coverFont = elegantFont;

  // Sequential messages — stops permanently at the last message ("ACCEPTTT NGANIII!")
  const statusText = NO_MESSAGES[Math.min(noAttempts, NO_MESSAGES.length - 1)];

  // Smooth, clean ivory stationery with zero wrinkles
  const smoothPaperStyle = {
    backgroundColor: '#fdfbf7',
    backgroundImage: 'linear-gradient(160deg, #ffffff 0%, #fcf9f3 58%, #f6f0e4 100%)'
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) handleCloseModal();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding:
          'max(12px, env(safe-area-inset-top, 12px)) max(12px, env(safe-area-inset-right, 12px)) max(12px, env(safe-area-inset-bottom, 12px)) max(12px, env(safe-area-inset-left, 12px))',
        backgroundColor: 'rgba(10, 12, 16, 0.84)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch',
        touchAction: 'manipulation',
        animation: 'fadeIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards'
      }}
    >
      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          transform: `scale(${scaleRatio}) translateZ(0)`,
          transformOrigin: 'center center',
          transition: 'transform 0.35s ease'
        }}
      >
        {/* Close Modal Button (X) */}
        <button
          onClick={handleCloseModal}
          title="Close"
          style={{
            position: 'absolute',
            top: '-50px',
            right: 0,
            width: '38px',
            height: '38px',
            borderRadius: '8px',
            backgroundColor: 'rgba(255, 255, 255, 0.22)',
            border: '1px solid rgba(255, 255, 255, 0.35)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            zIndex: 40,
            transition: 'background-color 0.2s ease'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.38)')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.22)')}
        >
          <X size={19} />
        </button>

        {/* SINGLE-PAGE 3D FLIP CARD STAGE */}
        <div
          style={{
            position: 'relative',
            width: `${pageWidth}px`,
            height: `${pageHeight}px`,
            perspective: '2200px',
            WebkitPerspective: '2200px',
            userSelect: 'none'
          }}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <div
            onClick={handleToggleFlip}
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              transformOrigin: 'center center',
              transformStyle: 'preserve-3d',
              WebkitTransformStyle: 'preserve-3d',
              transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
              transition: 'transform 0.78s cubic-bezier(0.25, 1, 0.35, 1)',
              cursor: 'pointer'
            }}
          >
            {/* ========================================================
                FRONT FACE: COVER
                ======================================================== */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                ...smoothPaperStyle,
                transform: 'translateZ(1px)',
                WebkitTransform: 'translateZ(1px)',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                opacity: isFlipped ? 0 : 1,
                visibility: isFlipped ? 'hidden' : 'visible',
                pointerEvents: isFlipped ? 'none' : 'auto',
                transition: isFlipped
                  ? 'opacity 0.15s ease 0.28s, visibility 0.15s ease 0.28s'
                  : 'opacity 0.2s ease 0.3s, visibility 0.2s ease 0.3s',
                border: '1px solid rgba(205, 190, 168, 0.85)',
                boxShadow: isHovered
                  ? '0 26px 58px rgba(0, 0, 0, 0.52)'
                  : '0 20px 46px rgba(0, 0, 0, 0.44)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '24px',
                boxSizing: 'border-box'
              }}
            >
              {/* Clean Border & Corner Accents SVG */}
              <svg
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
                viewBox={`0 0 ${pageWidth} ${pageHeight}`}
              >
                <rect
                  x="16"
                  y="16"
                  width={pageWidth - 32}
                  height={pageHeight - 32}
                  fill="none"
                  stroke="rgba(145, 120, 90, 0.62)"
                  strokeWidth="1.4"
                />
                <rect
                  x="22"
                  y="22"
                  width={pageWidth - 44}
                  height={pageHeight - 44}
                  fill="none"
                  stroke="rgba(145, 120, 90, 0.32)"
                  strokeWidth="0.8"
                />
                <path d="M 22,34 L 34,34 L 34,22" fill="none" stroke="rgba(145, 120, 90, 0.68)" strokeWidth="1.1" />
                <circle cx="28" cy="28" r="1.5" fill="rgba(145, 120, 90, 0.72)" />
                <path
                  d={`M ${pageWidth - 22},34 L ${pageWidth - 34},34 L ${pageWidth - 34},22`}
                  fill="none"
                  stroke="rgba(145, 120, 90, 0.68)"
                  strokeWidth="1.1"
                />
                <circle cx={pageWidth - 28} cy="28" r="1.5" fill="rgba(145, 120, 90, 0.72)" />
                <path
                  d={`M 22,${pageHeight - 34} L 34,${pageHeight - 34} L 34,${pageHeight - 22}`}
                  fill="none"
                  stroke="rgba(145, 120, 90, 0.68)"
                  strokeWidth="1.1"
                />
                <circle cx="28" cy={pageHeight - 28} r="1.5" fill="rgba(145, 120, 90, 0.72)" />
                <path
                  d={`M ${pageWidth - 22},${pageHeight - 34} L ${pageWidth - 34},${pageHeight - 34} L ${pageWidth - 34},${pageHeight - 22}`}
                  fill="none"
                  stroke="rgba(145, 120, 90, 0.68)"
                  strokeWidth="1.1"
                />
                <circle cx={pageWidth - 28} cy={pageHeight - 28} r="1.5" fill="rgba(145, 120, 90, 0.72)" />
              </svg>

              {/* Stacked Cover Typography */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 2,
                  marginTop: '-6px'
                }}
              >
                <div style={{ color: '#7a5234', marginBottom: '18px', opacity: 0.85 }}>
                  <Coffee size={24} strokeWidth={1.5} />
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                    gap: '8px',
                    lineHeight: 0.95
                  }}
                >
                  <span
                    style={{
                      fontFamily: coverFont,
                      fontSize: '25px',
                      fontWeight: '400',
                      letterSpacing: '2.5px',
                      textTransform: 'uppercase',
                      color: '#3b2b20',
                      lineHeight: 0.95,
                      transform: 'translateY(-2px)'
                    }}
                  >
                    A
                  </span>
                  <span
                    style={{
                      fontFamily: coverFont,
                      fontSize: '48px',
                      fontWeight: '400',
                      letterSpacing: '3.5px',
                      textTransform: 'uppercase',
                      color: '#21160f',
                      lineHeight: 0.95
                    }}
                  >
                    COFFEE
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'center',
                    gap: '8px',
                    lineHeight: 0.95,
                    marginTop: '3px'
                  }}
                >
                  <span
                    style={{
                      fontFamily: coverFont,
                      fontSize: '48px',
                      fontWeight: '400',
                      letterSpacing: '3.5px',
                      textTransform: 'uppercase',
                      color: '#21160f',
                      lineHeight: 0.95
                    }}
                  >
                    INVITE
                  </span>
                  <span
                    style={{
                      fontFamily: coverFont,
                      fontSize: '20px',
                      fontWeight: '400',
                      letterSpacing: '2px',
                      textTransform: 'uppercase',
                      color: '#3b2b20',
                      lineHeight: 1.0,
                      transform: 'translateY(3px)',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    FOR U
                  </span>
                </div>
              </div>

              <div
                style={{
                  position: 'absolute',
                  bottom: '34px',
                  left: 0,
                  right: 0,
                  textAlign: 'center',
                  pointerEvents: 'none'
                }}
              >
                <span
                  style={{
                    fontFamily: elegantFont,
                    fontSize: '11px',
                    letterSpacing: '2.5px',
                    textTransform: 'uppercase',
                    color: 'rgba(120, 95, 70, 0.78)'
                  }}
                >
                  tap card to open ↻
                </span>
              </div>
            </div>

            {/* ========================================================
                BACK FACE: HI BELLA + MESSAGE + DETAILS + ACCEPT / DECLINE
                ======================================================== */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                ...smoothPaperStyle,
                transform: 'rotateY(180deg) translateZ(1px)',
                WebkitTransform: 'rotateY(180deg) translateZ(1px)',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                opacity: isFlipped ? 1 : 0,
                visibility: isFlipped ? 'visible' : 'hidden',
                pointerEvents: isFlipped ? 'auto' : 'none',
                transition: isFlipped
                  ? 'opacity 0.2s ease 0.3s, visibility 0.2s ease 0.3s'
                  : 'opacity 0.15s ease 0.28s, visibility 0.15s ease 0.28s',
                border: '1px solid rgba(205, 190, 168, 0.85)',
                boxShadow: isHovered
                  ? '0 26px 58px rgba(0, 0, 0, 0.52)'
                  : '0 20px 46px rgba(0, 0, 0, 0.44)',
                padding: '38px 30px 26px 30px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'stretch',
                justifyContent: 'space-between',
                overflow: 'hidden',
                fontFamily: elegantFont
              }}
            >
              {/* Clean Border & Corner Accents SVG */}
              <svg
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
                viewBox={`0 0 ${pageWidth} ${pageHeight}`}
              >
                <rect
                  x="14"
                  y="14"
                  width={pageWidth - 28}
                  height={pageHeight - 28}
                  fill="none"
                  stroke="rgba(145, 120, 90, 0.55)"
                  strokeWidth="1.2"
                />
                <rect
                  x="19"
                  y="19"
                  width={pageWidth - 38}
                  height={pageHeight - 38}
                  fill="none"
                  stroke="rgba(145, 120, 90, 0.25)"
                  strokeWidth="0.8"
                />
                <path d="M 19,29 L 29,29 L 29,19" fill="none" stroke="rgba(145, 120, 90, 0.6)" strokeWidth="1" />
                <path
                  d={`M ${pageWidth - 19},29 L ${pageWidth - 29},29 L ${pageWidth - 29},19`}
                  fill="none"
                  stroke="rgba(145, 120, 90, 0.6)"
                  strokeWidth="1"
                />
                <path
                  d={`M 19,${pageHeight - 29} L 29,${pageHeight - 29} L 29,${pageHeight - 19}`}
                  fill="none"
                  stroke="rgba(145, 120, 90, 0.6)"
                  strokeWidth="1"
                />
                <path
                  d={`M ${pageWidth - 19},${pageHeight - 29} L ${pageWidth - 29},${pageHeight - 29} L ${pageWidth - 29},${pageHeight - 19}`}
                  fill="none"
                  stroke="rgba(145, 120, 90, 0.6)"
                  strokeWidth="1"
                />
              </svg>

              {!hasAccepted ? (
                <>
                  {/* Main Content Block (Left-aligned greeting + message + details) */}
                  <div style={{ zIndex: 2, marginTop: '12px' }}>
                    <p
                      style={{
                        fontFamily: elegantFont,
                        fontSize: '25px',
                        fontWeight: '600',
                        fontStyle: 'italic',
                        color: '#3b2416',
                        textAlign: 'left',
                        margin: '0 0 12px 0'
                      }}
                    >
                      Hi {recipient},
                    </p>

                    <p
                      style={{
                        fontFamily: elegantFont,
                        fontSize: '15.5px',
                        fontWeight: '400',
                        fontStyle: 'italic',
                        lineHeight: '1.58',
                        color: '#34271e',
                        textAlign: 'left',
                        margin: '0 0 18px 0'
                      }}
                    >
                      Legitly I want to invite you out for coffee or just hang out to places as part of wanting to get to know you more and having to hang out too, kasi  wala lng gusto ko bakit ba. So can I ask you out?
                    </p>

                    {/* Clean Details Box */}
                    <div
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        border: '1px dashed rgba(155, 125, 92, 0.52)',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(248, 244, 236, 0.72)',
                        textAlign: 'left',
                        fontFamily: elegantFont,
                        fontSize: '13.5px',
                        lineHeight: '1.75',
                        color: '#4c3828',
                        boxSizing: 'border-box'
                      }}
                    >
                      <div>
                        <strong
                          style={{
                            letterSpacing: '1.2px',
                            textTransform: 'uppercase',
                            fontSize: '10px',
                            color: '#8c6d4e',
                            display: 'inline-block',
                            width: '54px'
                          }}
                        >
                          When:
                        </strong>
                        <span style={{ fontStyle: 'italic', fontWeight: '500' }}>Dec 28, 2027 | Monday</span>
                      </div>
                      <div>
                        <strong
                          style={{
                            letterSpacing: '1.2px',
                            textTransform: 'uppercase',
                            fontSize: '10px',
                            color: '#8c6d4e',
                            display: 'inline-block',
                            width: '54px'
                          }}
                        >
                          Where:
                        </strong>
                        <span style={{ fontStyle: 'italic', fontWeight: '500' }}>Coffee Capsule and others</span>
                      </div>
                    </div>
                  </div>

                  {/* Side-by-side Accept & Decline buttons (rounded edges, not pills) */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      zIndex: 6,
                      marginTop: '14px'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '12px',
                        width: '100%'
                      }}
                    >
                      <button
                        onClick={handleAccept}
                        style={{
                          padding: '10px 24px',
                          borderRadius: '8px',
                          background: 'linear-gradient(135deg, #5c3222 0%, #7d482f 100%)',
                          border: '1px solid #d4af5f',
                          boxShadow: '0 6px 16px rgba(92, 50, 34, 0.25)',
                          color: '#fcfaf5',
                          fontFamily: elegantFont,
                          fontSize: '15px',
                          fontWeight: '600',
                          letterSpacing: '0.6px',
                          cursor: 'pointer',
                          transform: `scale(${acceptScale})`,
                          transformOrigin: 'center center',
                          transition:
                            'transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease',
                          zIndex: 6,
                          whiteSpace: 'nowrap'
                        }}
                      >
                        Accept
                      </button>

                      {/* Decline stays beside Accept until first click/hover, then runs away */}
                      {noPos === null && (
                        <button
                          onMouseEnter={dodgeNoButton}
                          onPointerDown={(e) => {
                            if (e.pointerType === 'touch') dodgeNoButton(e);
                          }}
                          onClick={dodgeNoButton}
                          onFocus={dodgeNoButton}
                          style={{
                            padding: '10px 22px',
                            borderRadius: '8px',
                            backgroundColor: '#f4eee2',
                            border: '1px solid rgba(155, 130, 102, 0.55)',
                            color: '#5a4a3c',
                            fontFamily: elegantFont,
                            fontSize: '15px',
                            fontWeight: '500',
                            letterSpacing: '0.5px',
                            cursor: 'pointer',
                            userSelect: 'none',
                            touchAction: 'manipulation',
                            zIndex: 15,
                            whiteSpace: 'nowrap'
                          }}
                        >
                          Decline
                        </button>
                      )}
                    </div>

                    {/* Playful Tagalog message after trying Decline */}
                    <div style={{ minHeight: '22px', marginTop: '14px', textAlign: 'center' }}>
                      {statusText && (
                        <p
                          style={{
                            fontFamily: elegantFont,
                            fontSize: '14px',
                            fontWeight: '600',
                            fontStyle: 'italic',
                            color: '#8b261e',
                            margin: 0
                          }}
                        >
                          {statusText}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Runaway Decline Button once triggered */}
                  {noPos !== null && (
                    <button
                      onMouseEnter={dodgeNoButton}
                      onPointerDown={(e) => {
                        if (e.pointerType === 'touch') dodgeNoButton(e);
                      }}
                      onClick={dodgeNoButton}
                      onFocus={dodgeNoButton}
                      style={{
                        position: 'absolute',
                        left: `${noPos.x}px`,
                        top: `${noPos.y}px`,
                        padding: '9px 20px',
                        borderRadius: '8px',
                        backgroundColor: '#faf6ee',
                        border: '1px solid rgba(155, 130, 102, 0.65)',
                        boxShadow: '0 6px 14px rgba(60, 42, 26, 0.16)',
                        color: '#5a4a3c',
                        fontFamily: elegantFont,
                        fontSize: '14.5px',
                        fontWeight: '500',
                        cursor: 'pointer',
                        userSelect: 'none',
                        touchAction: 'manipulation',
                        zIndex: 25,
                        whiteSpace: 'nowrap',
                        transition:
                          'left 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), top 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)'
                      }}
                    >
                      Decline
                    </button>
                  )}
                </>
              ) : (
                /* ACCEPTED CELEBRATION VIEW */
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    flex: 1,
                    zIndex: 2,
                    padding: '0 6px'
                  }}
                >
                  <div
                    style={{
                      width: '50px',
                      height: '50px',
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, #5c3222 0%, #7d482f 100%)',
                      border: '1.5px solid #d4af5f',
                      color: '#fcfaf5',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '16px',
                      boxShadow: '0 10px 22px rgba(92, 50, 34, 0.24)'
                    }}
                  >
                    <Coffee size={24} />
                  </div>

                  <p
                    style={{
                      fontFamily: elegantFont,
                      fontSize: '11px',
                      fontWeight: '600',
                      textTransform: 'uppercase',
                      letterSpacing: '4px',
                      color: '#8c6d4e',
                      margin: '0 0 8px 0'
                    }}
                  >
                    It&apos;s a date
                  </p>

                  <h2
                    style={{
                      fontFamily: elegantFont,
                      fontSize: '30px',
                      fontWeight: '600',
                      fontStyle: 'italic',
                      color: '#4b2819',
                      lineHeight: '1.18',
                      margin: '0 0 12px 0'
                    }}
                  >
                    Yay, you accepted!
                  </h2>

                  <p
                    style={{
                      fontFamily: elegantFont,
                      fontSize: '15.5px',
                      fontStyle: 'italic',
                      lineHeight: '1.58',
                      color: '#3a2f27',
                      margin: '0 0 20px 0',
                      maxWidth: '240px'
                    }}
                  >
                    See you on Dec 28, 2027 (Monday) at Coffee Capsule and others, {recipient}!
                  </p>

                  <div>
                    <p
                      style={{
                        fontFamily: elegantFont,
                        fontSize: '13px',
                        fontStyle: 'italic',
                        color: '#6e6052',
                        margin: '0 0 2px 0'
                      }}
                    >
                      From,
                    </p>
                    <h3
                      style={{
                        fontFamily: elegantFont,
                        fontSize: '28px',
                        fontWeight: 'bold',
                        fontStyle: 'italic',
                        color: '#8b261e',
                        margin: 0
                      }}
                    >
                      {sender}
                    </h3>
                  </div>

                  <button
                    onClick={handleReplay}
                    style={{
                      marginTop: '18px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontFamily: elegantFont,
                      fontSize: '11.5px',
                      fontWeight: '500',
                      letterSpacing: '1px',
                      textTransform: 'uppercase',
                      color: '#8c765e',
                      cursor: 'pointer',
                      padding: '5px 10px',
                      borderRadius: '6px'
                    }}
                  >
                    <RotateCcw size={11} />
                    <span>Replay</span>
                  </button>
                </div>
              )}

              {/* Subtle flip-back prompt */}
              <div style={{ textAlign: 'center', zIndex: 2, marginTop: '4px', pointerEvents: 'none' }}>
                <span
                  style={{
                    fontFamily: elegantFont,
                    fontSize: '10.5px',
                    letterSpacing: '2px',
                    textTransform: 'uppercase',
                    color: 'rgba(120, 95, 70, 0.7)'
                  }}
                >
                  tap card to flip back ↺
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Clean Close Button below (rounded edges, not round) */}
        <div
          style={{
            marginTop: '18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <button
            onClick={handleCloseModal}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              backgroundColor: '#fdfbf7',
              border: '1px solid rgba(160, 138, 110, 0.7)',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.32)',
              color: '#4a3d31',
              fontFamily: elegantFont,
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              minHeight: '40px',
              transition: 'background-color 0.15s ease, transform 0.1s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#f1e8d9';
              e.currentTarget.style.transform = 'scale(1.02)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#fdfbf7';
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            <ArrowLeft size={14} />
            <span>Close</span>
          </button>
        </div>
      </div>
    </div>
  );
}
