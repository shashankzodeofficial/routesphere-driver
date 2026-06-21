const stores: Record<string, Record<string, any>> = {};

export class MMKV {
  private store: Record<string, any>;
  constructor(config?: { id?: string }) {
    const id = config?.id ?? 'default';
    if (!stores[id]) stores[id] = {};
    this.store = stores[id];
  }
  set(key: string, value: any) { this.store[key] = value; }
  getString(key: string): string | undefined { return this.store[key]; }
  getBoolean(key: string): boolean | undefined { return this.store[key]; }
  getNumber(key: string): number | undefined { return this.store[key]; }
  delete(key: string) { delete this.store[key]; }
  contains(key: string): boolean { return key in this.store; }
  clearAll() { Object.keys(this.store).forEach(k => delete this.store[k]); }
  getAllKeys(): string[] { return Object.keys(this.store); }
}
