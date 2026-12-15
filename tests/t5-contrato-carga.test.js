const test = require('node:test');
const assert = require('node:assert/strict');
const { catalogFixture } = require('../test-support/disposable-mysql');

test('el rechazo sin multipart identifica el formato de la ruta reconocida',
  { skip: process.env.T5_MYSQL !== '1' }, async t => {
    const { request, adminA } = await catalogFixture(t);
    for (const [ruta, formato] of [
      ['importaciones', 'XML'],
      ['importaciones/', 'XML'],
      ['IMPORTACIONES', 'XML'],
      ['importaciones/rcv/', 'CSV'],
    ]) {
      const r = await request('POST', ruta, {}, adminA);
      assert.equal(r.status, 415, ruta);
      assert.equal(r.body.error.message,
        `Selecciona un archivo ${formato} mediante el formulario.`, ruta);
    }
  });
