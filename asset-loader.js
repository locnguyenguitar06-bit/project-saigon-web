// Reassemble only the two explicitly split Godot files, without a service worker.
// Each chunk is below the hosting upload limit. The engine receives original bytes.
(() => {
  const assets = {"index.wasm":{"size":32012415,"mime":"application/wasm","sha256":"ff9a6dd128625680e56144c68144397c3ae8118f7b4af23ade85e5adee4446e0","parts":[{"file":"index.wasm.part00.bin","size":16777216,"sha256":"78ecfbbea4b4f707c4657616165cf852dbc983d277452b663772602dc25229ec"},{"file":"index.wasm.part01.bin","size":15235199,"sha256":"34abc62d782542e8a092c05529c3e28129de0e96f592a5fd54d70d74724430b3"}]},"index.pck":{"size":117274528,"mime":"application/octet-stream","sha256":"de189a2cbf2c2d98bff5c10642de71ba69467378a31828e4a4e0af76b47bc625","parts":[{"file":"index.pck.part00.bin","size":16777216,"sha256":"326e9cac0a1f3a1d6a4bd60202d9759a5927a46170df9c6f2f3012b9e3d004e3"},{"file":"index.pck.part01.bin","size":16777216,"sha256":"5908b88519207b8d43691dddc07a2392f7d5f2b63ff6d8aad3e2c51551a9c273"},{"file":"index.pck.part02.bin","size":16777216,"sha256":"7d7262c14c871618057e0d695c44670779e342ac60b43e6ee2a6b2c03b038924"},{"file":"index.pck.part03.bin","size":16777216,"sha256":"d155d49a6d701be71ce075d7f726d339bb18ccf43df521d0a6d1f3675d68f672"},{"file":"index.pck.part04.bin","size":16777216,"sha256":"aee5e4db0bb4ba0a75288f0f2ee8ebc145c0dc3caaab10115a6afd551ce6ba22"},{"file":"index.pck.part05.bin","size":16777216,"sha256":"aa6ad514ae44d7c5b7a69bfe73489a4f56247803f30cdf0ecd661293ec9be792"},{"file":"index.pck.part06.bin","size":16611232,"sha256":"9e0dfd13690d520224cee542bde65ca972daddcf159f416afeec610114a0014b"}]}};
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
    let index = 0;
    const stream = new ReadableStream({
      async pull(controller) {
        if (index >= asset.parts.length) { controller.close(); return; }
        try { controller.enqueue(await getChunk(asset.parts[index++], signal)); }
        catch (error) { controller.error(error); }
      }
    });
    return Promise.resolve(new Response(stream, {status: 200, headers: {'Content-Type':asset.mime,'Content-Length':String(asset.size)}}));
  };
})();
