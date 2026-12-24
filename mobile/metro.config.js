const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const sharedRoot = path.resolve(projectRoot, '../shared');
const sharedSrc = path.resolve(sharedRoot, 'src');

const config = getDefaultConfig(projectRoot);

config.watchFolders = [sharedRoot];
config.resolver.nodeModulesPaths = [path.resolve(projectRoot, 'node_modules')];

const originalResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === '@apapo/shared') {
    return { type: 'sourceFile', filePath: path.join(sharedSrc, 'index.ts') };
  }
  if (moduleName.startsWith('@apapo/shared/')) {
    const sub = moduleName.slice('@apapo/shared/'.length);
    const target = sub.endsWith('.ts') ? path.join(sharedSrc, sub) : path.join(sharedSrc, `${sub}.ts`);
    return { type: 'sourceFile', filePath: target };
  }
  if (originalResolveRequest) {
    return originalResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
