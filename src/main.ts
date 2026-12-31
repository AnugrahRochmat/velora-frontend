import '@fontsource/barlow/400.css';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow-semi-condensed/600.css';
import './styles/tokens.css';
import './styles/base.css';
import { createApp } from 'vue';
import { createWebHistory } from 'vue-router';
import App from './App.vue';
import { createAppRouter } from './router';

const router = createAppRouter(createWebHistory());
const app = createApp(App).use(router);

// Mounted once the address is resolved, so no page shows before the right one.
void router.isReady().then(() => app.mount('#app'));
