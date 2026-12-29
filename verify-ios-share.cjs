const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('release/card-reader-epub/main.js', 'utf8');
const start = source.indexOf('var shareCachePath = "";');
const end = source.indexOf('// src/utils/unread.ts', start);
assert.ok(start > 0 && end > start);

class FileReader {
  readAsDataURL(file) {
    file.arrayBuffer().then((buffer) => {
      this.result = 'data:application/epub+zip;base64,' + Buffer.from(buffer).toString('base64');
      this.onload();
    }, (error) => {
      this.error = error;
      this.onerror();
    });
  }
}

const writes = [];
const deletions = [];
const shares = [];
let rejectFiles = false;
const ctx = {
  module: { exports: {} },
  crypto,
  Uint8Array,
  Uint32Array,
  File,
  FileReader,
  navigator: {
    canShare: () => true,
    share: async () => { throw new Error('NotAllowedError'); }
  },
  window: { Capacitor: { Plugins: {
    Filesystem: {
      writeFile: async (options) => {
        writes.push(options);
        return { uri: 'file:///cache/' + options.path };
      },
      rmdir: async (options) => { deletions.push(options.path); }
    },
    Share: {
      share: async (payload) => {
        shares.push(payload);
        if (rejectFiles && payload.files) throw new Error('files unsupported');
      }
    }
  } } },
  cancelled: (error) => error?.name === 'AbortError',
  epubFilename: (name) => name + '.epub',
  import_obsidian3: { Modal: class { constructor() { throw new Error('unexpected fallback'); } } },
  console: { warn() {} }
};
vm.createContext(ctx);
vm.runInContext(source.slice(start, end) + '\nmodule.exports.shareEpub = shareEpub;', ctx);

(async () => {
  const bridgeOnlyApp = { vault: { adapter: {} } };
  await ctx.module.exports.shareEpub(bridgeOnlyApp, {}, new Uint8Array([1, 2, 3]), '第一本');
  assert.equal(writes.length, 1);
  assert.equal(writes[0].data, 'AQID');
  assert.equal(shares.length, 1);
  assert.equal(shares[0].files[0], 'file:///cache/' + writes[0].path);
  assert.equal(deletions.length, 0, 'shared file must remain readable');

  rejectFiles = true;
  await ctx.module.exports.shareEpub(bridgeOnlyApp, {}, new Uint8Array([4]), '第二本');
  assert.equal(deletions.length, 1, 'previous temporary file is removed on next native share');
  assert.equal(shares.length, 3);
  assert.equal(shares[2].url, 'file:///cache/' + writes[1].path);
  assert.equal(deletions.length, 1, 'new shared file must remain readable');

  const nativeCalls = [];
  const nativeAdapter = {
    exists: async () => false,
    mkdir: async (path) => { nativeCalls.push(['mkdir', path]); },
    writeBinary: async (path, buffer) => { nativeCalls.push(['write', path, [...new Uint8Array(buffer)]]); },
    open: async (path) => { nativeCalls.push(['open', path]); }
  };
  const nativeApp = { vault: { configDir: '.obsidian', adapter: nativeAdapter } };
  await ctx.module.exports.shareEpub(nativeApp, {}, new Uint8Array([5, 6]), '第三本');
  assert.deepEqual(nativeCalls.map((call) => call[0]), ['mkdir', 'write', 'open']);
  assert.equal(nativeCalls[1][1], '.obsidian/plugins/card-reader-epub/share/第三本.epub');
  assert.deepEqual(nativeCalls[1][2], [5, 6]);
  assert.equal(shares.length, 3, 'Obsidian native sharing takes priority');
  console.log('verified Obsidian native sharing, Capacitor fallback, and temporary file lifetime');
})().catch((error) => { console.error(error); process.exitCode = 1; });
