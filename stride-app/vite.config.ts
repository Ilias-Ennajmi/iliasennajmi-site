import { defineConfig } from 'vite'
import pkg from './package.json' with { type: 'json' }
import react from '@vitejs/plugin-react'

// base './' so the same build works from a web host subfolder and inside the Android app
export default defineConfig({ base: './', define: { __VERSION__: JSON.stringify(pkg.version) }, plugins: [react()] })
