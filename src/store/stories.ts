import { create } from 'zustand';
import type { Story, StoryPrivacy } from '@/types';
import { services } from '@/services';
import { usePeople } from './people';

interface StoriesState {
  stories: Story[];
  loaded: boolean;
  load(): Promise<void>;
  create(input: { kind: Story['kind']; mediaUrl?: string; text?: string; background: string; privacy: StoryPrivacy }): Promise<void>;
  view(id: string): void;
  react(id: string, emoji: string): Promise<void>;
  reply(id: string, text: string): Promise<void>;
  remove(id: string): Promise<void>;
}

export const useStories = create<StoriesState>((set, get) => ({
  stories: [], loaded: false,
  async load() {
    const stories = await services.stories.list();
    await usePeople.getState().ensure(stories.map((s) => s.userId));
    set({ stories, loaded: true });
  },
  async create(input) {
    const s = await services.stories.create(input);
    set({ stories: [s, ...get().stories] });
  },
  view(id) {
    set((st) => ({ stories: st.stories.map((s) => (s.id === id && !s.viewerIds.includes('me') ? { ...s, viewerIds: [...s.viewerIds, 'me'] } : s)) }));
    void services.stories.markViewed(id);
  },
  async react(id, emoji) {
    set((st) => ({ stories: st.stories.map((s) => (s.id === id ? { ...s, reactions: [...s.reactions.filter((r) => r.userId !== 'me'), { userId: 'me', emoji }] } : s)) }));
    await services.stories.react(id, emoji);
  },
  async reply(id, text) { await services.stories.reply(id, text); },
  async remove(id) {
    set((st) => ({ stories: st.stories.filter((s) => s.id !== id) }));
    await services.stories.remove(id);
  },
}));
