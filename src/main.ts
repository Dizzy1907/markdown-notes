import './style.css';
import { renderAll } from './render';
import { initEditor } from './editor';
import { initUi } from './ui';
import { initFiles } from './files';

initEditor();
initUi();
initFiles();
renderAll();
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
