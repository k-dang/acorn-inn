{
  const board = $('#board'), page = $('#meadowPage'), viewer = $('#meadowViewer');
  const boardTitle = document.title;
  function showPage() {
    const meadow = location.hash === '#strawberry-meadow';
    if (board.hidden === meadow) return;
    $('#worldList').hidePopover();
    for (const dialog of all('dialog[open]')) dialog.close();
    board.hidden = meadow;
    page.hidden = !meadow;
    document.title = meadow ? 'Strawberry Meadow · The Little Acorn Inn' : boardTitle;
    (meadow ? $('#meadowTitle') : $('#worlds')).focus({ preventScroll: true });
    if (meadow) highlightChapter();
  }

  const sections = all('.story section'), menu = $('#chapters'), select = $('.contents select');
  sections.forEach((section, index) => {
    const title = section.querySelector('h2').textContent;
    const chapter = document.createElement('button');
    const number = document.createElement('span');
    number.textContent = index > 0 && index <= 7 ? '0' + index : '✦';
    chapter.append(number, title);
    chapter.onclick = () => section.scrollIntoView();
    menu.append(chapter);
    select.add(new Option(title));
  });
  select.onchange = () => sections[select.selectedIndex].scrollIntoView();
  function highlightChapter() {
    const top = page.scrollTop + parseFloat(getComputedStyle(page).scrollPaddingTop) + 8;
    const current = Math.max(0, sections.findLastIndex(section => section.offsetTop <= top));
    const button = menu.children[current];
    if (button.hasAttribute('aria-current')) return;
    menu.querySelector('[aria-current]')?.removeAttribute('aria-current');
    button.setAttribute('aria-current', 'location');
    select.selectedIndex = current;
  }
  page.addEventListener('scroll', highlightChapter);
  new ResizeObserver(highlightChapter).observe($('.story'));

  const pictures = all('.story button'), photo = viewer.querySelector('img');
  const frame = viewer.querySelector('figure'), size = frame.querySelector('button');
  let current = 0;
  function showPhoto(index) {
    current = (index + pictures.length) % pictures.length;
    const item = pictures[current];
    size.setAttribute('aria-pressed', 'false');
    photo.src = item.querySelector('img').src;
    photo.alt = item.textContent;
    viewer.querySelector('small').textContent = (current + 1) + ' / ' + pictures.length;
    $('#photoTitle').textContent = item.textContent;
    if (!viewer.open) viewer.showModal();
  }
  pictures.forEach((item, index) => {
    item.setAttribute('aria-haspopup', 'dialog');
    item.onclick = () => showPhoto(index);
  });
  for (const cover of all('.comparison button')) {
    const item = document.getElementById(cover.dataset.photo);
    cover.querySelector('img').src = item.querySelector('img').src;
    cover.setAttribute('aria-haspopup', 'dialog');
    cover.onclick = () => showPhoto(pictures.indexOf(item));
  }
  const [close, previous, next] = viewer.querySelectorAll('.round');
  close.onclick = () => viewer.close();
  previous.onclick = () => showPhoto(current - 1);
  next.onclick = () => showPhoto(current + 1);
  viewer.onclick = e => { if (e.target === viewer || e.target === frame) viewer.close() };
  size.onclick = () => {
    size.setAttribute('aria-pressed', String(size.getAttribute('aria-pressed') !== 'true'));
    frame.scrollLeft = (frame.scrollWidth - frame.clientWidth) / 2;
    frame.scrollTop = (frame.scrollHeight - frame.clientHeight) / 2;
  };
  viewer.onkeydown = e => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowLeft') previous.click();
    if (e.key === 'ArrowRight') next.click();
  };
  swipePhotos(photo, step => {
    if (size.getAttribute('aria-pressed') !== 'true') showPhoto(current + step);
  });
  window.addEventListener('hashchange', showPage);
  showPage();
}
