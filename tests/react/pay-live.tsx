// The payment page as the developers' app would mount it: <App /> with its default live source (api.ts), so every
// request goes to the stand-in of s10.run in tests/pay.cjs. window.__s10 unmounts and mounts it again.
import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { App } from '../../react-src/pay/App';

const host = document.getElementById('app') as HTMLElement;
const mount = () => ReactDOM.render(<App />, host);
(window as any).__s10 = { unmount: () => ReactDOM.unmountComponentAtNode(host), mount };
mount();
