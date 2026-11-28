import { mkdir, writeFile } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { dirname } from 'node:path'
import { join } from 'node:path'

const execFileAsync = promisify(execFile)

async function findLoopbackPort(pid) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const { stdout } = await execFileAsync('netstat.exe', ['-ano', '-p', 'tcp'], { windowsHide: true })
    const escapedPid = String(pid).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const match = stdout.match(new RegExp(`^\\s*TCP\\s+127\\.0\\.0\\.1:(\\d+)\\s+\\S+\\s+LISTENING\\s+${escapedPid}\\s*$`, 'im'))
    if (match) return Number(match[1])
    await new Promise(resolve => setTimeout(resolve, 250))
  }
  throw new Error(`Could not find a loopback listener for DSH Host process ${pid}`)
}

async function syncTailscaleServe(port) {
  const candidates = []
  if (process.env.ProgramFiles) candidates.push(join(process.env.ProgramFiles, 'Tailscale', 'tailscale.exe'))
  candidates.push('tailscale.exe')
  let lastError
  for (const executable of candidates) {
    try {
      await execFileAsync(executable, ['serve', '--bg', '--https=443', `http://127.0.0.1:${port}`], {
        windowsHide: true,
        timeout: 15000,
      })
      return
    } catch (error) {
      lastError = error
      if (error.code !== 'ENOENT') break
    }
  }
  throw lastError
}

export const name = 'dsh-desktop-share'

export async function apply(ctx, config = {}) {
  const hostname = config.tailnetHost
  const outputPath = config.outputPath
  if (typeof hostname !== 'string' || !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+ts\.net$/i.test(hostname)) {
    throw new Error('dsh-desktop-share: configure tailnetHost')
  }
  if (typeof outputPath !== 'string' || outputPath.length === 0) {
    throw new Error('dsh-desktop-share: configure outputPath')
  }

  const url = ctx.connection.authenticatedUrl(`https://${hostname}/`)
  await mkdir(dirname(outputPath), { recursive: true })
  await writeFile(outputPath, `${url}\n`, { encoding: 'utf8', mode: 0o600 })
  ctx.logger('dsh-desktop-share').info('Wrote the local Tailscale browser link; treat it as a password')

  try {
    const port = await findLoopbackPort(process.pid)
    await syncTailscaleServe(port)
    ctx.logger('dsh-desktop-share').info(`Tailscale Serve now targets this DSH Host on 127.0.0.1:${port}`)
  } catch (error) {
    ctx.logger('dsh-desktop-share').warn(`Could not sync Tailscale Serve at startup: ${error.message}`)
  }
}
