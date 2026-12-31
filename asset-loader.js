// Reassemble only the two explicitly split Godot files, without a service worker.
// Each chunk is below the hosting upload limit. The engine receives original bytes.
(() => {
  const assets = {"index.wasm":{"size":32012415,"mime":"application/wasm","sha256":"ff9a6dd128625680e56144c68144397c3ae8118f7b4af23ade85e5adee4446e0","parts":[{"file":"index.wasm.part00.bin","size":16777216,"sha256":"78ecfbbea4b4f707c4657616165cf852dbc983d277452b663772602dc25229ec"},{"file":"index.wasm.part01.bin","size":15235199,"sha256":"34abc62d782542e8a092c05529c3e28129de0e96f592a5fd54d70d74724430b3"}]},"index.pck":{"size":117292028,"mime":"application/octet-stream","sha256":"79bf89039c413bb1a72dc5f5e891fc422c6cbb3a14e9e10d3694168294a5c89f","parts":[{"file":"index.pck.smooth2.part00.bin","size":16777216,"sha256":"017e153bf0d1a9a0b5e63481d02ce60c0b96362e4b5ac316ddd4bd3e4518e199"},{"file":"index.pck.smooth2.part01.bin","size":16777216,"sha256":"a40797877ec6aa6db98dd76e86223f334224284af4657680ce4070642a2d7a14"},{"file":"index.pck.smooth2.part02.bin","size":16777216,"sha256":"ad3276efa0dca3c18347d3e5c3353f3bfecdc3cfb44344bc175a306a65e28b73"},{"file":"index.pck.smooth2.part03.bin","size":16777216,"sha256":"0fd59bb3ebc350ec5f176acad76a440d6606796141fb7fc8b46e0dd563598f70"},{"file":"index.pck.smooth2.part04.bin","size":16777216,"sha256":"ccaf950f80ccc04b8ea30d109d5bceaa4384f966eada27449e46c1b4a2b74752"},{"file":"index.pck.smooth2.part05.bin","size":16777216,"sha256":"078f647649f8ab90f509a92c6d67ecd2ad8f0ea7717809d959cf22eeca97d56a"},{"file":"index.pck.smooth2.part06.bin","size":16628732,"sha256":"6dd710d9c351fbefcc27638ed94349777daba409aede18a07815e1923cfdc964"}]}};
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
