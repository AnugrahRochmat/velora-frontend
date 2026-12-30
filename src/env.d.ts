// The lint tool cannot read .vue files from a .ts file. vue-tsc reads the real component types.
declare module '*.vue' {
  import type { DefineComponent } from 'vue';

  const component: DefineComponent;
  export default component;
}
