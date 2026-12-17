// Small line drawings for the control strip and printable palettes.
const paths = {
  adjust: 'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 3v6h4V3h-4zm6 6v6h4V9h-4zm-6 6v6h4v-6h-4z',
  pen: 'M14 4l6 6M3 21l3-12 8-5 6 6-5 8zM3 21l7-7m5-11 2-2 6 6-2 2M13 12a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 1 1 3.2 0',
  close: 'M5 5l14 14M5 19 19 5',
  undo: 'M9 5 3 11l6 6M4 11h11a6 6 0 0 1 6 6v1',
  redo: 'M15 5l6 6-6 6m5-6H9a6 6 0 0 0-6 6v1',
  reset: 'M4 9a8.4 8.4 0 1 1-.1 6M4 3v6h6',
  photo:
    'M3 6h5l2-3h4l2 3h5q1 0 1 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 1-2z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0z',
  down: 'M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5',
  up: 'M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5',
}
export function icon(name) {
  return (
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[name] +
    '"/></svg>'
  )
}
export function horizon(id, s, i) {
  const sky = id + '-sky',
    x = [22, 57, 33, 52, 21][i]
  const sun =
    i === 3
      ? '<path d="M59 7a10 10 0 1 0 6 16A11 11 0 0 1 59 7" fill="#ffedbb"/><path d="M17 6v6m-3-3h6M33 15v4m-2-2h4M70 5v4m-2-2h4" stroke="#fffbd8"/>'
      : '<circle cy="' +
        [16, 18, 24, 0, 19][i] +
        '" cx="' +
        x +
        '" r="' +
        [9, 11, 18, 0, 12][i] +
        '" fill="' +
        (i === 2 ? '#ffe892' : '#fff7d9') +
        '"/>'
  const peak = [
    'M-3 34 15 31 30 36 49 22 56 20 64 25 76 25 84 31',
    'M-3 24 8 24 14 17 27 17 32 22 36 32 65 36 90 26',
    'M-3 32 18 28 36 39 54 30 72 29 83 26',
    'M-3 29 18 32 40 25 46 28 66 36 82 33',
    'M-3 29Q10 21 25 30T53 33Q70 18 85 26',
  ][i]
  const building = [
    'M10 42V28h3v-8h3v8h4v4h8v9 M12 38v-6a2 2 0 0 1 4 0v6m4 0v-2a2 2 0 0 1 4 0v3',
    'M41 42V27l12-3v17m0-17 8 3v12M44 34v-4l4-1v4zM40 39l12-3',
    'M47 40V27h4v-7h4v7h10v-7h4v7h4v11m-18 0v-5a5 5 0 1 1 10 0v5',
    'M10 39V27h2a10 10 0 0 1 20 0h2v10m-25-9h26M22 17v-5m-4 26v-4a3 3 0 0 1 6 0v4',
    'M49 42Q38 33 49 22C34 24 30 17 31 14L43 17Q41 8 48 5Q55 9 54 17L65 13Q64 23 49 22Q41 32 49 42M44 33Q33 34 32 26Q42 26 44 33M46 30Q49 22 60 25Q55 32 46 30',
  ][i]
  return `<svg class="picture" viewBox="0 0 80 48" preserveAspectRatio="xMidYMid slice" aria-hidden="true" stroke="${s.ink}" stroke-width=".85" stroke-linejoin="round">
  <defs><linearGradient id="${sky}" x1="0" x2="0" y2="1"><stop stop-color="${s.sky}"/><stop offset=".85" stop-color="${s.horizon}"/></linearGradient></defs>
  <rect width="80" height="48" fill="url(#${sky})"/>${sun}
  <path d="M4 12q8-3 12-2l5 1 8 1q-8 2-25 0M43 16l5-2 19 1-15 2z" fill="${s.paper}" stroke-width=".48"/>
  <path d="${peak}V50H-3Z" fill="${s.shadow}"/>
  <path d="M0 34l19-2 16 3 24 2 21-5v17H0Z" fill="${s.horizon}"/>
  <path d="${building}" fill="${s.light}"/>
  <path d="M-2 36q16-1 34 4t49-3v14H-2Z" fill="${s.shadow}"/>
  <path d="M0 39l23 1M0 42l33 1m-18 1 36 1m5-1 24-4m-16 5 17-3" stroke-width=".6"/></svg>`
}
