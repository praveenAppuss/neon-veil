import { configureStore } from '@reduxjs/toolkit';
import gameShellReducer from '../features/game/gameShellSlice';
import systemReducer from '../features/system/systemSlice';

export function createAppStore() {
  return configureStore({
    reducer: {
      system: systemReducer,
      gameShell: gameShellReducer,
    },
  });
}

export const store = createAppStore();

export type AppStore = ReturnType<typeof createAppStore>;
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
