import { selectActivePhone, resetFlow } from '../../state.js';

let $safeAreaProbe = null;
let fabPos = { customized: false, side: 'right', topRatio: 0.72 };

function getSafeAreaInsets() {
  if (!$safeAreaProbe) {
    $safeAreaProbe = document.createElement('div');
    $safeAreaProbe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);';
    document.body.appendChild($safeAreaProbe);
  }
  const cs = getComputedStyle($safeAreaProbe);
  return {
    top: parseFloat(cs.paddingTop) || 0,
    right: parseFloat(cs.paddingRight) || 0,
    bottom: parseFloat(cs.paddingBottom) || 0,
    left: parseFloat(cs.paddingLeft) || 0
  };
}

export function getFabBounds($mobileFab) {
  const fabW = $mobileFab.offsetWidth || 44;
  const fabH = $mobileFab.offsetHeight || 44;
  const insets = getSafeAreaInsets();
  const minX = 14 + insets.left;
  const maxX = Math.max(minX, window.innerWidth - fabW - 14 - insets.right);
  const minY = 64 + insets.top;
  const maxY = Math.max(minY, window.innerHeight - fabH - Math.max(88, 76 + insets.bottom));
  return { fabW, fabH, minX, maxX, minY, maxY };
}

export function clampFabPosition($mobileFab) {
  if (!fabPos.customized) {
    $mobileFab.style.left = '';
    $mobileFab.style.top = '';
    $mobileFab.style.right = '';
    $mobileFab.style.bottom = '';
    return;
  }
  const { minX, maxX, minY, maxY } = getFabBounds($mobileFab);
  const left = fabPos.side === 'left' ? minX : maxX;
  const top = Math.max(minY, Math.min(maxY, fabPos.topRatio * window.innerHeight));
  $mobileFab.style.right = 'auto';
  $mobileFab.style.bottom = 'auto';
  $mobileFab.style.left = `${left}px`;
  $mobileFab.style.top = `${top}px`;
}

export function closeMobileSheet($mobileSheet) {
  $mobileSheet.classList.add('hidden');
}

export function initMobileFab({ $mobileFab, $mobileSheet, $msCust, $msMerch, $msReset }) {
  $mobileSheet.addEventListener('click', (e) => {
    if (e.target === $mobileSheet) {
      closeMobileSheet($mobileSheet);
    }
  });
  $msCust.addEventListener('click', () => {
    closeMobileSheet($mobileSheet);
    selectActivePhone('customer');
  });
  $msMerch.addEventListener('click', () => {
    closeMobileSheet($mobileSheet);
    selectActivePhone('merchant');
  });
  $msReset.addEventListener('click', () => {
    closeMobileSheet($mobileSheet);
    resetFlow();
  });

  let dragging = false;
  let moved = false;
  let startX = 0;
  let startY = 0;
  let origLeft = 0;
  let origTop = 0;

  $mobileFab.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragging = true;
    moved = false;
    $mobileFab.setPointerCapture(e.pointerId);
    const rect = $mobileFab.getBoundingClientRect();
    startX = e.clientX;
    startY = e.clientY;
    origLeft = rect.left;
    origTop = rect.top;
    $mobileFab.classList.remove('snapping');
    $mobileFab.classList.add('dragging');
  });

  $mobileFab.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.hypot(dx, dy) > 6) {
      if (!moved) {
        moved = true;
        $mobileFab.style.right = 'auto';
        $mobileFab.style.bottom = 'auto';
        $mobileFab.style.left = `${origLeft}px`;
        $mobileFab.style.top = `${origTop}px`;
      }
    }
    if (!moved) return;
    const { minX, maxX, minY, maxY } = getFabBounds($mobileFab);
    const nx = Math.max(minX, Math.min(maxX, origLeft + dx));
    const ny = Math.max(minY, Math.min(maxY, origTop + dy));
    $mobileFab.style.left = `${nx}px`;
    $mobileFab.style.top = `${ny}px`;
  });

  function finishDrag(e) {
    if (!dragging) return;
    dragging = false;
    $mobileFab.classList.remove('dragging');
    if (e && $mobileFab.hasPointerCapture && $mobileFab.hasPointerCapture(e.pointerId)) {
      $mobileFab.releasePointerCapture(e.pointerId);
    }

    if (moved) {
      const { fabW, minX, maxX } = getFabBounds($mobileFab);
      const curLeft = parseFloat($mobileFab.style.left) || 0;
      const curTop = parseFloat($mobileFab.style.top) || 0;
      const side = (curLeft + fabW / 2 < window.innerWidth / 2) ? 'left' : 'right';
      const snapLeft = side === 'left' ? minX : maxX;
      fabPos = {
        customized: true,
        side,
        topRatio: curTop / Math.max(1, window.innerHeight)
      };
      $mobileFab.classList.add('snapping');
      $mobileFab.style.left = `${snapLeft}px`;
      setTimeout(() => $mobileFab.classList.remove('snapping'), 220);
    } else {
      $mobileSheet.classList.toggle('hidden');
    }
  }

  $mobileFab.addEventListener('pointerup', finishDrag);
  $mobileFab.addEventListener('pointercancel', finishDrag);
}
