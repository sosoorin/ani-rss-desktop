import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'
import './style.css'

import {createApp} from 'vue'
import {createVuetify} from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import App from './App.vue'

// 与 ani-rss-ui 保持完全一致的 Element Plus 蓝主色与深浅画布体系。
const vuetify = createVuetify({
    components,
    directives,
    theme: {
        defaultTheme: 'desktop',
        themes: {
            desktopDark: {
                dark: true,
                colors: {
                    background: '#0b0e14',
                    surface: '#151922',
                    'surface-bright': '#1a1f2b',
                    'surface-variant': '#1e2433',
                    primary: '#409eff',
                    'on-primary': '#ffffff',
                    secondary: '#909399',
                    success: '#34d399',
                    error: '#f56c6c',
                    warning: '#e6a23c',
                },
            },
            desktop: {
                dark: false,
                colors: {
                    background: '#f4f6fa',
                    surface: '#ffffff',
                    'surface-bright': '#ffffff',
                    'surface-variant': '#eef1f6',
                    primary: '#409eff',
                    'on-primary': '#ffffff',
                    secondary: '#606266',
                    success: '#10b981',
                    error: '#f56c6c',
                    warning: '#e6a23c',
                },
            },
        },
    },
})

createApp(App).use(vuetify).mount('#app')
