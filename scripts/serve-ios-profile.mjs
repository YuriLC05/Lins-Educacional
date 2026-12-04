import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isIP } from 'node:net'

const projectDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const certificateDirectory = resolve(projectDirectory, '.local-https')
const ipAddress = (await readFile(resolve(certificateDirectory, 'lan-ip.txt'), 'utf8')).trim()
const profile = await readFile(resolve(certificateDirectory, 'ios-profile', 'lins-local-ca.mobileconfig'))

if (isIP(ipAddress) !== 4) {
  throw new Error('O endereço local salvo para o perfil não é um IPv4 válido.')
}

const server = createServer((request, response) => {
  if (request.method !== 'GET' || request.url !== '/lins-local-ca.mobileconfig') {
    response.writeHead(404).end('Not found')
    return
  }

  response.writeHead(200, {
    'Content-Type': 'application/x-apple-aspen-config',
    'Content-Disposition': 'attachment; filename="lins-local-ca.mobileconfig"',
    'Cache-Control': 'no-store',
  })
  response.end(profile)
})

server.listen(5174, ipAddress, () => {
  process.stdout.write(`Perfil local disponível em http://${ipAddress}:5174/lins-local-ca.mobileconfig\n`)
})
