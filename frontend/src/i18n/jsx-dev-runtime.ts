import { jsxDEV as reactJsxDEV } from 'react/jsx-dev-runtime';
import { localizeProps } from './locale';
export { Fragment } from 'react/jsx-dev-runtime';
export type { JSX } from 'react/jsx-dev-runtime';
export const jsxDEV: typeof reactJsxDEV = (type, props, key, isStaticChildren, source, self) => reactJsxDEV(type, localizeProps(props), key, isStaticChildren, source, self);
