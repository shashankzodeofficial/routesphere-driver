module.exports = function (api) {
  api.cache(true);
  return {
    presets: [['babel-preset-expo', { unstable_transformImportMeta: true }]],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./'],
          alias: {
            'react-native-mmkv': './mocks/mmkv',
            'react-native-keychain': './mocks/keychain',
            'react-native-biometrics': './mocks/biometrics',
            '@notifee/react-native': './mocks/notifee',
            '@op-engineering/op-sqlite': './mocks/op-sqlite',
            'react-native-vision-camera': './mocks/camera',
            'react-native-camera-kit': './mocks/camera',
            'react-native-geolocation-service': './mocks/geolocation',
            'react-native-haptic-feedback': './mocks/haptics',
            'react-native-permissions': './mocks/permissions',
            'react-native-background-timer': './mocks/background-timer',
            'react-native-device-info': './mocks/device-info',
            'react-native-signature-canvas': './mocks/signature-canvas',
            'react-native-webview': './mocks/webview',
            'react-native-linear-gradient': 'expo-linear-gradient',
            'react-native-maps': './mocks/maps',
            '@react-native-vector-icons/material-design-icons': './mocks/vector-icons',
            'react-native-vector-icons': './mocks/vector-icons',
          },
        },
      ],
    ],
  };
};
