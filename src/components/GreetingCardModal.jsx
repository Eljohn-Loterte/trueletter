import React, { useState, useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { X, ArrowLeft, Coffee, RotateCcw } from 'lucide-react';
import { soundManager } from '../utils/audioSynth.js';

const NO_MESSAGES = [
  '',
  'Oops, that button slipped!',
  'Nice try—it is a little shy.',
  'That button does not even work.',
  'I think Yes looks way better.',
  'Dec 28 is waiting for you!',
  'Just tap Yes already!'
];

const NO_BUTTON_LABELS = [
  'No',
  'No?',
  'Nope!',
  'Catch me!',
  'Still no?',
  'Too slow!',
  'Nah...'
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

  // Interactive Coffee Invite Yes/No State
  const [hasAccepted, setHasAccepted] = useState(false);
  const [noAttempts, setNoAttempts] = useState(0);
  const [noPos, setNoPos] = useState(null); // null = resting below Yes button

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

  // Dimensions of the single flip card
  const pageWidth = 340;
  const pageHeight = 500;

  // Growth factor for Yes button as user tries to click No (stays inside card)
  const yesScale = Math.min(1.68, 1 + noAttempts * 0.13);

  const dodgeNoButton = useCallback(
    (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (hasAccepted) return;

      const btnW = 76;
      const btnH = 34;
      const minX = 28;
      const maxX = pageWidth - btnW - 28;
      const minY = 26;
      const maxY = pageHeight - btnH - 46;

      // Keep-out zone around the growing Yes button (centered around y = 358)
      const yesHalfW = Math.min(130, 62 * yesScale + 14);
      const yesHalfH = Math.min(48, 22 * yesScale + 12);
      const yesCenterX = pageWidth / 2;
      const yesCenterY = 358;

      let best = null;
      for (let attempt = 0; attempt < 40; attempt++) {
        const cx = minX + Math.random() * (maxX - minX);
        const cy = minY + Math.random() * (maxY - minY);
        const btnMidX = cx + btnW / 2;
        const btnMidY = cy + btnH / 2;

        // Avoid overlapping the Yes button
        const hitsYes =
          Math.abs(btnMidX - yesCenterX) < yesHalfW + btnW * 0.42 &&
          Math.abs(btnMidY - yesCenterY) < yesHalfH + btnH * 0.48;
        if (hitsYes) continue;

        // Avoid overlapping the greeting, short message, details box, and question
        const hitsContent = cy > 68 && cy < 322;
        if (hitsContent) continue;

        // Make sure it visibly jumps away from its previous position
        if (noPos) {
          const dist = Math.hypot(cx - noPos.x, cy - noPos.y);
          if (dist < 76) continue;
        }

        best = { x: Math.round(cx), y: Math.round(cy) };
        break;
      }

      // Safe fallback corners if Yes button grows wide
      if (!best) {
        const corners = [
          { x: 28, y: 26 },
          { x: pageWidth - btnW - 28, y: 26 },
          { x: 28, y: pageHeight - btnH - 46 },
          { x: pageWidth - btnW - 28, y: pageHeight - btnH - 46 }
        ];
        const far = corners
          .map((c) => ({
            ...c,
            d: noPos ? Math.hypot(c.x - noPos.x, c.y - noPos.y) : 999
          }))
          .sort((a, b) => b.d - a.d);
        best = { x: far[0].x, y: far[0].y };
      }

      setNoPos(best);
      setNoAttempts((prev) => prev + 1);
      soundManager.playChime(460 + Math.random() * 140);
    },
    [hasAccepted, noPos, yesScale]
  );

  const handleAcceptYes = (e) => {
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

  const fontStack =
    "'Orchid', 'Joules et Jacques', 'Bodoni Moda', 'Italiana', 'Cormorant Garamond', Georgia, serif";

  const statusText = NO_MESSAGES[Math.min(noAttempts, NO_MESSAGES.length - 1)];
  const noButtonText = NO_BUTTON_LABELS[Math.min(noAttempts, NO_BUTTON_LABELS.length - 1)];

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
            width: '40px',
            height: '40px',
            borderRadius: '50%',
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
                FRONT FACE: CLEAN COVER ("A COFFEE / INVITE FOR U")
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

                <path
                  d={`M ${pageWidth / 2 - 20},42 Q ${pageWidth / 2},35 ${pageWidth / 2 + 20},42`}
                  fill="none"
                  stroke="rgba(145, 120, 90, 0.45)"
                  strokeWidth="1"
                />
                <circle cx={pageWidth / 2} cy="38" r="2" fill="rgba(145, 120, 90, 0.6)" />
                <path
                  d={`M ${pageWidth / 2 - 20},${pageHeight - 42} Q ${pageWidth / 2},${pageHeight - 35} ${pageWidth / 2 + 20},${pageHeight - 42}`}
                  fill="none"
                  stroke="rgba(145, 120, 90, 0.45)"
                  strokeWidth="1"
                />
                <circle cx={pageWidth / 2} cy={pageHeight - 38} r="2" fill="rgba(145, 120, 90, 0.6)" />
              </svg>

              {/* Stacked Editorial Cover Typography */}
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
                      fontFamily: fontStack,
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
                      fontFamily: fontStack,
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
                      fontFamily: fontStack,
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
                      fontFamily: fontStack,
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

                <p
                  style={{
                    fontFamily: fontStack,
                    fontSize: '13px',
                    fontStyle: 'italic',
                    letterSpacing: '1.5px',
                    color: '#8c6d4e',
                    margin: '20px 0 0 0'
                  }}
                >
                  For {recipient}
                </p>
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
                    fontFamily: fontStack,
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
                BACK FACE: SINGLE-PAGE INVITATION + DETAILS + YES / NO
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
                padding: '32px 28px 24px 28px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'space-between',
                overflow: 'hidden'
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
                  {/* Top Header */}
                  <div style={{ textAlign: 'center', zIndex: 2, marginTop: '4px' }}>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '34px',
                        height: '34px',
                        borderRadius: '50%',
                        backgroundColor: 'rgba(184, 146, 106, 0.14)',
                        border: '1px solid rgba(184, 146, 106, 0.42)',
                        color: '#6b3e26',
                        marginBottom: '8px'
                      }}
                    >
                      <Coffee size={16} />
                    </div>
                    <p
                      style={{
                        fontFamily: fontStack,
                        fontSize: '10.5px',
                        fontWeight: '600',
                        textTransform: 'uppercase',
                        letterSpacing: '4px',
                        color: '#8c6d4e',
                        margin: 0
                      }}
                    >
                      A Coffee Invitation
                    </p>
                  </div>

                  {/* Short Message for Bella */}
                  <div
                    style={{
                      textAlign: 'center',
                      zIndex: 2,
                      fontFamily: fontStack,
                      color: '#2d2119',
                      marginTop: '6px'
                    }}
                  >
                    <p
                      style={{
                        fontSize: '21px',
                        fontStyle: 'italic',
                        fontWeight: '600',
                        color: '#6b3e26',
                        margin: '0 0 8px 0'
                      }}
                    >
                      Hey {recipient},
                    </p>
                    <p
                      style={{
                        fontSize: '15.5px',
                        fontStyle: 'italic',
                        lineHeight: '1.52',
                        margin: 0,
                        maxWidth: '256px'
                      }}
                    >
                      Thought it would be really nice to catch up over a warm cup of coffee—no rush, just good laughs and easy company.
                    </p>
                  </div>

                  {/* Clean Details Ticket: When & Where only (Treat removed) */}
                  <div
                    style={{
                      zIndex: 2,
                      width: '100%',
                      maxWidth: '258px',
                      padding: '10px 14px',
                      border: '1px dashed rgba(155, 125, 92, 0.5)',
                      backgroundColor: 'rgba(248, 244, 236, 0.7)',
                      textAlign: 'left',
                      fontFamily: fontStack,
                      fontSize: '13.5px',
                      lineHeight: '1.8',
                      color: '#4c3828',
                      boxSizing: 'border-box'
                    }}
                  >
                    <div>
                      <strong
                        style={{
                          letterSpacing: '1.5px',
                          textTransform: 'uppercase',
                          fontSize: '10px',
                          color: '#8c6d4e',
                          display: 'inline-block',
                          width: '54px'
                        }}
                      >
                        When:
                      </strong>
                      <span style={{ fontStyle: 'italic' }}>Dec 28, 2026 (Monday)</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline' }}>
                      <strong
                        style={{
                          letterSpacing: '1.5px',
                          textTransform: 'uppercase',
                          fontSize: '10px',
                          color: '#8c6d4e',
                          display: 'inline-block',
                          width: '54px',
                          flexShrink: 0
                        }}
                      >
                        Where:
                      </strong>
                      <span
                        style={{
                          flex: 1,
                          borderBottom: '1px solid rgba(140, 109, 78, 0.45)',
                          height: '13px'
                        }}
                      />
                    </div>
                  </div>

                  {/* Question + Growing YES + Resting NO */}
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      zIndex: 6,
                      marginTop: '4px'
                    }}
                  >
                    <h2
                      style={{
                        fontFamily: fontStack,
                        fontSize: '19px',
                        fontWeight: '600',
                        fontStyle: 'italic',
                        color: '#2b1d14',
                        margin: '0 0 12px 0',
                        textAlign: 'center'
                      }}
                    >
                      Will you go with me?
                    </h2>

                    <button
                      onClick={handleAcceptYes}
                      style={{
                        padding: '10px 26px',
                        borderRadius: '9999px',
                        background: 'linear-gradient(135deg, #5c3222 0%, #804a30 100%)',
                        border: '1.5px solid rgba(212, 175, 95, 0.85)',
                        boxShadow: '0 8px 20px rgba(92, 50, 34, 0.30)',
                        color: '#fcfaf5',
                        fontFamily: fontStack,
                        fontSize: '14.5px',
                        fontWeight: '600',
                        letterSpacing: '0.8px',
                        cursor: 'pointer',
                        transform: `scale(${yesScale})`,
                        transformOrigin: 'center center',
                        transition:
                          'transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.25s ease',
                        zIndex: 6,
                        whiteSpace: 'nowrap'
                      }}
                    >
                      Yes, let&apos;s go!
                    </button>

                    {/* Initial resting No button */}
                    {noPos === null ? (
                      <button
                        onMouseEnter={dodgeNoButton}
                        onPointerDown={(e) => {
                          if (e.pointerType === 'touch') dodgeNoButton(e);
                        }}
                        onClick={dodgeNoButton}
                        onFocus={dodgeNoButton}
                        style={{
                          marginTop: '10px',
                          padding: '6px 22px',
                          borderRadius: '9999px',
                          backgroundColor: '#f5efe4',
                          border: '1px solid rgba(155, 130, 102, 0.55)',
                          color: '#6e5c4a',
                          fontFamily: fontStack,
                          fontSize: '13px',
                          fontWeight: '500',
                          letterSpacing: '0.6px',
                          cursor: 'pointer',
                          userSelect: 'none',
                          touchAction: 'manipulation',
                          zIndex: 15
                        }}
                      >
                        {noButtonText}
                      </button>
                    ) : (
                      <div style={{ height: '30px', marginTop: '10px' }} />
                    )}

                    {/* Playful dodge message */}
                    <div style={{ minHeight: '18px', marginTop: '4px', textAlign: 'center' }}>
                      {statusText && (
                        <p
                          style={{
                            fontFamily: fontStack,
                            fontSize: '12px',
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

                  {/* Runaway NO Button once dodged — stays inside card borders */}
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
                        padding: '6px 16px',
                        borderRadius: '9999px',
                        backgroundColor: '#faf6ee',
                        border: '1px solid rgba(155, 130, 102, 0.65)',
                        boxShadow: '0 6px 14px rgba(60, 42, 26, 0.16)',
                        color: '#6e5c4a',
                        fontFamily: fontStack,
                        fontSize: '12.5px',
                        fontWeight: '500',
                        letterSpacing: '0.5px',
                        cursor: 'pointer',
                        userSelect: 'none',
                        touchAction: 'manipulation',
                        zIndex: 25,
                        whiteSpace: 'nowrap',
                        transition:
                          'left 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), top 0.22s cubic-bezier(0.34, 1.56, 0.64, 1)'
                      }}
                    >
                      {noButtonText}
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
                      width: '54px',
                      height: '54px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #5c3222 0%, #804a30 100%)',
                      border: '2px solid rgba(212, 175, 95, 0.9)',
                      color: '#fcfaf5',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '16px',
                      boxShadow: '0 10px 24px rgba(92, 50, 34, 0.26)'
                    }}
                  >
                    <Coffee size={24} />
                  </div>

                  <p
                    style={{
                      fontFamily: fontStack,
                      fontSize: '11px',
                      fontWeight: '600',
                      textTransform: 'uppercase',
                      letterSpacing: '4.5px',
                      color: '#8c6d4e',
                      margin: '0 0 8px 0'
                    }}
                  >
                    It&apos;s a date
                  </p>

                  <h2
                    style={{
                      fontFamily: fontStack,
                      fontSize: '31px',
                      fontWeight: '600',
                      fontStyle: 'italic',
                      color: '#5c3222',
                      lineHeight: '1.15',
                      margin: '0 0 14px 0'
                    }}
                  >
                    Yay, you said yes!
                  </h2>

                  <p
                    style={{
                      fontFamily: fontStack,
                      fontSize: '15.5px',
                      fontStyle: 'italic',
                      lineHeight: '1.55',
                      color: '#3a2b20',
                      margin: '0 0 22px 0',
                      maxWidth: '240px'
                    }}
                  >
                    See you on Monday, Dec 28, 2026, {recipient}. Just tell me where you&apos;d like to go!
                  </p>

                  <div>
                    <p
                      style={{
                        fontFamily: fontStack,
                        fontSize: '13px',
                        fontStyle: 'italic',
                        color: '#6e6052',
                        margin: '0 0 2px 0'
                      }}
                    >
                      Sincerely yours,
                    </p>
                    <h3
                      style={{
                        fontFamily: fontStack,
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
                      fontFamily: fontStack,
                      fontSize: '11px',
                      letterSpacing: '1px',
                      textTransform: 'uppercase',
                      color: '#8c765e',
                      cursor: 'pointer',
                      padding: '4px 10px'
                    }}
                  >
                    <RotateCcw size={11} />
                    <span>Replay invite</span>
                  </button>
                </div>
              )}

              {/* Subtle flip-back prompt */}
              <div style={{ textAlign: 'center', zIndex: 2, marginTop: '4px', pointerEvents: 'none' }}>
                <span
                  style={{
                    fontFamily: fontStack,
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

        {/* Clean Close Button below (Open/Close Invite button removed per request) */}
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
              borderRadius: '9999px',
              backgroundColor: '#fdfbf7',
              border: '1.5px solid rgba(160, 138, 110, 0.65)',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.35)',
              color: '#4a3d31',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              minHeight: '42px',
              transition: 'background-color 0.15s ease, transform 0.1s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#f1e8d9';
              e.currentTarget.style.transform = 'scale(1.03)';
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
