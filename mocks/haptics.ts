import * as ExpoHaptics from 'expo-haptics';
const HapticFeedback = {
  trigger: (type: string) => {
    if (type === 'impactLight') ExpoHaptics.impactAsync(ExpoHaptics.ImpactFeedbackStyle.Light);
    else if (type === 'impactMedium') ExpoHaptics.impactAsync(ExpoHaptics.ImpactFeedbackStyle.Medium);
    else if (type === 'notificationSuccess') ExpoHaptics.notificationAsync(ExpoHaptics.NotificationFeedbackType.Success);
  },
};
export default HapticFeedback;
export const HapticFeedbackTypes = { impactLight: 'impactLight', impactMedium: 'impactMedium', impactHeavy: 'impactHeavy', notificationSuccess: 'notificationSuccess', notificationWarning: 'notificationWarning', notificationError: 'notificationError' };
