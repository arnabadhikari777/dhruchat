/** Single place that reads build-time environment values. */
export const env = {
  useMocks: (import.meta.env.VITE_USE_MOCKS ?? 'true') !== 'false',
  apiUrl: (import.meta.env.VITE_API_URL as string | undefined) ?? '',
  wsUrl: (import.meta.env.VITE_WS_URL as string | undefined) ?? '',
};
