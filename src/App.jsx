import React, { useState, useRef, useEffect } from 'react';
import BouquetCanvas from './components/BouquetCanvas.jsx';
import UIOverlay from './components/UIOverlay.jsx';
import CustomizerDrawer from './components/CustomizerDrawer.jsx';
import GreetingCardModal from './components/GreetingCardModal.jsx';
import { soundManager } from './utils/audioSynth.js';

// Default settings matching user's newest spec:
// Refreshed botanical bouquet (Sunflowers, Blue Hydrangeas, Peonies, Dahlias, Anemones, Poppies, Pampas & Eucalyptus)
// Pearl-ivory white wrapper + warm latte-champagne ribbon + interactive coffee invitation letter
const DEFAULT_PERFECT_SETTINGS = {
  roseColor: '#f7b2a3',    // Warm blush-peach accent (drawer compatibility)
  wrapColor: '#faf8f3',    // Luminous pearl-ivory white linen-silk cover
  accentColor: '#d4af5f',  // Champagne metallic gold borders & accent stripes
  ribbonColor: '#b8926a',  // Warm latte-champagne satin ribbon bow
  roseCount: 13,           // 13 fresh botanical blooms in 5-tier arrangement
  showFauna: true,         // Hummingbirds & butterflies
  showParticles: true,     // Subtle fairy dust sparkles
  showGiftTag: true,       // 3D Coffee Invitation card pops out in front
  autoRotate: false,       // Free orbit controls
  recipient: 'chuchu',     // Hey chuchu
  giftMessage: `I thought it might be really nice
to trade texts for a real table,
slow down for a little while,
and grab a cup of coffee together.

Good coffee, easy laughs,
no rush, and my treat—
just a cozy little break
with my favorite company.`,
  sender: 'Eljohn'         // Sincerely yours, Eljohn
};

export default function App() {
  const [settings, setSettings] = useState(DEFAULT_PERFECT_SETTINGS);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const [isCardModalOpen, setIsCardModalOpen] = useState(false);
  const [activeCameraPreset, setActiveCameraPreset] = useState('front');

  const sceneRef = useRef(null);

  // Initialize auto-starting romantic ambient music on first user interaction
  useEffect(() => {
    soundManager.initAutoStart();
  }, []);

  const updateSettings = (newProps) => {
    setSettings((prev) => ({ ...prev, ...newProps }));
  };

  const handleResetToImage = () => {
    setSettings(DEFAULT_PERFECT_SETTINGS);
    if (sceneRef.current) {
      sceneRef.current.setCameraPreset('front');
    }
    setActiveCameraPreset('front');
  };

  const handleCameraPreset = (preset) => {
    setActiveCameraPreset(preset);
    if (sceneRef.current) {
      sceneRef.current.setCameraPreset(preset);
    }
  };

  return (
    <div className="relative w-screen h-screen h-[100dvh] overflow-hidden bg-slate-100 font-sans select-none" style={{ height: '100dvh', width: '100vw' }}>
      {/* 3D WebGL Canvas */}
      <BouquetCanvas
        sceneRef={sceneRef}
        settings={settings}
        onOpenLetter={() => setIsCardModalOpen(true)}
      />

      {/* Floating UI Overlay (Top banner removed per user request) */}
      <UIOverlay
        onToggleCustomizer={() => setIsCustomizerOpen(!isCustomizerOpen)}
        onOpenCardModal={() => setIsCardModalOpen(true)}
        onResetToImage={handleResetToImage}
        onCameraPreset={handleCameraPreset}
        activeCameraPreset={activeCameraPreset}
        sceneRef={sceneRef}
      />

      {/* Slide-out Customizer Drawer */}
      <CustomizerDrawer
        isOpen={isCustomizerOpen}
        onClose={() => setIsCustomizerOpen(false)}
        settings={settings}
        updateSettings={updateSettings}
        onResetToImage={handleResetToImage}
      />

      {/* Greeting Card Modal */}
      <GreetingCardModal
        isOpen={isCardModalOpen}
        onClose={() => setIsCardModalOpen(false)}
        settings={settings}
        updateSettings={updateSettings}
      />
    </div>
  );
}
