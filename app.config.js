module.exports = ({ config }) => {
  const baseConfig = config || {};
  const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || '';

  return {
    ...baseConfig,
    android: {
      ...baseConfig.android,
      config: {
        ...baseConfig.android?.config,
        googleMaps: {
          apiKey,
        },
      },
    },
    plugins: [...(baseConfig.plugins || []), './plugins/react-native-maps-plugin.js'],
  };
};
