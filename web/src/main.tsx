// rigor: small (leaf worker under repo-root .rigor.md)
import * as React from 'react';
import { createRoot } from 'react-dom/client';
import { loadDesignSystem } from './design-system';
import { installCameraOnlyInputInterceptor } from './lib/camera-stamp';
import { TvastarApp } from './router';

export function BootstrapApp(): React.ReactElement {
  return (
    <div data-testid="tvastar-root">
      <TvastarApp />
    </div>
  );
}

void loadDesignSystem();
installCameraOnlyInputInterceptor();

const rootEl = typeof document !== 'undefined' ? document.getElementById('root') : null;
if (rootEl) {
  createRoot(rootEl).render(React.createElement(BootstrapApp));
}
