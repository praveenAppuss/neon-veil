import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { GAME_IDENTITY } from '@neon-veil/shared';
import { createAppStore } from '../src/app/store';
import { CreditsPage } from '../src/pages/CreditsPage';
import { IntroPage } from '../src/pages/IntroPage';
import { LandingPage } from '../src/pages/LandingPage';
import { MainMenuPage } from '../src/pages/MainMenuPage';
import { SettingsPage } from '../src/pages/SettingsPage';

function renderStage3Router(initialEntry = '/') {
  const store = createAppStore();
  return {
    store,
    ...render(
      <Provider store={store}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/menu" element={<MainMenuPage />} />
            <Route path="/intro" element={<IntroPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/credits" element={<CreditsPage />} />
            <Route path="/engine" element={<div>Engine Standby Target</div>} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    ),
  };
}

describe('Stage 3 navigation and menu flow', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders landing page and navigates via PLAY NOW to Main Menu', () => {
    renderStage3Router('/');

    expect(screen.getByRole('heading', { name: GAME_IDENTITY.shortTitle })).toBeInTheDocument();
    expect(screen.getByText(GAME_IDENTITY.subtitle)).toBeInTheDocument();
    expect(screen.getAllByText(GAME_IDENTITY.developerCredit).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('button', { name: /play now/i }));

    expect(screen.getByRole('navigation', { name: /main game menu/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /new game/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /continue/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /settings/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /credits/i })).toBeEnabled();
  });

  it('navigates from NEW GAME to Story Introduction and back to menu', () => {
    renderStage3Router('/menu');

    fireEvent.click(screen.getByRole('button', { name: /new game/i }));
    expect(screen.getByText(/encrypted broadcast/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /back to menu/i }));
    expect(screen.getByRole('navigation', { name: /main game menu/i })).toBeInTheDocument();
  });

  it('opens Settings, updates audio & graphics state, and navigates back', () => {
    const { store } = renderStage3Router('/menu');

    fireEvent.click(screen.getByRole('button', { name: /settings/i }));
    expect(screen.getByRole('heading', { name: /system settings/i })).toBeInTheDocument();

    const masterSlider = screen.getByLabelText(/master volume/i);
    fireEvent.change(masterSlider, { target: { value: '55' } });
    expect(store.getState().settings.masterVolume).toBe(55);

    const ultraRadio = screen.getByRole('radio', { name: /ultra/i });
    fireEvent.click(ultraRadio);
    expect(store.getState().settings.graphicsQuality).toBe('ultra');

    fireEvent.click(screen.getByRole('button', { name: /^back$/i }));
    expect(screen.getByRole('navigation', { name: /main game menu/i })).toBeInTheDocument();
  });

  it('opens Credits and displays developer attribution', () => {
    renderStage3Router('/menu');

    fireEvent.click(screen.getByRole('button', { name: /credits/i }));
    expect(screen.getByText(/system dossier \/\/ credits/i)).toBeInTheDocument();
    expect(screen.getAllByText(GAME_IDENTITY.developerCredit).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('button', { name: /back to menu/i }));
    expect(screen.getByRole('navigation', { name: /main game menu/i })).toBeInTheDocument();
  });
});
