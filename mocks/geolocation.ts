const Geolocation = {
  getCurrentPosition: (success: Function, _error?: Function, _opts?: any) => {
    success({ coords: { latitude: 12.9716, longitude: 77.5946, accuracy: 10, speed: 0, heading: 0, altitude: 0 }, timestamp: Date.now() });
  },
  watchPosition: (_success: Function, _error?: Function, _opts?: any) => 1,
  clearWatch: (_id: number) => {},
  stopObserving: () => {},
  requestAuthorization: () => Promise.resolve('granted'),
};
export default Geolocation;
