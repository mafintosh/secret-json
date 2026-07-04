#!/usr/bin/env node

const { command, flag, arg, rest, summary, description } = require('paparam')
const fs = require('fs')
const secretJSON = require('./')

const keygen = command(
  'keygen',
  summary('Generate a new random key'),
  description(
    'Prints a fresh key as hex. Store it somewhere safe - it is the only way to decrypt your files.'
  ),
  function () {
    console.log(secretJSON.keygen().toString('hex'))
  }
)

const encrypt = command(
  'encrypt',
  summary('Encrypt a JSON file'),
  arg('<file>', 'JSON file to encrypt'),
  flag('--key|-k [key]', 'Key as hex. Defaults to $SECRET_JSON_KEY'),
  flag('--out|-o [file]', 'Where to write the encrypted file. Defaults to <file>.secret'),
  run(function (cmd) {
    const key = getKey(cmd.flags.key)
    const json = JSON.parse(fs.readFileSync(cmd.args.file))
    const out = cmd.flags.out || cmd.args.file + '.secret'
    fs.writeFileSync(out, secretJSON.encrypt(json, key) + '\n')
    console.error(out)
  })
)

const decrypt = command(
  'decrypt',
  summary('Decrypt a file and print its JSON'),
  arg('<file>', 'Encrypted file to decrypt'),
  flag('--key|-k [key]', 'Key as hex. Defaults to $SECRET_JSON_KEY'),
  flag('--out|-o [file]', 'Write the JSON to a file instead of stdout'),
  run(function (cmd) {
    const key = getKey(cmd.flags.key)
    const json = secretJSON.decrypt(fs.readFileSync(cmd.args.file), key)
    const output = JSON.stringify(json, null, 2)
    if (cmd.flags.out) fs.writeFileSync(cmd.flags.out, output + '\n')
    else console.log(output)
  })
)

const generate = command(
  'generate',
  summary('Generate an encrypted file from key=value pairs'),
  arg('<file>', 'Where to write the encrypted file'),
  rest('[key=value...]', 'Pairs to include, eg foo=bar hello=world'),
  flag('--key|-k [key]', 'Key as hex. Defaults to $SECRET_JSON_KEY'),
  run(function (cmd) {
    const key = getKey(cmd.flags.key)
    const json = {}

    for (const pair of cmd.rest) {
      const i = pair.indexOf('=')
      if (i === -1) throw new Error('Not a key=value pair: ' + pair)
      json[pair.slice(0, i)] = pair.slice(i + 1)
    }

    fs.writeFileSync(cmd.args.file, secretJSON.encrypt(json, key) + '\n')
    console.error(cmd.args.file)
  })
)

const secret = command(
  'secret-json',
  summary('Encrypt and decrypt JSON files with a secret key'),
  keygen,
  encrypt,
  decrypt,
  generate
)

if (process.argv.length <= 2) console.log(secret.help())
else secret.parse()

function run(fn) {
  return function (cmd) {
    try {
      fn(cmd)
    } catch (err) {
      console.error(err.message)
      process.exit(1)
    }
  }
}

function getKey(flag) {
  const key = flag || process.env.SECRET_JSON_KEY
  if (!key) {
    throw new Error('No key given. Pass --key or set $SECRET_JSON_KEY (see: secret-json keygen)')
  }
  return key
}
