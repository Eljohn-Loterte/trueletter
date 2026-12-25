import React, { useState, useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { X, ArrowLeft, Sparkles, Coffee, RotateCcw } from 'lucide-react';
import { soundManager } from '../utils/audioSynth.js';

const NO_MESSAGES = [
  '',
  'Oops, that button slipped!',
  'Nice try—it is a little shy.',
  'That button does not even work.',
  'I think Yes looks way better.',
  'Coffee is on me, I promise!',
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
  const [isBookOpen, setIsBookOpen] = useState(false);
  const [mobileFocus, setMobileFocus] = useState('spread'); // 'spread' | 'page1' | 'page2'
  const [isHovered, setIsHovered] = useState(false);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const [windowHeight, setWindowHeight] = useState(window.innerHeight);

  // Interactive Coffee Invite Yes/No State
  const [hasAccepted, setHasAccepted] = useState(false);
  const [noAttempts, setNoAttempts] = useState(0);
  const [noPos, setNoPos] = useState(null); // null = initial resting spot below Yes

  const recipient = settings?.recipient || 'chuchu';
  const sender = settings?.sender || 'Eljohn';

  const defaultInvite = `I thought it might be really nice
to trade texts for a real table,
slow down for a little while,
and grab a cup of coffee together.

Good coffee, easy laughs,
no rush, and my treat—
just a cozy little break
with my favorite company.`;

  const rawMessage = settings?.giftMessage;
  const isOldDefault =
    !rawMessage ||
    rawMessage.includes('Every petal in this bouquet was gathered') ||
    rawMessage.includes('Every petal gathered in the dawn') ||
    rawMessage.includes('Kind of hard to focus') ||
    rawMessage.includes('Just a pretty passerby') ||
    rawMessage.includes('Kind of funny at the start');
  const activeMessage = isOldDefault ? defaultInvite : rawMessage;

  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
      setWindowHeight(window.innerHeight);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Dimensions of single page and 2-page spread
  const pageWidth = 340;
  const pageHeight = 500;
  const spreadWidth = pageWidth * 2; // 680px

  // Growth factor for Yes button as user tries to click No (dramatic growth while fitting inside page)
  const yesScale = Math.min(1.88, 1 + noAttempts * 0.15);

  const dodgeNoButton = useCallback(
    (e) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (hasAccepted) return;

      const btnW = 78;
      const btnH = 38;
      const minX = 28;
      const maxX = pageWidth - btnW - 28;
      const minY = 34;
      const maxY = pageHeight - btnH - 46;

      // Central keep-out box around the growing Yes button so No never hides behind it
      const yesHalfW = Math.min(138, 68 * yesScale + 16);
      const yesHalfH = Math.min(54, 24 * yesScale + 14);
      const yesCenterX = pageWidth / 2;
      const yesCenterY = 308;

      let best = null;
      for (let attempt = 0; attempt < 35; attempt++) {
        const cx = minX + Math.random() * (maxX - minX);
        const cy = minY + Math.random() * (maxY - minY);
        const btnMidX = cx + btnW / 2;
        const btnMidY = cy + btnH / 2;

        // Avoid overlapping Yes button
        const hitsYes =
          Math.abs(btnMidX - yesCenterX) < yesHalfW + btnW * 0.42 &&
          Math.abs(btnMidY - yesCenterY) < yesHalfH + btnH * 0.48;
        if (hitsYes) continue;

        // Avoid overlapping the coffee icon & main question heading (y ~ 72..230)
        const hitsTitle = cy > 68 && cy < 232 && Math.abs(btnMidX - yesCenterX) < 130;
        if (hitsTitle) continue;

        // Make sure it visibly jumps away from its previous location
        if (noPos) {
          const dist = Math.hypot(cx - noPos.x, cy - noPos.y);
          if (dist < 82) continue;
        }

        best = { x: Math.round(cx), y: Math.round(cy) };
        break;
      }

      // Safe fallback corners if Yes button has grown very large
      if (!best) {
        const corners = [
          { x: 30, y: 42 },
          { x: pageWidth - btnW - 30, y: 42 },
          { x: 30, y: pageHeight - btnH - 52 },
          { x: pageWidth - btnW - 30, y: pageHeight - btnH - 52 }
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

  const handleToggleOpen = () => {
    if (!isBookOpen) {
      soundManager.playChime(784);
      confetti({
        particleCount: 65,
        spread: 70,
        origin: { y: 0.55 },
        colors: ['#d4af5f', '#f4c430', '#fbf8f1', '#b8926a', '#f7b2a3']
      });
      setIsBookOpen(true);
    } else {
      soundManager.playChime(587);
      setIsBookOpen(false);
      setMobileFocus('spread');
    }
  };

  const handleCloseModal = () => {
    setIsBookOpen(false);
    setMobileFocus('spread');
    setHasAccepted(false);
    setNoAttempts(0);
    setNoPos(null);
    onClose();
  };

  // Split invitation message into paragraphs
  const paragraphs = activeMessage
    .split(/\n\s*\n/)
    .map((block) => block.trim().split('\n').map((l) => l.trim()).filter(Boolean))
    .filter((block) => block.length > 0);

  // Responsive scaling
  const isSmallMobile = windowWidth < 680;
  const totalModalHeight = pageHeight + 110;
  const availableWidth = Math.max(260, windowWidth - 24);
  const availableHeight = Math.max(260, windowHeight - 32);

  const activeTargetWidth = isBookOpen
    ? isSmallMobile && mobileFocus !== 'spread'
      ? pageWidth
      : spreadWidth
    : pageWidth;

  const scaleRatio = Math.min(1, availableWidth / activeTargetWidth, availableHeight / totalModalHeight);

  // Shift offset for mobile single-page focus
  let mobileShiftX = 0;
  if (isBookOpen && isSmallMobile) {
    if (mobileFocus === 'page1') {
      mobileShiftX = pageWidth / 2;
    } else if (mobileFocus === 'page2') {
      mobileShiftX = -pageWidth / 2;
    }
  }

  const fontStack =
    "'Orchid', 'Joules et Jacques', 'Bodoni Moda', 'Italiana', 'Cormorant Garamond', Georgia, serif";

  const statusText = NO_MESSAGES[Math.min(noAttempts, NO_MESSAGES.length - 1)];
  const noButtonText = NO_BUTTON_LABELS[Math.min(noAttempts, NO_BUTTON_LABELS.length - 1)];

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
            width: '42px',
            height: '42px',
            borderRadius: '50%',
            backgroundColor: 'rgba(255, 255, 255, 0.22)',
            border: '1px solid rgba(255, 255, 255, 0.35)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            zIndex: 40,
            transition: 'background-color 0.2s ease, transform 0.15s ease'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.4)')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.22)')}
        >
          <X size={20} />
        </button>

        {/* 3D FLIP BOOK STAGE */}
        <div
          style={{
            position: 'relative',
            width: isBookOpen ? `${spreadWidth}px` : `${pageWidth}px`,
            height: `${pageHeight}px`,
            perspective: '2500px',
            WebkitPerspective: '2500px',
            userSelect: 'none',
            transform: `translateX(${mobileShiftX}px)`,
            transition: 'width 0.7s cubic-bezier(0.25, 1, 0.35, 1), transform 0.4s ease'
          }}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {/* ========================================================
              1. PAGE 2 (INSIDE RIGHT PAGE) — INTERACTIVE YES / NO!
              ======================================================== */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: isBookOpen ? `${pageWidth}px` : 0,
              width: `${pageWidth}px`,
              height: `${pageHeight}px`,
              backgroundImage: "url('/paper-texture.jpg')",
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundColor: '#fcfaf5',
              borderRadius: '0',
              border: '1px solid rgba(205, 190, 168, 0.8)',
              borderLeft: isBookOpen ? 'none' : '1px solid rgba(205, 190, 168, 0.8)',
              boxShadow: isBookOpen
                ? 'inset 0 0 45px rgba(180, 160, 130, 0.16), 0 20px 45px rgba(0, 0, 0, 0.4)'
                : 'none',
              padding: '28px 24px 20px 24px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'space-between',
              overflow: 'hidden',
              opacity: isBookOpen ? 1 : 0,
              pointerEvents: isBookOpen ? 'auto' : 'none',
              zIndex: 1,
              transition: 'left 0.7s cubic-bezier(0.25, 1, 0.35, 1), opacity 0.3s ease 0.1s'
            }}
          >
            {/* Right Page SVG Borders */}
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
              <path
                d={`M ${pageWidth - 19},29 L ${pageWidth - 29},29 L ${pageWidth - 29},19`}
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
                {/* Header */}
                <div style={{ textAlign: 'center', zIndex: 2, marginTop: '48px' }}>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(184, 146, 106, 0.14)',
                      border: '1px solid rgba(184, 146, 106, 0.45)',
                      color: '#6b3e26',
                      marginBottom: '12px'
                    }}
                  >
                    <Coffee size={19} />
                  </div>
                  <p
                    style={{
                      fontFamily: fontStack,
                      fontSize: '11px',
                      fontWeight: '600',
                      textTransform: 'uppercase',
                      letterSpacing: '4px',
                      color: '#8c6d4e',
                      margin: '0 0 8px 0'
                    }}
                  >
                    So, what do you say?
                  </p>
                  <h2
                    style={{
                      fontFamily: fontStack,
                      fontSize: '26px',
                      fontWeight: '500',
                      fontStyle: 'italic',
                      lineHeight: '1.25',
                      color: '#2b1d14',
                      margin: 0
                    }}
                  >
                    Will you go for
                    <br />
                    coffee with me?
                  </h2>
                </div>

                {/* Growing YES Button (centered) + Initial resting NO Button */}
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '16px',
                    zIndex: 5,
                    marginTop: '10px',
                    marginBottom: '26px'
                  }}
                >
                  <button
                    onClick={handleAcceptYes}
                    style={{
                      padding: '11px 24px',
                      borderRadius: '9999px',
                      background: 'linear-gradient(135deg, #5c3222 0%, #804a30 100%)',
                      border: '1.5px solid rgba(212, 175, 95, 0.85)',
                      boxShadow: '0 10px 24px rgba(92, 50, 34, 0.34)',
                      color: '#fcfaf5',
                      fontFamily: fontStack,
                      fontSize: '15px',
                      fontWeight: '600',
                      letterSpacing: '1px',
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

                  {/* Placeholder slot for No button while un-dodged */}
                  {noPos === null ? (
                    <button
                      onMouseEnter={dodgeNoButton}
                      onPointerDown={(e) => {
                        if (e.pointerType === 'touch') dodgeNoButton(e);
                      }}
                      onClick={dodgeNoButton}
                      onFocus={dodgeNoButton}
                      style={{
                        padding: '8px 24px',
                        borderRadius: '9999px',
                        backgroundColor: 'rgba(245, 239, 228, 0.9)',
                        border: '1px solid rgba(155, 130, 102, 0.55)',
                        color: '#6e5c4a',
                        fontFamily: fontStack,
                        fontSize: '14px',
                        fontWeight: '500',
                        letterSpacing: '0.8px',
                        cursor: 'pointer',
                        userSelect: 'none',
                        touchAction: 'manipulation',
                        zIndex: 15
                      }}
                    >
                      {noButtonText}
                    </button>
                  ) : (
                    <div style={{ height: '36px' }} />
                  )}
                </div>

                {/* Playful status caption below buttons */}
                <div style={{ textAlign: 'center', zIndex: 2, minHeight: '22px' }}>
                  {statusText && (
                    <p
                      style={{
                        fontFamily: fontStack,
                        fontSize: '13.5px',
                        fontStyle: 'italic',
                        color: '#8b261e',
                        margin: 0
                      }}
                    >
                      {statusText}
                    </p>
                  )}
                </div>

                {/* Runaway NO Button once dodged — stays strictly inside Page 2 */}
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
                      padding: '8px 18px',
                      borderRadius: '9999px',
                      backgroundColor: 'rgba(248, 243, 234, 0.96)',
                      border: '1px solid rgba(155, 130, 102, 0.65)',
                      boxShadow: '0 6px 16px rgba(60, 42, 26, 0.18)',
                      color: '#6e5c4a',
                      fontFamily: fontStack,
                      fontSize: '13.5px',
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
                  padding: '0 8px'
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
                    boxShadow: '0 10px 24px rgba(92, 50, 34, 0.28)'
                  }}
                >
                  <Coffee size={24} />
                </div>

                <p
                  style={{
                    fontFamily: fontStack,
                    fontSize: '11.5px',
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
                    fontSize: '32px',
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
                    fontSize: '16px',
                    fontStyle: 'italic',
                    lineHeight: '1.55',
                    color: '#3a2b20',
                    margin: '0 0 24px 0',
                    maxWidth: '240px'
                  }}
                >
                  Pick the café, tell me when you&apos;re free, and the first round is on me.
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
                    marginTop: '20px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    fontFamily: fontStack,
                    fontSize: '11.5px',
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

            {/* Page Number */}
            <div style={{ textAlign: 'center', zIndex: 2, marginTop: 'auto', paddingTop: '6px' }}>
              <span
                style={{
                  fontFamily: fontStack,
                  fontSize: '12px',
                  fontStyle: 'italic',
                  color: '#8c765e'
                }}
              >
                ~ 2 ~
              </span>
            </div>
          </div>

          {/* ========================================================
              2. 3D FLIPPING LEAF (FRONT COVER + PAGE 1)
              ======================================================== */}
          <div
            onClick={handleToggleOpen}
            style={{
              position: 'absolute',
              top: 0,
              left: isBookOpen ? `${pageWidth}px` : 0,
              width: `${pageWidth}px`,
              height: `${pageHeight}px`,
              transformOrigin: 'left center',
              transformStyle: 'preserve-3d',
              WebkitTransformStyle: 'preserve-3d',
              transform: isBookOpen ? 'rotateY(-180deg)' : 'rotateY(0deg)',
              transition:
                'transform 0.8s cubic-bezier(0.25, 1, 0.35, 1), left 0.7s cubic-bezier(0.25, 1, 0.35, 1)',
              cursor: 'pointer',
              zIndex: 10
            }}
          >
            {/* ----------------------------------------------------
                2A. FRONT COVER: "A COFFEE / INVITE FOR U"
                ---------------------------------------------------- */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                transform: 'translateZ(1px)',
                WebkitTransform: 'translateZ(1px)',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                opacity: isBookOpen ? 0 : 1,
                visibility: isBookOpen ? 'hidden' : 'visible',
                pointerEvents: isBookOpen ? 'none' : 'auto',
                transition: isBookOpen
                  ? 'opacity 0.15s ease 0.32s, visibility 0.15s ease 0.32s'
                  : 'opacity 0.2s ease 0.35s, visibility 0.2s ease 0.35s',
                backgroundImage: "url('/paper-texture.jpg')",
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundColor: '#fcfaf5',
                borderRadius: '0',
                border: '1px solid rgba(205, 190, 168, 0.85)',
                boxShadow: isHovered
                  ? 'inset 0 0 45px rgba(180, 160, 130, 0.2), 0 25px 60px rgba(0, 0, 0, 0.55)'
                  : 'inset 0 0 45px rgba(180, 160, 130, 0.16), 0 20px 48px rgba(0, 0, 0, 0.45)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '24px',
                boxSizing: 'border-box'
              }}
            >
              {/* Vintage Outer Borders & Corner Accents SVG */}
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
                  stroke="rgba(145, 120, 90, 0.65)"
                  strokeWidth="1.5"
                />
                <rect
                  x="22"
                  y="22"
                  width={pageWidth - 44}
                  height={pageHeight - 44}
                  fill="none"
                  stroke="rgba(145, 120, 90, 0.35)"
                  strokeWidth="0.8"
                />
                <path d="M 22,34 L 34,34 L 34,22" fill="none" stroke="rgba(145, 120, 90, 0.7)" strokeWidth="1.2" />
                <circle cx="28" cy="28" r="1.5" fill="rgba(145, 120, 90, 0.75)" />

                <path
                  d={`M ${pageWidth - 22},34 L ${pageWidth - 34},34 L ${pageWidth - 34},22`}
                  fill="none"
                  stroke="rgba(145, 120, 90, 0.7)"
                  strokeWidth="1.2"
                />
                <circle cx={pageWidth - 28} cy="28" r="1.5" fill="rgba(145, 120, 90, 0.75)" />

                <path
                  d={`M 22,${pageHeight - 34} L 34,${pageHeight - 34} L 34,${pageHeight - 22}`}
                  fill="none"
                  stroke="rgba(145, 120, 90, 0.7)"
                  strokeWidth="1.2"
                />
                <circle cx="28" cy={pageHeight - 28} r="1.5" fill="rgba(145, 120, 90, 0.75)" />

                <path
                  d={`M ${pageWidth - 22},${pageHeight - 34} L ${pageWidth - 34},${pageHeight - 34} L ${pageWidth - 34},${pageHeight - 22}`}
                  fill="none"
                  stroke="rgba(145, 120, 90, 0.7)"
                  strokeWidth="1.2"
                />
                <circle cx={pageWidth - 28} cy={pageHeight - 28} r="1.5" fill="rgba(145, 120, 90, 0.75)" />

                <path
                  d={`M ${pageWidth / 2 - 20},42 Q ${pageWidth / 2},35 ${pageWidth / 2 + 20},42`}
                  fill="none"
                  stroke="rgba(145, 120, 90, 0.5)"
                  strokeWidth="1"
                />
                <circle cx={pageWidth / 2} cy="38" r="2" fill="rgba(145, 120, 90, 0.65)" />

                <path
                  d={`M ${pageWidth / 2 - 20},${pageHeight - 42} Q ${pageWidth / 2},${pageHeight - 35} ${pageWidth / 2 + 20},${pageHeight - 42}`}
                  fill="none"
                  stroke="rgba(145, 120, 90, 0.5)"
                  strokeWidth="1"
                />
                <circle cx={pageWidth / 2} cy={pageHeight - 38} r="2" fill="rgba(145, 120, 90, 0.65)" />
              </svg>

              {/* Editorial Cover Typography Lockup */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0px',
                  userSelect: 'none',
                  zIndex: 2,
                  marginTop: '-6px'
                }}
              >
                <div style={{ color: '#7a5234', marginBottom: '18px', opacity: 0.85 }}>
                  <Coffee size={24} strokeWidth={1.5} />
                </div>

                {/* LINE 1: A (half height, on floor) + COFFEE (tall) */}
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

                {/* LINE 2: INVITE (tall) + FOR U (half height, on ceiling) */}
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
              </div>

              {/* Bottom Tap to Open Prompt */}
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
                  tap book to open ↻
                </span>
              </div>
            </div>

            {/* ----------------------------------------------------
                2B. BACK OF LEAF: PAGE 1 (COFFEE INVITATION NOTE)
                ---------------------------------------------------- */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                transform: 'rotateY(180deg) translateZ(1px)',
                WebkitTransform: 'rotateY(180deg) translateZ(1px)',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                opacity: isBookOpen ? 1 : 0,
                visibility: isBookOpen ? 'visible' : 'hidden',
                pointerEvents: isBookOpen ? 'auto' : 'none',
                transition: isBookOpen
                  ? 'opacity 0.2s ease 0.35s, visibility 0.2s ease 0.35s'
                  : 'opacity 0.15s ease 0.32s, visibility 0.15s ease 0.32s',
                backgroundImage: "url('/paper-texture.jpg')",
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundColor: '#fcfaf5',
                borderRadius: '0',
                border: '1px solid rgba(205, 190, 168, 0.8)',
                borderRight: isBookOpen ? 'none' : '1px solid rgba(205, 190, 168, 0.8)',
                boxShadow: 'inset 0 0 45px rgba(180, 160, 130, 0.16), 0 20px 45px rgba(0, 0, 0, 0.4)',
                padding: '28px 24px 20px 24px',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}
            >
              {/* Left Page SVG Borders */}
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
                  d={`M 19,${pageHeight - 29} L 29,${pageHeight - 29} L 29,${pageHeight - 19}`}
                  fill="none"
                  stroke="rgba(145, 120, 90, 0.6)"
                  strokeWidth="1"
                />
              </svg>

              {/* Top Header */}
              <div style={{ textAlign: 'center', zIndex: 2, marginTop: '8px' }}>
                <p
                  style={{
                    fontFamily: fontStack,
                    fontSize: '12px',
                    fontWeight: '600',
                    textTransform: 'uppercase',
                    letterSpacing: '4.5px',
                    color: '#6f523a',
                    margin: '0 0 10px 0'
                  }}
                >
                  A Coffee Invitation
                </p>
                <div
                  style={{
                    width: '48px',
                    height: '1px',
                    backgroundColor: 'rgba(184, 146, 106, 0.6)',
                    margin: '0 auto'
                  }}
                />
              </div>

              {/* Invitation Letter Copy */}
              <div
                style={{
                  fontFamily: fontStack,
                  fontSize: '16.5px',
                  lineHeight: '1.55',
                  color: '#2d2119',
                  textAlign: 'center',
                  zIndex: 2,
                  marginTop: '14px'
                }}
              >
                <p
                  style={{
                    fontSize: '20px',
                    fontStyle: 'italic',
                    fontWeight: '600',
                    color: '#6b3e26',
                    margin: '0 0 12px 0'
                  }}
                >
                  Hey {recipient},
                </p>

                {paragraphs.map((lines, pIdx) => (
                  <div
                    key={pIdx}
                    style={{
                      marginBottom: pIdx < paragraphs.length - 1 ? '14px' : '0',
                      fontStyle: 'italic'
                    }}
                  >
                    {lines.map((line, idx) => (
                      <div key={idx}>{line}</div>
                    ))}
                  </div>
                ))}
              </div>

              {/* Coffee Date Mini Details Ticket */}
              <div
                style={{
                  zIndex: 2,
                  marginTop: '14px',
                  padding: '12px 14px',
                  border: '1px dashed rgba(155, 125, 92, 0.55)',
                  backgroundColor: 'rgba(244, 236, 222, 0.55)',
                  textAlign: 'center',
                  fontFamily: fontStack,
                  fontSize: '12.5px',
                  lineHeight: '1.65',
                  color: '#4c3828'
                }}
              >
                <div>
                  <strong style={{ letterSpacing: '1.5px', textTransform: 'uppercase', fontSize: '10px', color: '#8c6d4e' }}>
                    When:{' '}
                  </strong>
                  <span style={{ fontStyle: 'italic' }}>Whenever you&apos;re free</span>
                </div>
                <div>
                  <strong style={{ letterSpacing: '1.5px', textTransform: 'uppercase', fontSize: '10px', color: '#8c6d4e' }}>
                    Where:{' '}
                  </strong>
                  <span style={{ fontStyle: 'italic' }}>Your favorite café</span>
                </div>
                <div>
                  <strong style={{ letterSpacing: '1.5px', textTransform: 'uppercase', fontSize: '10px', color: '#8c6d4e' }}>
                    Treat:{' '}
                  </strong>
                  <span style={{ fontStyle: 'italic' }}>First round is on me</span>
                </div>
              </div>

              {/* Page Number */}
              <div style={{ textAlign: 'center', marginTop: 'auto', paddingTop: '8px', zIndex: 2 }}>
                <span
                  style={{
                    fontFamily: fontStack,
                    fontSize: '12px',
                    fontStyle: 'italic',
                    color: '#8c765e'
                  }}
                >
                  ~ 1 ~
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* INTERACTION TOOLBAR BELOW FLIP BOOK */}
        <div
          style={{
            marginTop: '18px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px'
          }}
        >
          {/* Main Open / Close Flip Button */}
          <button
            onClick={handleToggleOpen}
            style={{
              padding: '11px 22px',
              borderRadius: '9999px',
              backgroundColor: 'rgba(15, 18, 24, 0.92)',
              border: '1.5px solid rgba(212, 175, 95, 0.72)',
              boxShadow: '0 8px 20px rgba(0, 0, 0, 0.45)',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: '600',
              letterSpacing: '0.5px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              userSelect: 'none',
              minHeight: '44px',
              transition: 'transform 0.2s ease, background-color 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(25, 30, 40, 0.95)';
              e.currentTarget.style.transform = 'scale(1.04)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(15, 18, 24, 0.92)';
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            <Sparkles size={15} style={{ color: '#fcd34d' }} />
            <span>{isBookOpen ? 'Close Invite' : 'Open Invite'}</span>
          </button>

          {/* Small Screen Page Focus (Page 1 / Both / Page 2) */}
          {isBookOpen && isSmallMobile && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: 'rgba(15, 18, 24, 0.85)',
                border: '1px solid rgba(205, 190, 168, 0.4)',
                borderRadius: '9999px',
                padding: '3px',
                gap: '2px'
              }}
            >
              <button
                onClick={() => setMobileFocus('page1')}
                style={{
                  padding: '7px 12px',
                  borderRadius: '9999px',
                  fontSize: '11px',
                  fontWeight: '600',
                  color: mobileFocus === 'page1' ? '#1c1917' : '#e7e5e4',
                  backgroundColor: mobileFocus === 'page1' ? '#fbf7ee' : 'transparent',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                Page 1
              </button>
              <button
                onClick={() => setMobileFocus('spread')}
                style={{
                  padding: '7px 12px',
                  borderRadius: '9999px',
                  fontSize: '11px',
                  fontWeight: '600',
                  color: mobileFocus === 'spread' ? '#1c1917' : '#e7e5e4',
                  backgroundColor: mobileFocus === 'spread' ? '#fbf7ee' : 'transparent',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                Both
              </button>
              <button
                onClick={() => setMobileFocus('page2')}
                style={{
                  padding: '7px 12px',
                  borderRadius: '9999px',
                  fontSize: '11px',
                  fontWeight: '600',
                  color: mobileFocus === 'page2' ? '#1c1917' : '#e7e5e4',
                  backgroundColor: mobileFocus === 'page2' ? '#fbf7ee' : 'transparent',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                Page 2
              </button>
            </div>
          )}

          {/* Close Modal Button */}
          <button
            onClick={handleCloseModal}
            style={{
              padding: '11px 22px',
              borderRadius: '9999px',
              backgroundColor: '#fbf7ee',
              border: '1.5px solid rgba(160, 138, 110, 0.7)',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.35)',
              color: '#4a3d31',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              minHeight: '44px',
              transition: 'background-color 0.15s ease, transform 0.1s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#f1e8d9';
              e.currentTarget.style.transform = 'scale(1.03)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#fbf7ee';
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
