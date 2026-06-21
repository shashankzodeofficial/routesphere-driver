const store: Record<string, { username: string; password: string }> = {};
export const setGenericPassword = async (username: string, password: string, opts?: any) => {
  const key = opts?.service ?? 'default';
  store[key] = { username, password };
  return true;
};
export const getGenericPassword = async (opts?: any) => {
  const key = opts?.service ?? 'default';
  return store[key] ?? false;
};
export const resetGenericPassword = async (opts?: any) => {
  const key = opts?.service ?? 'default';
  delete store[key];
  return true;
};
export const SECURITY_LEVEL = { SECURE_SOFTWARE: 'SECURE_SOFTWARE', SECURE_HARDWARE: 'SECURE_HARDWARE' };
export const ACCESSIBLE = { WHEN_UNLOCKED: 'WHEN_UNLOCKED' };
export default { setGenericPassword, getGenericPassword, resetGenericPassword, SECURITY_LEVEL, ACCESSIBLE };
