import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { GAME_IDENTITY } from '@neon-veil/shared';
import { createAppStore } from '../src/app/store';
import { AppShell } from '../src/components/layout/AppShell';
import { ErrorBoundary } from '../src/components/feedback/ErrorBoundary';

describe('AppShell', () => {
  it('renders brand identity and developer credit', () => {
    const store = createAppStore();

    render(
      <ErrorBoundary>
        <Provider store={store}>
          <MemoryRouter>
            <AppShell>
              <div>Shell Body</div>
            </AppShell>
          </MemoryRouter>
        </Provider>
      </ErrorBoundary>,
    );

    expect(screen.getByText(GAME_IDENTITY.shortTitle)).toBeInTheDocument();
    expect(screen.getByText(GAME_IDENTITY.developerCredit)).toBeInTheDocument();
    expect(screen.getByText('Shell Body')).toBeInTheDocument();
  });
});
