const {getDefaultConfig} = require('@expo/metro-config');
const {
  wrapWithReanimatedMetroConfig,
} = require('react-native-reanimated/metro-config');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
dotenv.config();

const localCommonsPath = path.resolve(__dirname, '../hive-keychain-commons');
const linkedCommonsPath = path.resolve(
  __dirname,
  'node_modules/hive-keychain-commons',
);
const resolvedCommonsPath = fs.existsSync(linkedCommonsPath)
  ? fs.realpathSync(linkedCommonsPath)
  : localCommonsPath;

const envWatchFolders = process.env.METRO_WATCH_FOLDERS
  ? process.env.METRO_WATCH_FOLDERS.split(',').map((folder) =>
      path.resolve(__dirname, folder.trim()),
    )
  : [];

module.exports = (() => {
  const config = getDefaultConfig(__dirname);

  const {transformer, resolver} = config;
  const appNodeModules = path.resolve(__dirname, 'node_modules');

  config.transformer = {
    ...transformer,
    babelTransformerPath: require.resolve('react-native-svg-transformer/expo'),
    _expoRelativeProjectRoot: __dirname,
  };
  config.resolver = {
    ...resolver,
    assetExts: resolver.assetExts.filter((ext) => ext !== 'svg'),
    sourceExts: [...resolver.sourceExts, 'svg'],
    // Follow the Commons symlink so Metro hashes the real package files.
    unstable_enableSymlinks: true,
    nodeModulesPaths: [...(resolver.nodeModulesPaths || []), appNodeModules],
    extraNodeModules: {
      ...(resolver.extraNodeModules || {}),
      'hive-keychain-commons': resolvedCommonsPath,
      bs58: path.resolve(__dirname, 'node_modules/bs58'),
      'crypto-js': path.resolve(__dirname, 'node_modules/crypto-js'),
    },
  };
  config.watchFolders = Array.from(
    new Set([
      ...(config.watchFolders || []),
      ...envWatchFolders,
      resolvedCommonsPath,
      localCommonsPath,
    ]),
  );

  return wrapWithReanimatedMetroConfig(config);
})();
