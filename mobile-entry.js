// Mobile entry: request native landscape/fullscreen when the browser allows it.
// Desktop opens directly. A portrait fallback never traps the player.
(() => {
  const touch = navigator.maxTouchPoints > 0;
  const handheld = touch && (matchMedia('(pointer: coarse)').matches ||
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || innerWidth < 1000);
  if (!handheld) return;
  let entered = false, portraitAllowed = false, busy = false;
  const portrait = () => innerHeight > innerWidth;
  const tryLock = async () => {
    try {
      if (screen.orientation?.lock) {
        await screen.orientation.lock('landscape');
        return true;
      }
    } catch (_) {}
    return false;
  };
  const style = document.createElement('style');
  style.textContent = `
    #saigon-mobile-entry {position:fixed;inset:0;display:grid;place-items:center;
      z-index:10000;background:rgba(3,20,28,.92);padding:24px;
      color:#edf8ef;font:16px system-ui,sans-serif;text-align:center;
      box-sizing:border-box;touch-action:manipulation}
    #saigon-mobile-entry[hidden] {display:none}
    #saigon-mobile-entry .entry-card {max-width:420px;padding:26px;border:1px solid
      rgba(152,235,204,.28);border-radius:24px;background:#102f35;box-shadow:0 12px 50px #001a}
    #saigon-mobile-entry h1 {font-size:clamp(24px,5vw,36px);margin:2px 0 9px;letter-spacing:.02em}
    #saigon-mobile-entry p {line-height:1.5;margin:12px 0;color:#c9e2dd}
    #saigon-mobile-entry button {display:block;margin:15px auto 0;min-height:48px;
      border:0;border-radius:14px;padding:12px 24px;background:#8de8c5;color:#123630;
      font:700 17px system-ui;cursor:pointer;touch-action:manipulation}
    #saigon-mobile-entry button.secondary {background:none;color:#bfe1d9;border:1px solid #5e8d85;font-size:14px}
    #saigon-mobile-entry button[hidden] {display:none}
    #saigon-mobile-entry .tag {font-size:12px;letter-spacing:.14em;color:#91dcc6;font-weight:750}
  `;
  document.head.append(style);
  const sheet = document.createElement('section');
  sheet.id = 'saigon-mobile-entry';
  sheet.setAttribute('aria-label','Bắt đầu chơi trên điện thoại');
  sheet.innerHTML = '<div class="entry-card"><div class="tag">PROJECT SAIGON • BẾN THÀNH</div><h1 id="saigon-entry-title">Chơi màn hình ngang</h1><p id="saigon-entry-note">Chạm bắt đầu để bật chế độ ngang và toàn màn hình nếu trình duyệt hỗ trợ.</p><button id="saigon-enter">Bắt đầu chơi</button><button id="saigon-portrait" class="secondary" hidden>Tiếp tục ở màn hình dọc</button></div>';
  document.body.append(sheet);
  const start=sheet.querySelector('#saigon-enter'), fallback=sheet.querySelector('#saigon-portrait');
  const note=sheet.querySelector('#saigon-entry-note'), title=sheet.querySelector('#saigon-entry-title');
  function refresh() {
    if (entered && (!portrait() || portraitAllowed)) {
      sheet.hidden=true;
      return;
    }
    sheet.hidden=false;
    if (entered && portrait()) {
      title.textContent='Xoay ngang điện thoại';
      note.textContent='Trình duyệt này chưa cho phép tự khóa hướng. Tắt khóa xoay của máy rồi xoay ngang để có góc chơi rộng hơn.';
      start.textContent='Thử xoay ngang';
      fallback.hidden=false;
    }
  }
  async function enter() {
    if (busy) return;
    busy=true;
    entered=true;
    // Must be invoked directly from the tap; fullscreen is gated by user activation.
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen({navigationUI:'hide'});
      }
    } catch (_) {}
    const locked=await tryLock();
    console.info('SAIGON_ORIENTATION',locked?'landscape-locked':(portrait()?'manual-rotate':'landscape-current'));
    busy=false;
    refresh();
  }
  start.addEventListener('click',enter);
  fallback.addEventListener('click',()=>{portraitAllowed=true;refresh()});
  addEventListener('resize',refresh,{passive:true});
  screen.orientation?.addEventListener?.('change',refresh);
  if(document.fullscreenElement)tryLock();
  refresh();
})();
