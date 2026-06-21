export const open = (_opts: any) => ({
  execute: (_sql: string, _params?: any[]) => ({ rows: { _array: [], length: 0 } }),
  executeAsync: async (_sql: string, _params?: any[]) => ({ rows: { _array: [], length: 0 } }),
  close: () => {},
  transaction: (fn: Function) => fn({ execute: () => ({ rows: { _array: [], length: 0 } }) }),
});
export const openAsync = async (opts: any) => open(opts);
export default { open, openAsync };
