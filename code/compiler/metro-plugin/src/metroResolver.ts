import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, extname, isAbsolute, join, parse, relative, resolve } from 'node:path'

import { createPathsMatcher, parseTsconfig } from 'get-tsconfig'

export interface MetroResolverConfig {
  projectRoot: string
  resolver?: Record<string, any>
}

export interface MetroResolvedDependency {
  specifier: string
  resolvedId: string
  external: boolean
}

export interface MetroModuleSpecifier {
  specifier: string
  isESMImport: boolean
}

type MetroResolve = (
  context: Record<string, any>,
  specifier: string,
  platform: string | null
) => { type: string; filePath?: string }

function compareCodeUnits(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0
}

function findClosestPackage(path: string): {
  rootPath: string
  packageJson: Record<string, any>
  packageRelativePath: string
} | null {
  let directory = existsSync(path) && statSync(path).isDirectory() ? path : dirname(path)
  const root = parse(directory).root
  while (true) {
    const packagePath = join(directory, 'package.json')
    if (existsSync(packagePath)) {
      try {
        return {
          rootPath: directory,
          packageJson: JSON.parse(readFileSync(packagePath, 'utf8')),
          packageRelativePath: relative(directory, path),
        }
      } catch {
        return null
      }
    }
    if (directory === root || directory.endsWith(`${join('node_modules')}`)) {
      return null
    }
    directory = dirname(directory)
  }
}

function lookup(projectRoot: string, path: string) {
  const absolutePath = isAbsolute(path) ? path : resolve(projectRoot, path)
  try {
    const stat = statSync(absolutePath)
    const realPath = realpathSync(absolutePath)
    return {
      exists: true as const,
      type: (stat.isDirectory() ? 'd' : 'f') as 'd' | 'f',
      realPath,
    }
  } catch {
    return { exists: false as const }
  }
}

export function moduleSpecifiersFromAst(ast: unknown): MetroModuleSpecifier[] {
  const specifiers = new Map<string, boolean>()
  const seen = new Set<object>()

  function add(value: unknown, isESMImport: boolean): void {
    if (typeof value !== 'string') return
    specifiers.set(value, (specifiers.get(value) ?? false) || isESMImport)
  }

  function visit(value: unknown): void {
    if (!value || typeof value !== 'object') return
    if (seen.has(value)) return
    seen.add(value)
    if (Array.isArray(value)) {
      for (const child of value) visit(child)
      return
    }
    const node = value as Record<string, any>
    if (
      node.type === 'ImportDeclaration' ||
      node.type === 'ExportAllDeclaration' ||
      node.type === 'ExportNamedDeclaration'
    ) {
      add(node.source?.value, true)
    } else if (node.type === 'CallExpression') {
      const first = node.arguments?.[0]
      if (node.callee?.type === 'Import') {
        add(first?.value, true)
      } else if (node.callee?.type === 'Identifier' && node.callee.name === 'require') {
        add(first?.value, false)
      }
    }
    for (const [key, child] of Object.entries(node)) {
      if (key === 'loc' || key === 'comments' || key === 'tokens') continue
      visit(child)
    }
  }

  visit(ast)
  return [...specifiers]
    .sort(([left], [right]) => compareCodeUnits(left, right))
    .map(([specifier, isESMImport]) => ({ specifier, isESMImport }))
}

export function createMetroCompilerResolver(config: MetroResolverConfig): {
  version: string
  resolve(
    importer: string,
    dependency: MetroModuleSpecifier,
    platform: string | null
  ): MetroResolvedDependency | null
} {
  const requireFromProject = createRequire(join(config.projectRoot, 'package.json'))
  const resolverPackage = requireFromProject('metro-resolver/package.json') as {
    version: string
  }
  if (!/^0\.8[4-8]\./.test(resolverPackage.version)) {
    throw new Error(
      `@tamagui/metro-plugin requires the Metro 0.84 to 0.88 resolver contract, found ${resolverPackage.version}`
    )
  }
  const resolverModule = requireFromProject('metro-resolver')
  const metroResolve: MetroResolve = resolverModule.resolve
  const { redirectModulePath } = requireFromProject(
    'metro-resolver/private/PackageResolve'
  )
  const resolver = config.resolver ?? {}
  // expo's dev server adds tsconfig paths to the resolver after metro.config.js
  // runs, so the config this plugin receives never carries them. like expo, read
  // only the project's own config and keep going when it cannot be parsed
  const tsconfigPath = ['tsconfig.json', 'jsconfig.json']
    .map((name) => join(config.projectRoot, name))
    .find((path) => existsSync(path))
  let matchTsconfigPaths: ((specifier: string) => string[]) | null = null
  if (tsconfigPath) {
    try {
      matchTsconfigPaths = createPathsMatcher({
        path: tsconfigPath,
        config: parseTsconfig(tsconfigPath),
      })
    } catch (error) {
      console.warn(
        `[tamagui] ignoring paths in ${tsconfigPath}: ${error instanceof Error ? error.message : error}`
      )
    }
  }
  const fileSystemLookup = (path: string) => lookup(config.projectRoot, path)
  const getPackage = (packagePath: string) => {
    try {
      return JSON.parse(readFileSync(packagePath, 'utf8'))
    } catch {
      return null
    }
  }

  return {
    version: resolverPackage.version,
    resolve(importer, dependency, platform) {
      const dependencyDescriptor = {
        name: dependency.specifier,
        data: {
          asyncType: null,
          isESMImport: dependency.isESMImport,
          key: dependency.specifier,
          locs: [],
        },
      }
      const resolveContext: Record<string, any> = {
        allowHaste: false,
        assetExts: new Set(resolver.assetExts ?? []),
        customResolverOptions: {},
        dev: true,
        disableHierarchicalLookup: resolver.disableHierarchicalLookup ?? false,
        doesFileExist: (path: string) => fileSystemLookup(path).type === 'f',
        extraNodeModules: resolver.extraNodeModules ?? null,
        fileSystemLookup,
        getPackage,
        getPackageForModule: findClosestPackage,
        isESMImport: dependency.isESMImport,
        mainFields: resolver.resolverMainFields ?? ['react-native', 'browser', 'main'],
        nodeModulesPaths: resolver.nodeModulesPaths ?? [],
        originModulePath: importer,
        preferNativePlatform: true,
        projectRoot: config.projectRoot,
        // as metro's DependencyGraph does, so an existing asset is not a failure
        resolveAsset: (dirPath: string, assetName: string, extension: string) => {
          const basePath = join(dirPath, assetName)
          const assets = [
            basePath + extension,
            ...(resolver.assetResolutions ?? []).map(
              (resolution: string) => `${basePath}@${resolution}x${extension}`
            ),
          ]
            .map((assetPath) => fileSystemLookup(assetPath).realPath)
            .filter((assetPath): assetPath is string => !!assetPath)
          return assets.length ? assets : null
        },
        resolveHasteModule: () => null,
        resolveHastePackage: () => null,
        resolveRequest: resolver.resolveRequest ?? null,
        sourceExts: resolver.sourceExts ?? ['js', 'jsx', 'json', 'ts', 'tsx'],
        unstable_conditionNames: resolver.unstable_conditionNames ?? [],
        unstable_conditionsByPlatform: resolver.unstable_conditionsByPlatform ?? {},
        unstable_enablePackageExports: resolver.unstable_enablePackageExports ?? true,
        unstable_logWarning: (message: string) =>
          config.resolver?.unstable_logWarning?.(message),
        // metro 0.88 reads these; both default to true in its config
        unstable_applyBrowserSpecAfterExports: true,
        unstable_resolveExportsFromPackageRoot: true,
      }
      const context = {
        dependency: dependencyDescriptor,
        ...resolveContext,
        redirectModulePath: (modulePath: string) =>
          redirectModulePath(resolveContext, modulePath),
      }
      const resolveSpecifier = () => {
        if (matchTsconfigPaths && !importer.includes(`${join('node_modules')}`)) {
          for (const candidate of matchTsconfigPaths(dependency.specifier)) {
            try {
              return metroResolve(context, candidate, platform)
            } catch {
              // as expo does, an alias candidate that does not resolve falls through
            }
          }
        }
        return metroResolve(context, dependency.specifier, platform)
      }
      const result = resolveSpecifier()
      if (result.type === 'empty') return null
      if (result.type !== 'sourceFile' || !result.filePath) return null
      const resolvedId = realpathSync(result.filePath)
      return {
        specifier: dependency.specifier,
        resolvedId,
        external: resolvedId.includes(`${join('node_modules')}`),
      }
    },
  }
}

export function isCompilerSourceFile(path: string): boolean {
  return ['.js', '.jsx', '.mjs', '.cjs', '.ts', '.tsx'].includes(extname(path))
}
