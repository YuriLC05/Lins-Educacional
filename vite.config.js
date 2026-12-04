import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const httpsDirectory = fileURLToPath(new URL('./.local-https/', import.meta.url))
const addressFile = `${httpsDirectory}/lan-ip.txt`
const pfxFile = `${httpsDirectory}/server.pfx`
const passwordFile = `${httpsDirectory}/server-password.txt`
const iosMode = process.env.LINS_IOS_HTTPS === '1'

if (iosMode && (!existsSync(addressFile) || !existsSync(pfxFile) || !existsSync(passwordFile))) {
  throw new Error('Execute npm run ios:setup antes de iniciar o servidor para iPhone.')
}

const host = iosMode ? readFileSync(addressFile, 'utf8').trim() : '127.0.0.1'
const https = iosMode
  ? {
      pfx: readFileSync(pfxFile),
      passphrase: readFileSync(passwordFile, 'utf8').trim(),
    }
  : undefined

export default defineConfig({
  plugins: [react()],
  build: {
    cssTarget: 'safari13',
  },
  server: {
    host,
    port: iosMode ? 5175 : 5173,
    strictPort: true,
    ...(https ? { https } : {}),
    proxy: {
      '/api/chat': {
        target: 'http://127.0.0.1:11434',
        changeOrigin: true,
      },
    },
  },
})
