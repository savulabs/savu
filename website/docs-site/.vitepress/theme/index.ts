import DefaultTheme from 'vitepress/theme';
import type { Theme } from 'vitepress';
import DocVideo from './DocVideo.vue';
import './custom.css';

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('DocVideo', DocVideo);
  },
} satisfies Theme;
