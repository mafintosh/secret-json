const sodium = require('sodium-native')

module.exports = decrypt
module.exports.encrypt = encrypt
module.exports.decrypt = decrypt
module.exports.keygen = keygen

function decrypt(fileAsStringOrBuffer, key) {
  key = toKey(key)

  const box = Buffer.from(fileAsStringOrBuffer.toString('utf-8').trim(), 'base64')
  if (box.byteLength < sodium.crypto_secretbox_NONCEBYTES + sodium.crypto_secretbox_MACBYTES) {
    throw new Error('File is too short to be a secret-json file')
  }

  const nonce = box.subarray(0, sodium.crypto_secretbox_NONCEBYTES)
  const cipher = box.subarray(sodium.crypto_secretbox_NONCEBYTES)
  const message = Buffer.allocUnsafe(cipher.byteLength - sodium.crypto_secretbox_MACBYTES)

  if (!sodium.crypto_secretbox_open_easy(message, cipher, nonce, key)) {
    throw new Error('Could not decrypt file (wrong key?)')
  }

  return JSON.parse(message.toString('utf-8'))
}

function encrypt(json, key) {
  key = toKey(key)

  const message = Buffer.from(JSON.stringify(json))
  const nonce = Buffer.allocUnsafe(sodium.crypto_secretbox_NONCEBYTES)
  const cipher = Buffer.allocUnsafe(message.byteLength + sodium.crypto_secretbox_MACBYTES)

  sodium.randombytes_buf(nonce)
  sodium.crypto_secretbox_easy(cipher, message, nonce, key)

  return Buffer.concat([nonce, cipher]).toString('base64')
}

function keygen() {
  const key = Buffer.allocUnsafe(sodium.crypto_secretbox_KEYBYTES)
  sodium.randombytes_buf(key)
  return key
}

function toKey(key) {
  if (typeof key === 'string') key = Buffer.from(key, 'hex')
  if (!Buffer.isBuffer(key)) throw new Error('key must be a hex string or a buffer')
  if (key.byteLength !== sodium.crypto_secretbox_KEYBYTES) {
    throw new Error('key must be ' + sodium.crypto_secretbox_KEYBYTES + ' bytes')
  }
  return key
}
