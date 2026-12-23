(function(){
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  root.FC = root.FC || {};

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const ICONS = {
    backup: [
      'M5 3.5h11.2L19 6.3v14.2H5z',
      'M8 3.5v6h7.5v-6',
      'M8 20.5v-7h8v7',
      'M10.2 16.2h3.6',
    ],
    settings: [
      'M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6z',
      'M19.2 13.2c.1-.4.1-.8.1-1.2s0-.8-.1-1.2l2-1.5-2-3.5-2.4 1a8.5 8.5 0 0 0-2.1-1.2L14.4 3h-4.8l-.4 2.6a8.5 8.5 0 0 0-2.1 1.2l-2.4-1-2 3.5 2 1.5c-.1.4-.1.8-.1 1.2s0 .8.1 1.2l-2 1.5 2 3.5 2.4-1a8.5 8.5 0 0 0 2.1 1.2l.4 2.6h4.8l.4-2.6a8.5 8.5 0 0 0 2.1-1.2l2.4 1 2-3.5z',
    ],
    tests: [
      'M8 4.5h8',
      'M9.5 4.5v5.2l-4.8 7.4c-.9 1.4.1 3.4 1.8 3.4h11c1.7 0 2.7-2 1.8-3.4l-4.8-7.4V4.5',
      'M7.2 15.2h9.6',
      'M10 18.2l1.4 1.4 3.1-3.3',
    ],
    people:['M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2M12.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM16 4.4a3.5 3.5 0 0 1 0 6.4M17 13.5a5 5 0 0 1 4 5V20'],
    chart:['M3 4v17h18M7 17v-4m6 4V9m6 8v-6M6 9l6-5 5 2 4-4'],
    databaseBackup:['M3 6c0-4 17-4 17 0S3 10 3 6Zm0 0v12c0 2 4 3 8 3M3 12c0 2 4 3 7 3M20 6v4M14 16a4 4 0 1 1 1 4M14 13v3h3'],
    building:['M3 21h18M5 21V5h9v16M14 9h5v12M8 8h3m-3 4h3m-3 4h3'],
    wallet:['M19 8V5H6a3 3 0 0 0 0 6h14v9H6a3 3 0 0 1-3-3V8M20 14h-5a1 1 0 0 0 0 3h5'],
    clock:['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2'],
    kitchen:['M2 3h20v7H2zM9 3v7m6-7v7M2 14h20v7H2zM9 14v7m6-7v7M4 7h2m12 10h2M4 17h2'],
    box:['M3 7l9-4 9 4v10l-9 4-9-4V7Zm0 0 9 4 9-4m-9 4v10'],
    layers:['m3 8 9-5 9 5-9 5-9-5Zm0 4 9 5 9-5m-18 4 9 5 9-5'],
    calculator:['M5 3h14v18H5zM8 6h8v4H8zM8 14h1m6 0h1m-8 3h1m6 0h1'],
    shield:['M12 3 4 6v5c0 4 3 7 8 10 5-3 8-6 8-10V6l-8-3Zm-4 9 3 3 5-6'],
    activity:['M3 12h4l3-7 4 14 3-7h4'],
    layout:['M3 4h18v16H3zM3 9h18M9 9v11'],
    wrench:['M15 5a5 5 0 0 0-5.8 6.8L4 17a2.1 2.1 0 0 0 3 3l5.2-5.2A5 5 0 0 0 19 9l-3 3-3-3 2-4Z'],
    trend:['m3 17 6-6 4 4 8-8m-6 0h6v6'],
    package:['M4 6 6 3h12l2 3v15H4zM4 6h16M9 10h6v5H9z'],
    truck:['M2 5h12v12H2zM14 9h5l3 4v4h-8M6 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm12 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z'],
  };

  function create(name, className){
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('class', className || 'app-ui-icon');
    (ICONS[name] || []).forEach((pathData)=>{
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', pathData);
      svg.appendChild(path);
    });
    return svg;
  }

  root.FC.appIcons = { create, names:Object.freeze(Object.keys(ICONS)) };
})();
