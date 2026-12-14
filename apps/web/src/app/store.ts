import { configureStore } from '@reduxjs/toolkit';
import achievementsReducer from '../features/achievements/achievementsSlice';
import gameShellReducer from '../features/game/gameShellSlice';
import multiplayerReducer from '../features/multiplayer/multiplayerSlice';
import progressionReducer from '../features/progression/progressionSlice';
import settingsReducer from '../features/settings/settingsSlice';
import systemReducer from '../features/system/systemSlice';

export function createAppStore() {
  return configureStore({
    reducer: {
      system: systemReducer,
      gameShell: gameShellReducer,
      settings: settingsReducer,
      progression: progressionReducer,
      multiplayer: multiplayerReducer,
      achievements: achievementsReducer,
    },
  });
}

export const store = createAppStore();

export type AppStore = ReturnType<typeof createAppStore>;
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
