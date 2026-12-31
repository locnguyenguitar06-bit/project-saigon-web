// Reassemble only the two explicitly split Godot files, without a service worker.
// Each chunk is below the hosting upload limit. The engine receives original bytes.
(() => {
  const assets = {"index.wasm":{"size":32012415,"mime":"application/wasm","sha256":"ff9a6dd128625680e56144c68144397c3ae8118f7b4af23ade85e5adee4446e0","parts":[{"file":"index.wasm.part00.bin","size":16777216,"sha256":"78ecfbbea4b4f707c4657616165cf852dbc983d277452b663772602dc25229ec"},{"file":"index.wasm.part01.bin","size":15235199,"sha256":"34abc62d782542e8a092c05529c3e28129de0e96f592a5fd54d70d74724430b3"}]},"index.pck":{"size":117284048,"mime":"application/octet-stream","sha256":"ad3c02410482327ca10b372b6b43eb5456ebb0b956e2175a1dc8558d24ba8984","parts":[{"file":"index.pck.mobile.part00.bin","size":16777216,"sha256":"996cf87ca35d3084d3e1ed5f386c824b6bd5ec3b1727d033ef405035c1b3f418"},{"file":"index.pck.mobile.part01.bin","size":16777216,"sha256":"8f381abd85f660b6e73e8a3d67cbee30a05893f95a6c9b86293c5b7029ef6eb2"},{"file":"index.pck.mobile.part02.bin","size":16777216,"sha256":"ab7747e33025718fba4c28ff42ae29fd7bfaf68f1d810e09d879c85984076648"},{"file":"index.pck.mobile.part03.bin","size":16777216,"sha256":"94be8da0a08799983f9af82650dfe829db3d87c60d733f613ca3a92e7af4fa66"},{"file":"index.pck.mobile.part04.bin","size":16777216,"sha256":"62de379b3e2148f3248d4fa08ee77da8301e542656bbd51a4066e5c7c8b33a2a"},{"file":"index.pck.mobile.part05.bin","size":16777216,"sha256":"61f57e821dbc30491db78149acb1295b6c38800e8b38c8c25594da806b4b1bae"},{"file":"index.pck.mobile.part06.bin","size":16620752,"sha256":"6324e172b5495b2b150c57c38b8649964885e63d83e6470d7abe10a376d0497c"}]}};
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
