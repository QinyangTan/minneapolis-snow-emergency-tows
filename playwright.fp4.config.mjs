import {defineConfig} from '@playwright/test';
import config from './playwright.config.mjs';
export default defineConfig({...config,testMatch:['**/history.spec.mjs','**/robustness.spec.mjs','**/measurement.spec.mjs','**/data-loading.spec.mjs','**/fp4.spec.mjs','**/pages.spec.mjs','**/story-navigation.spec.mjs'],use:{...config.use,channel:process.env.PW_CHANNEL||'chromium'}});
