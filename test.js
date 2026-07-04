const test = require('brittle')
const secretJSON = require('./')

test('encrypt and decrypt', function (t) {
  const key = secretJSON.keygen()
  const enc = secretJSON.encrypt({ hello: 'world' }, key)

  t.is(typeof enc, 'string')
  t.alike(secretJSON.decrypt(enc, key), { hello: 'world' })
})

test('default export is decrypt', function (t) {
  const key = secretJSON.keygen()
  const enc = secretJSON.encrypt({ a: 1 }, key)

  t.alike(secretJSON(enc, key), { a: 1 })
})

test('decrypt from a buffer', function (t) {
  const key = secretJSON.keygen()
  const enc = secretJSON.encrypt({ a: 1 }, key)

  t.alike(secretJSON.decrypt(Buffer.from(enc), key), { a: 1 })
})

test('key as hex string', function (t) {
  const key = secretJSON.keygen().toString('hex')
  const enc = secretJSON.encrypt({ a: 1 }, key)

  t.alike(secretJSON.decrypt(enc, key), { a: 1 })
})

test('every encryption has a fresh nonce', function (t) {
  const key = secretJSON.keygen()

  t.not(secretJSON.encrypt({ a: 1 }, key), secretJSON.encrypt({ a: 1 }, key))
})

test('wrong key throws', function (t) {
  const enc = secretJSON.encrypt({ a: 1 }, secretJSON.keygen())

  t.exception(() => secretJSON.decrypt(enc, secretJSON.keygen()))
})

test('bad key size throws', function (t) {
  t.exception(() => secretJSON.encrypt({ a: 1 }, Buffer.alloc(4)))
})
