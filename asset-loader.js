// Reassemble only the two explicitly split Godot files, without a service worker.
// Each chunk is below the hosting upload limit. The engine receives original bytes.
(() => {
  const assets = {"index.wasm":{"size":32012415,"mime":"application/wasm","sha256":"ff9a6dd128625680e56144c68144397c3ae8118f7b4af23ade85e5adee4446e0","parts":[{"file":"index.wasm.saigon-20270101-r3.part00.bin","size":16777216,"sha256":"78ecfbbea4b4f707c4657616165cf852dbc983d277452b663772602dc25229ec"},{"file":"index.wasm.saigon-20270101-r3.part01.bin","size":15235199,"sha256":"34abc62d782542e8a092c05529c3e28129de0e96f592a5fd54d70d74724430b3"}]},"index.pck":{"size":117806332,"mime":"application/octet-stream","sha256":"10895bc2bfb8c29077a15c5fcd4c7855da43c67cfc9435d781f26ac3cd935fc9","parts":[{"file":"index.pck.saigon-20270101-r3.part00.bin","size":16777216,"sha256":"7612f49923a785ae52fbdab20b02d043b70684883f20c95eb5b59541f7a13eea"},{"file":"index.pck.saigon-20270101-r3.part01.bin","size":16777216,"sha256":"9668b5cd8af589f2636b9d6e6b4fb623d03e443da1de3bc6882371394338c893"},{"file":"index.pck.saigon-20270101-r3.part02.bin","size":16777216,"sha256":"33da29d6f7119d950b6bf1c24c7f422185007442d872711f187b90b8e4096b32"},{"file":"index.pck.saigon-20270101-r3.part03.bin","size":16777216,"sha256":"124d057cfd4cec69f29e2c68bd476d0722933a30e14ad5d358e6f8c8aca9137f"},{"file":"index.pck.saigon-20270101-r3.part04.bin","size":16777216,"sha256":"205adf4cf880fcb2305aa0c05fd05eca1fe96d45b017d4325b6b2e87816120ed"},{"file":"index.pck.saigon-20270101-r3.part05.bin","size":16777216,"sha256":"07efd7ed33703b1f6e95da89a9b2effc53a268d96c9badbd71c84f24e2bec4a5"},{"file":"index.pck.saigon-20270101-r3.part06.bin","size":16777216,"sha256":"11542974e2704285fa8aae23c34e811ad7b2dab08144dcefc73b92ac17a657e4"},{"file":"index.pck.saigon-20270101-r3.part07.bin","size":365820,"sha256":"1d7c07181a1ad648f64e6a5b8bcadb91dd6185a47ac4966c83f3f48ef6679803"}]}};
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
