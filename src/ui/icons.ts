const paths = {
  phone: 'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2M10 18h4M11 5h2',
  menu: 'M3 6h18M3 12h18M3 18h18',
  box: 'M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5M12 12v10M8 4.5l9 5v4',
  close: 'M5 5l14 14M5 19L19 5',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1 1m14 14 1 1M4 20l1-1M19 5l1-1',
  cloudy: 'M7 19h10a4.5 4.5 0 0 0 .8-8.9A6.5 6.5 0 0 0 5.4 11.6 3.8 3.8 0 0 0 7 19',
  rain: 'M7 15h10a4 4 0 0 0 .7-7.9A6 6 0 0 0 6.2 8.4 3.4 3.4 0 0 0 7 15M8 18l-1 3m6-3-1 3m6-3-1 3',
  moon: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5',
  star: 'M12 2.5l2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.4-6 3.4 1.3-6.7-5-4.6 6.8-.8Z',
  check: 'M3 13l6 6L21 5',
  bike: 'M8 16a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M23 16a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M5 16l4-7h8l-5 7H5M12 16L8 6H6m14 10L16 4h3',
  motorbike: 'M7 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M23 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M2 10h7q5-6 8 0l-4 7H9l-3-7M20 17L15 5h-3M17 8h3',
}
export function icon(name: keyof typeof paths) {
  return `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[name]}"/></svg>`
}
