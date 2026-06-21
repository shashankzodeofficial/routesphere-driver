const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Ensure .cjs files resolve (needed for some deps)
config.resolver.sourceExts = [...config.resolver.sourceExts, 'cjs'];

module.exports = config;
