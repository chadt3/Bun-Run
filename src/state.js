// Shared game state: the save store and which profile is playing.
import { createStore } from './save.js';

export const store = createStore();
store.load();

export const state = {
  profileId: 'little',
};

export function profile() {
  return store.profile(state.profileId);
}
