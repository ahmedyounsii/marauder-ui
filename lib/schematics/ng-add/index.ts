import type { JsonValue } from '@angular-devkit/core';
import { chain, noop, Rule, SchematicsException, Tree } from '@angular-devkit/schematics';
import { addRootProvider, readWorkspace, updateWorkspace } from '@schematics/angular/utility';

type Options = {
  project?: string;
  lang: 'en' | 'fr';
  reset: boolean;
  utilities: boolean;
  images: boolean;
};

const PACKAGE = 'node_modules/marauder-ui';
const IMAGES = { glob: '**/*', input: `${PACKAGE}/assets`, output: '/' };

// ng add marauder-ui: what the README asks to do by hand. Can run again: nothing is added twice
export function ngAdd(options: Options): Rule {
  return async (tree, context) => {
    const { projects } = await readWorkspace(tree);
    const apps = [...projects.keys()].filter(
      (name) => projects.get(name)?.extensions['projectType'] === 'application',
    );
    const name = options.project ?? (apps.length === 1 ? apps[0] : undefined);
    const project = name ? projects.get(name) : undefined;
    if (!name || !project) {
      throw new SchematicsException(
        `Choose the app to set up with --project. Apps found: ${apps.join(', ') || 'none'}`,
      );
    }
    if (!project.targets.has('build')) {
      throw new SchematicsException(`The project "${name}" has no build target`);
    }

    // The app may already have it, with its own settings
    const hasProvider = usesProvideUi(tree, project.sourceRoot ?? `${project.root}/src`);
    context.logger.info(`Marauder UI is ready in "${name}". Import a component to use it:`);
    context.logger.info(`  import { ButtonComponent } from 'marauder-ui';`);

    return chain([
      addToBuild(name, options),
      hasProvider
        ? noop()
        : addRootProvider(
            name,
            ({ code, external }) =>
              code`${external('provideUi', 'marauder-ui')}({ lang: '${options.lang}' })`,
          ),
    ]);
  };
}

function usesProvideUi(tree: Tree, folder: string): boolean {
  let found = false;
  tree.getDir(folder).visit((path) => {
    if (!found && path.endsWith('.ts')) found = tree.readText(path).includes('provideUi(');
  });
  return found;
}

function addToBuild(name: string, { reset, utilities, images }: Options): Rule {
  // In the order they apply
  const files = [
    ...(reset ? ['reset', 'montserrat'] : []),
    'styles',
    ...(utilities ? ['utilities'] : []),
  ].map((file) => `${PACKAGE}/${file}.css`);

  return updateWorkspace((workspace) => {
    const build = workspace.projects.get(name)!.targets.get('build')!;
    const options = (build.options ??= {});
    // Before the ones of the app, which can then change them
    options['styles'] = [
      ...files,
      ...listOf(options['styles']).filter((style) => !isOurs(style, files)),
    ];
    if (images) {
      const assets = listOf(options['assets']);
      if (!assets.some((asset) => inputOf(asset) === IMAGES.input)) {
        options['assets'] = [...assets, IMAGES];
      }
    }
  });
}

const listOf = (value: JsonValue | undefined): JsonValue[] => (Array.isArray(value) ? value : []);

// A style or an asset is a path, or an object with an input
function inputOf(entry: JsonValue): JsonValue | undefined {
  return entry && typeof entry === 'object' && !Array.isArray(entry) ? entry['input'] : entry;
}

const isOurs = (style: JsonValue, files: string[]) => files.includes(String(inputOf(style)));
