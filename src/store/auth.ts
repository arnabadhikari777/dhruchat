import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Credentials, RegisterInput, User } from '@/types';
import { services } from '@/services';

interface AuthState {
  user: User | null;
  pendingEmail: string | null;
  login(c: Credentials): Promise<void>;
  register(i: RegisterInput): Promise<void>;
  verify(code: string): Promise<void>;
  updateProfile(patch: Partial<Pick<User, 'name' | 'bio' | 'avatarUrl' | 'coverUrl'>>): Promise<void>;
  logout(): Promise<void>;
}

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      pendingEmail: null,
      async login(c) { set({ user: await services.auth.login(c) }); },
      async register(i) {
        const { pendingEmail } = await services.auth.register(i);
        set({ pendingEmail });
      },
      async verify(code) {
        const email = get().pendingEmail ?? '';
        set({ user: await services.auth.verifyOtp(email, code), pendingEmail: null });
      },
      async updateProfile(patch) { set({ user: await services.auth.updateProfile(patch) }); },
      async logout() {
        await services.auth.logout();
        set({ user: null });
      },
    }),
    { name: 'dhru-auth', partialize: (s) => ({ user: s.user, pendingEmail: s.pendingEmail }) },
  ),
);
