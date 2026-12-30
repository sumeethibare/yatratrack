module.exports = function withReactNativeMaps(config) {
  const apiKey =
    process.env.GOOGLE_MAPS_API_KEY || process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || '';
  if (apiKey) {
    if (!config.android) config.android = {};
    if (!config.android.config) config.android.config = {};
    if (!config.android.config.googleMaps) config.android.config.googleMaps = {};
    config.android.config.googleMaps.apiKey = apiKey;
  }
  return config;
};
