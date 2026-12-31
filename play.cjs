'use strict'

const {spawn} = require('node:child_process')
const {serve} = require('./control/serve.cjs')

if (Number(process.versions.node.split('.')[0]) < 22) {
  console.error('Install Node.js 22 or newer from https://nodejs.org/ and try again.')
  process.exit(1)
}

const port = 4888
const address = 'http://127.0.0.1:' + port + '/'
const game = serve(port, port + 1)

game.mac.once('error', error => {
  game.close()
  console.error(error.code === 'EADDRINUSE'
    ? 'Port 4888 is busy. Close the previous game or stop the other server before trying again.'
    : 'The game could not start. ' + error.message)
  process.exitCode = 1
})

game.mac.once('listening', () => {
  console.log('\n   LANTERN HARBOR\n')
  console.log('   Open ' + address + ' in Chrome on this computer.')
  console.log('   Press Escape, choose Connect phone, scan the QR on the same Wi-Fi, then resume.')
  console.log('   Keep this window open. Press Ctrl+C here to stop the game.\n')
  if (process.argv.includes('--no-open')) return
  const [command, args] = process.platform === 'darwin' ? ['open', [address]] :
    process.platform === 'win32' ? ['rundll32.exe', ['url.dll,FileProtocolHandler', address]] :
    ['xdg-open', [address]]
  const open = spawn(command, args, {detached:true, stdio:'ignore'})
  open.on('error', () => console.log('   Open the link above to play.'))
  open.unref()
})

for (const signal of ['SIGTERM','SIGINT']) process.once(signal, () => game.close())
