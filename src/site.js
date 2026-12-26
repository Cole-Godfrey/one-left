// where the game lives. copies of it on other sites still ask this one if the window is open
export const SITE = 'https://cole-godfrey.github.io/one-left/';
const own = location.href.startsWith(SITE) || /^(localhost|127\.)/.test(location.hostname);
export const HERE = own ? '' : SITE;
export const framed = window.top !== window;
