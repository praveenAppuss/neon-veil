import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { GAME_IDENTITY } from '@neon-veil/shared';
import { GameViewportLayout } from '../components/layout/GameViewportLayout';
import { CreditsPanel } from '../features/menu/CreditsPanel';
import { audioFeedback } from '../services/audioFeedback';

export function CreditsPage() {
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
          <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-purple-300">
            {GAME_IDENTITY.shortTitle} // Credits
          </span>
        </>
      }
    >
      <CreditsPanel onBack={handleBack} />
    </GameViewportLayout>
  );
}
