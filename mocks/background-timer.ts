export default {
  setInterval: (fn: Function, ms: number) => setInterval(fn as any, ms),
  clearInterval: (id: any) => clearInterval(id),
  setTimeout: (fn: Function, ms: number) => setTimeout(fn as any, ms),
  clearTimeout: (id: any) => clearTimeout(id),
};
