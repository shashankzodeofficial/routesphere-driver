const noop = () => Promise.resolve();
const notifee = {
  createChannel: noop,
  createChannelGroup: noop,
  displayNotification: noop,
  cancelAllNotifications: noop,
  cancelNotification: noop,
  requestPermission: () => Promise.resolve({ authorizationStatus: 1 }),
  getNotificationSettings: () => Promise.resolve({ authorizationStatus: 1 }),
  onForegroundEvent: () => () => {},
  onBackgroundEvent: () => {},
  setBadgeCount: noop,
};
export default notifee;
export const AndroidImportance = { HIGH: 4, DEFAULT: 3, LOW: 2, MIN: 1, NONE: 0 };
export const AndroidChannel = {};
export const AuthorizationStatus = { AUTHORIZED: 1, DENIED: 0 };
export const EventType = { DISMISSED: 0, PRESS: 1, ACTION_PRESS: 2, DELIVERED: 3 };
