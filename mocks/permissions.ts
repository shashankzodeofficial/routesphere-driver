export const request = (_permission: string) => Promise.resolve('granted');
export const check = (_permission: string) => Promise.resolve('granted');
export const PERMISSIONS = { IOS: { CAMERA: 'ios.permission.CAMERA', LOCATION_WHEN_IN_USE: 'ios.permission.LOCATION_WHEN_IN_USE' }, ANDROID: { CAMERA: 'android.permission.CAMERA', ACCESS_FINE_LOCATION: 'android.permission.ACCESS_FINE_LOCATION' } };
export const RESULTS = { GRANTED: 'granted', DENIED: 'denied', BLOCKED: 'blocked' };
export default { request, check, PERMISSIONS, RESULTS };
