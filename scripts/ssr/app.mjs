// The app of check-ssr.mjs, the same on the server and in the browser: one case of cases.mjs.
// Compiled on the fly (JIT) from the built package, so that nothing else has to be built
import '@angular/compiler';
import { Component, inject, reflectComponentType } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import * as ui from '../../dist/ui/fesm2022/marauder-ui.mjs';
import { CASES, CHILDREN } from './cases.mjs';

const classes = Object.entries(ui).filter(([, value]) => typeof value === 'function');
const components = classes.filter(([, type]) => type.ɵcmp);
const imports = classes.filter(([, type]) => type.ɵcmp || type.ɵdir).map(([, type]) => type);

const unknown = [...Object.keys(CASES), ...Object.keys(CHILDREN)].filter((name) => !ui[name]?.ɵcmp);
if (unknown.length) throw new Error(`Not a component of the package: ${unknown.join(', ')}`);

export const cases = components
  .filter(([name]) => !CHILDREN[name])
  .flatMap(([name, type]) => {
    const { selector } = reflectComponentType(type);
    return (
      CASES[name]?.map((item) => ({ name, ...item })) ?? [
        { name, template: `<${selector}></${selector}>` },
      ]
    );
  });

// theme: the one of provideUi()
export function start({ template, props, setup, theme }, context, more = []) {
  class App {
    constructor() {
      Object.assign(this, props);
      setup?.(ui, inject);
    }
  }
  Component({ selector: 'app-root', imports, template })(App);
  const providers = [provideClientHydration(), ui.provideUi({ lang: 'en', theme }), ...more];
  return bootstrapApplication(App, { providers }, context);
}
