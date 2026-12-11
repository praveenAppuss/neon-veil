import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { ApiHealthResponse } from '@neon-veil/shared';
import { fetchApiHealth } from '../../services/healthService';

export interface SystemState {
  apiHealth: ApiHealthResponse | null;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

const initialState: SystemState = {
  apiHealth: null,
  status: 'idle',
  error: null,
};

export const checkApiHealth = createAsyncThunk<ApiHealthResponse, void, { rejectValue: string }>(
  'system/checkApiHealth',
  async (_, { rejectWithValue }) => {
    try {
      return await fetchApiHealth();
    } catch (error) {
      return rejectWithValue(
        error instanceof Error ? error.message : 'Failed to query backend health endpoint.',
      );
    }
  },
);

export const systemSlice = createSlice({
  name: 'system',
  initialState,
  reducers: {
    clearSystemError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(checkApiHealth.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(checkApiHealth.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.apiHealth = action.payload;
      })
      .addCase(checkApiHealth.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'Backend health check failed.';
      });
  },
});

export const { clearSystemError } = systemSlice.actions;
export default systemSlice.reducer;
