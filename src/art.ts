const icons: Record<string, string> = {
  home: 'M4 5h16v14H4z M4 10h16 M9 10v9',
  bag: 'M4 20V9a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v11H4z M9 4V2h6v2 M7 19v-7h10v7 M9 8h6',
  crate: 'M3 7l9-5 9 5v11l-9 4-9-4z M3 7l9 5 9-5 M12 12v10 M7 4.8l9 5v4',
  book: 'M12 6Q6 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15 M5 9l4 .7 M15 9.7l4-.7',
  pin: 'M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13z M15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-2q0-6 8-6t8 6v2z',
  coin: 'M12 2l9 5v10l-9 5-9-5V7z M9 9h6l-6 6h6',
  settings: 'M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11 M8 4h4v4H8z M13 10h4v4h-4z M6 16h4v4H6z',
  full: 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  map: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3z M9 2v17m6-14v17',
  back: 'M10 4l-8 8 8 8 M2 12h20',
  close: 'M4 4l16 16M20 4L4 20',
  keys: 'M2 5h20v14H2z M6 9h.1m4 0h.1m4 0h.1m4 0h.1 M6 12h.1m4 0h.1m4 0h.1m4 0h.1 M8 15h8',
  arrow: 'M4 4l8 8-8 8 M12 4l8 8-8 8',
  enter: 'M21 5v10H4m5-5-5 5 5 5',
  compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M16 7l-2 7-6 3 2-7z',
  inspect: 'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M16 16l6 6',
  lock: 'M5 10h14v11H5z M8 10V6a4 4 0 0 1 8 0v4 M12 14v3',
}
export const icon = (id: string) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[id]}"/></svg>`
export const logo = `<svg viewBox="0 0 60 52" fill="currentColor"><path d="M0 3h55L29 38h-13L36 12H7zM2 17h25l-6 8h-9zM58 11L45 40h-9zM14 42h30l-14 9z"/></svg>`

// Miniature vector illustrations in a 64 x 64 viewBox.
const drawings: Record<string, string> = {
  card: '<rect x="4" y="14" width="56" height="36" rx="5"/><path d="M5 21h54v7H5zM11 34h14v10H11zm21 1h18m-18 5h11" fill="#354354"/>',
  tape: '<ellipse cx="32" cy="38" rx="25" ry="18" fill="#172127"/><ellipse cx="32" cy="26" rx="25" ry="18"/><ellipse cx="32" cy="26" rx="13" ry="9" fill="#39414c"/>',
  coffee:
    '<rect x="17" y="6" width="30" height="52" rx="6"/><path d="M17 15h30v35H17z" fill="#873825"/><path d="M33 22l-9 12h7l-2 9 11-14h-7z" fill="#ffdf92"/>',
  book: '<rect x="12" y="9" width="41" height="49" rx="2"/><path d="M11 5h41v48H11z" fill="#946b40"/><path d="M16 5v48M23 17h23v12H23z"/>',
  mouse:
    '<rect x="16" y="10" width="32" height="47" rx="16"/><path d="M32 1v29M17 30h30M30 18h4v7h-4z" fill="#242c31"/>',
  usb: '<path d="M22 20V3h20v17zM17 18h30v40H17z"/><path d="M28 8v5m8-5v5M21 23h22v27H21z" fill="#263034"/><path d="M29 27h6v4h-6z" fill="#93edff"/>',
  ram: '<path d="M2 23h60v21H2z" fill="#27856c"/><path d="M6 26h9v12H6zm14 0h9v12h-9zm14 0h9v12h-9zm14 0h9v12h-9z" fill="#21232a"/><path d="M4 43h56" stroke="#efb449" stroke-width="4"/>',
  key: '<circle cx="32" cy="16" r="13"/><circle cx="32" cy="14" r="6" fill="#283a48"/><path d="M28 28v32h12v-7h-5v-5h7v-5h-7V28z"/>',
  drive:
    '<rect x="12" y="5" width="40" height="54" rx="6" fill="#26323e"/><path d="M15 9h34v38H15z"/><circle cx="32" cy="27" r="14"/><circle cx="32" cy="27" r="5" fill="#44515a"/><path d="M17 53h7" stroke="#86ffc3"/>',
  keyboard:
    '<rect x="1" y="17" width="62" height="31" rx="3" fill="#202b34"/>' +
    Array.from(
      { length: 24 },
      (_, i) => `<rect x="${5 + (i % 8) * 7}" y="${21 + Math.floor(i / 8) * 6}" width="6" height="5"/>`,
    ).join('') +
    '<path d="M15 41h32v4H15z"/>',
  chip: '<path d="M8 8h48v48H8z" fill="#196151"/><path d="M14 14h36v36H14z"/><path d="M19 23h20m-20 5h13m-13 6h23" stroke="#777"/>',
  lens: '<path d="M11 19h42v27a21 13 0 0 1-42 0z" fill="#283441"/><ellipse cx="32" cy="19" rx="21" ry="14"/><ellipse cx="32" cy="19" rx="16" ry="11" fill="#23254c"/><ellipse cx="36" cy="16" rx="6" ry="4" fill="#c9a0ff"/>',
  pad: '<rect x="11" y="3" width="42" height="58" rx="4" fill="#252833"/><path d="M15 7h34v46H15zM20 17h22m-22 5h20m-20 6h14m-14 5h20m-20 5h19"/>',
  scope:
    '<rect x="2" y="12" width="60" height="42" rx="5"/><path d="M6 17h38v32H6z" fill="#183345"/><path d="M8 33h7l5-11 7 21 5-10h10" stroke="#64ffe0" fill="none"/><circle cx="53" cy="26" r="5"/><circle cx="53" cy="41" r="5"/>',
  board:
    '<path d="M4 9h56v46H4z" fill="#375092"/><path d="M4 14h13v16H4zm0 22h13v12H4zm22-14h20v20H26zM23 13h31m-31 36h31"/>',
  medal:
    '<path d="M10 3h15l18 30H25z" fill="#cb6240"/><path d="M38 3h15L36 33H22z" fill="#a13532"/><circle cx="32" cy="40" r="19"/><path d="M32 27l4 9 10 1-8 6 2 10-8-6-8 6 2-10-8-6 10-1z" fill="#ffcb4c"/>',
  gpu: '<path d="M2 17h60v30H2zM3 12v40m10-4h37"/><circle cx="19" cy="32" r="13" fill="#1f2830"/><circle cx="46" cy="32" r="13" fill="#1f2830"/><circle cx="19" cy="32" r="5"/><circle cx="46" cy="32" r="5"/>',
  pen: '<path d="M26 2h12v46l-6 14-6-14z" fill="#172122"/><path d="M25 4h14v20H25zm1 42h12l-6 15zM30 7v14"/>',
  cube: '<path d="M32 3l27 15v30L32 62 5 48V18z" fill="#85d2e8"/><path d="M32 32L5 18v30l27 14z" fill="#6442be"/><path d="M32 32l27-14v30L32 62z" fill="#ed8bad"/>',
  core: '<path d="M6 6h52v52H6z" fill="#853445"/><path d="M11 11h42v42H11z"/><path d="M15 32l17-17 17 17-17 17z" fill="#fc2445"/><circle cx="32" cy="32" r="8" fill="#fff2b4"/>',
  seal: '<rect x="8" y="35" width="48" height="23" rx="3" fill="#ac1629"/><path d="M9 34h46v7H9zM17 33Q30 24 21 11Q32 0 43 11Q34 24 47 33z" fill="#ff6250"/>',
  trophy:
    '<path d="M22 34Q4 30 5 11h13m24 23q18-4 17-23H46M14 5h36Q48 36 35 39v10l12 6v4H17v-4l12-6V39Q16 33 14 5z"/><path d="M32 9l10 12-10 12-10-12z" fill="#f23142"/>',
}
drawings.pi =
  '<rect x="2" y="10" width="60" height="44" rx="4" fill="#148249"/><path d="M6 13h40v4H6zm8 11h17v17H14zm23-1h8v10h-8zM49 13h14v11H49zm0 13h14v11H49zm-3 13h17v12H46zM8 49h7v6H8zm13 0h7v6h-7zm12 0h7v6h-7z"/><path d="M9 15h34" stroke="#edc04a" stroke-width="3" stroke-dasharray="2 1"/>'
drawings.radar =
  '<rect x="5" y="7" width="54" height="50" rx="6" fill="#20384a"/><path d="M9 11h46v30H9z" fill="#d6af5c"/><path d="M13 14v24m6-24v24m6-24v24m6-24v24m6-24v24m6-24v24m6-24v24" stroke="#815e27" stroke-width="3" stroke-dasharray="4 2"/><path d="M10 45h21v8H10zm32 0h10v8H42z"/>'
const paper =
  '<path d="M9 4h46v56H9z" fill="#fff9e0"/><path d="M22 13h20M15 20h34M15 28h30M15 36h34M15 44h18"/>'
drawings.leave = paper
drawings.approved =
  paper +
  '<circle cx="43" cy="43" r="12" fill="none" stroke="#c83030" stroke-width="3"/><path d="M43 35l6 13-13-8h14l-13 8z" fill="#c83030" stroke="none"/>'
export function art(id: string) {
  if (id === 'si' || id === 'hou')
    return '<img class="bronze" src="' + import.meta.env.BASE_URL + 'ding.png" alt="">'
  id = id.replace(/\d+$/, '')
  return `<svg viewBox="0 0 64 64" fill="url(#steel)" stroke="#172131" stroke-width="1.3" stroke-linejoin="round">${drawings[id] || drawings.card}</svg>`
}
export const defs =
  '<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="steel" x2="1" y2=".6"><stop stop-color="#eef2ff"/><stop offset=".35" stop-color="#a5b6c3"/><stop offset=".5" stop-color="#faf6df"/><stop offset="1" stop-color="#8495a2"/></linearGradient></defs></svg>'
