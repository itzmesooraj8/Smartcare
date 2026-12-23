import {defineConfig} from '@playwright/test'
export default defineConfig({testDir:'e2e',timeout:90000,expect:{timeout:12000},use:{
  actionTimeout:14000,baseURL:'http://127.0.0.1:5173',permissions:['camera','microphone'],
  launchOptions:{args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}
}})
