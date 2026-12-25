import { createApp } from 'vue'
import App from './App.vue'
import { i18n, ready } from './i18n'
import { router } from './router'
import './style.css'

// espera o idioma salvo carregar e a rota inicial ser lida, para a primeira tela já aparecer
// no idioma certo e no lugar certo (sem piscar a página inicial ao abrir um link)
const app = createApp(App).use(i18n).use(router)
Promise.all([ready, router.isReady()]).then(() => app.mount('#app'))
