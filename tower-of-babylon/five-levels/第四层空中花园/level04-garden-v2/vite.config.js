import { fileURLToPath } from 'node:url'

// During development Vite serves the shared shader sources next to this level.
export default {
  server: {
    fs: { allow: ['.', fileURLToPath(new URL('../atelier', import.meta.url))] },
  },
}
