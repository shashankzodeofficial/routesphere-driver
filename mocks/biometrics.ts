const Biometrics = {
  isSensorAvailable: () => Promise.resolve({ available: false, biometryType: null }),
  simplePrompt: () => Promise.resolve({ success: false }),
  createKeys: () => Promise.resolve({ publicKey: '' }),
  createSignature: () => Promise.resolve({ success: false }),
  deleteKeys: () => Promise.resolve(true),
};
export default Biometrics;
