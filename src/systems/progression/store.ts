import { create } from 'zustand'
import type { GameId, GameResult, SaveData } from '../../types'
import { clearSave, emptySave, loadSave, writeSave } from '../persistence/storage'
import { applyResult, markPlayed, type RewardSummary } from './progression'

interface ProgressState {
  save: SaveData
  startGame: (id: GameId) => void
  finishGame: (id: GameId, result: GameResult) => RewardSummary
  setSound: (on: boolean) => void
  markStorySeen: () => void
  addCreation: (creation: unknown) => void
  resetProgress: () => void
}

export const useProgress = create<ProgressState>((set, get) => {
  const commit = (save: SaveData) => {
    writeSave(save)
    set({ save })
  }
  return {
    save: loadSave(),
    startGame: (id) => commit(markPlayed(get().save, id)),
    finishGame: (id, result) => {
      const { save, rewards } = applyResult(get().save, id, result)
      commit(save)
      return rewards
    },
    setSound: (on) => commit({ ...get().save, settings: { ...get().save.settings, sound: on } }),
    markStorySeen: () => commit({ ...get().save, seenStory: true }),
    addCreation: (creation) => commit({ ...get().save, creations: [...get().save.creations, creation] }),
    resetProgress: () => {
      clearSave()
      const fresh = { ...emptySave(), seenStory: true, settings: get().save.settings }
      commit(fresh)
    },
  }
})
