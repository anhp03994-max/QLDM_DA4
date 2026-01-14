const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Add alias resolver
config.resolver.alias = {
  '@': path.resolve(__dirname, 'src'),
};

// Configure how modules are resolved for different platforms
config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Handle react-native-pager-view on web platform
  if (platform === 'web' && moduleName === 'react-native-pager-view') {
    // Return null to skip this import on web (our PlatformPagerView handles this)
    return {
      type: 'empty',
    };
  }
  
  // Use default resolver for everything else
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
