// Reassemble only the two explicitly split Godot files, without a service worker.
// Each chunk is below the hosting upload limit. The engine receives original bytes.
(() => {
  const assets = {"index.wasm":{"size":32012415,"mime":"application/wasm","sha256":"ff9a6dd128625680e56144c68144397c3ae8118f7b4af23ade85e5adee4446e0","parts":[{"file":"index.wasm.part00.bin","size":16777216,"sha256":"78ecfbbea4b4f707c4657616165cf852dbc983d277452b663772602dc25229ec"},{"file":"index.wasm.part01.bin","size":15235199,"sha256":"34abc62d782542e8a092c05529c3e28129de0e96f592a5fd54d70d74724430b3"}]},"index.pck":{"size":117288624,"mime":"application/octet-stream","sha256":"91f99972f1d06a0b7e66e07910d892c8b1c3c3e7b4eacf6299fa958eaf0ad8aa","parts":[{"file":"index.pck.compact.part00.bin","size":16777216,"sha256":"30992c731e2294eb72ae1a008be61e38d2d7528425b1d1d45a3b244fe8079cd6"},{"file":"index.pck.compact.part01.bin","size":16777216,"sha256":"e73cde895f500aed67d6c221ae84205dd65e40630aa11df450c82e478db76b32"},{"file":"index.pck.compact.part02.bin","size":16777216,"sha256":"fe613f5947eb4522029793afbdf21d43f8e93cf5e0f5e2b186795a46ce4cbe85"},{"file":"index.pck.compact.part03.bin","size":16777216,"sha256":"db45d78613ac143ba03f8072004b77d7b3bba06061005791f4c256d380d777f2"},{"file":"index.pck.compact.part04.bin","size":16777216,"sha256":"0cacab91d4d149a3882b4f4002eac424342818999972ef9cc99eeca9911d82d7"},{"file":"index.pck.compact.part05.bin","size":16777216,"sha256":"b5e3e26a28e9ed665ba708e4697fcf44892092432e846b4c92850d0d649d648a"},{"file":"index.pck.compact.part06.bin","size":16625328,"sha256":"d46d0e661e2873970e9480c39ab983647e472929fbf41ef985ecb1504d5338f0"}]}};
  const originalFetch = window.fetch.bind(window);
  const base = new URL('./', document.baseURI);
  const paths = new Map(Object.keys(assets).map(name => [new URL(name, base).href, assets[name]]));
  async function getChunk(part, signal) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await originalFetch(new URL(part.file, base), {signal, credentials:'same-origin'});
        if (!response.ok) throw new Error('HTTP ' + response.status + ': ' + part.file);
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (bytes.byteLength !== part.size) throw new Error('Sai kích thước: ' + part.file);
        if (crypto.subtle) {
          const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
          const hex = Array.from(sum, x => x.toString(16).padStart(2, '0')).join('');
          if (hex !== part.sha256) throw new Error('Sai checksum: ' + part.file);
        }
        return bytes;
      } catch (error) {
        if (attempt === 2 || signal?.aborted) throw error;
        await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
      }
    }
  }
  window.fetch = function(input, init) {
    const url = new URL(input instanceof Request ? input.url : input, document.baseURI);
    const method = (init?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();
    const asset = paths.get(url.href);
    if (!asset || method !== 'GET') return originalFetch(input, init);
    const signal = init?.signal || (input instanceof Request ? input.signal : undefined);
    // One chunk ahead on desktop or a device reporting at least 4 GB.
    // Low/unknown-memory touch devices remain sequential; never buffer the whole PCK.
    const touch = navigator.maxTouchPoints > 0;
    const lanes = !touch || (navigator.deviceMemory || 0) >= 4 ? 2 : 1;
    let next = 0;
    const pending = [];
    let canceled = false;
    function prefetch() {
      while (!canceled && next < asset.parts.length && pending.length < lanes) {
        const part = asset.parts[next++];
        // Convert rejections into a value until the corresponding chunk is consumed.
        pending.push(getChunk(part, signal).then(bytes => ({bytes}), error => ({error})));
      }
    }
    const stream = new ReadableStream({
      async pull(controller) {
        prefetch();
        if (!pending.length) { controller.close(); return; }
        const result = await pending.shift();
        if (canceled) return;
        if (result.error) { canceled = true; controller.error(result.error); return; }
        controller.enqueue(result.bytes);
        prefetch();
      },
      cancel() { canceled = true; pending.length = 0; }
    }, {highWaterMark:0});
    return Promise.resolve(new Response(stream, {status: 200, headers: {'Content-Type':asset.mime,'Content-Length':String(asset.size)}}));
  };
})();
