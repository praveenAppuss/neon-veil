import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { GAME_IDENTITY } from '@neon-veil/shared';
import { GameViewportLayout } from '../components/layout/GameViewportLayout';
import { SettingsPanel } from '../features/settings/SettingsPanel';
import { audioFeedback } from '../services/audioFeedback';

export function SettingsPage() {
  const navigate = useNavigate();

  const handleBack = () => {
    audioFeedback.triggerConfirm();
    navigate('/menu');
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        navigate('/menu');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  return (
    <GameViewportLayout
      topSlot={
        <>
          <Link
            to="/menu"
            className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-veil-muted transition-colors hover:text-cyan-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Main Menu</span>
          </Link>
          <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-cyan-300">
            {GAME_IDENTITY.shortTitle} // Settings
          </span>
        </>
      }
    >
      <SettingsPanel onBack={handleBack} />
    </GameViewportLayout>
  );
}
