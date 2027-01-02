/* Adapted from m90/ncs-color at 3203676d9501fe2e26664832c85c3ac7bf6bc836.
MIT License

Copyright (c) 2014 Frederik Ring

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
(function(){
  'use strict';
  const FC = window.FC = window.FC || {};
  var ncsRe = /^(?:NCS|NCS\sS)\s(\d{2})(\d{2})-(N|R|G|B|Y)(\d{2})?(R|G|B|Y)?$/

  function convert (ncs) {
    ncs = ncs.trim().toUpperCase().match(ncsRe)

    if (ncs === null) return false

    var Sn = parseInt(ncs[1], 10)
    var Cn = parseInt(ncs[2], 10)
    var C1 = ncs[3]
    var N = parseInt(ncs[4], 10) || 0

    if (C1 !== 'N') {
      var S = (1.05 * Sn - 5.25)
      var C = Cn
      var Ra
      var x1
      var Ba
      var x2
      var x3
      var x5
      var Ga
      var x6
      var x7
      var x8
      var Rc
      var Gc
      var Bc
      var top
      var ss

      // extract red
      if (C1 === 'Y' && N <= 60) {
        Ra = 1
      } else if ((C1 === 'Y' && N > 60) || (C1 === 'R' && N <= 80)) {
        if (C1 === 'Y') {
          x1 = N - 60
        } else {
          x1 = N + 40
        }
        Ra = ((Math.sqrt(14884 - Math.pow(x1, 2))) - 22) / 100
      } else if ((C1 === 'R' && N > 80) || (C1 === 'B')) {
        Ra = 0
      } else if (C1 === 'G') {
        x1 = (N - 170)
        Ra = ((Math.sqrt(33800 - Math.pow(x1, 2))) - 70) / 100
      }

      // extract blue
      if (C1 === 'Y' && N <= 80) {
        Ba = 0
      } else if ((C1 === 'Y' && N > 80) || (C1 === 'R' && N <= 60)) {
        if (C1 === 'Y') {
          x2 = (N - 80) + 20.5
        } else {
          x2 = (N + 20) + 20.5
        }
        Ba = (104 - (Math.sqrt(11236 - Math.pow(x2, 2)))) / 100
      } else if ((C1 === 'R' && N > 60) || (C1 === 'B' && N <= 80)) {
        if (C1 === 'R') {
          x3 = (N - 60) - 60
        } else {
          x3 = (N + 40) - 60
        }
        Ba = ((Math.sqrt(10000 - Math.pow(x3, 2))) - 10) / 100
      } else if ((C1 === 'B' && N > 80) || (C1 === 'G' && N <= 40)) {
        if (C1 === 'B') {
          x5 = (N - 80) - 131
        } else {
          x5 = (N + 20) - 131
        }
        Ba = (122 - (Math.sqrt(19881 - Math.pow(x5, 2)))) / 100
      } else if (C1 === 'G' && N > 40) {
        Ba = 0
      }

      // exctract green
      if (C1 === 'Y') {
        Ga = (85 - 17 / 20 * N) / 100
      } else if (C1 === 'R' && N <= 60) {
        Ga = 0
      } else if (C1 === 'R' && N > 60) {
        x6 = (N - 60) + 35
        Ga = (67.5 - (Math.sqrt(5776 - Math.pow(x6, 2)))) / 100
      } else if (C1 === 'B' && N <= 60) {
        x8 = (1 * N - 68.5)
        Ga = (6.5 + (Math.sqrt(7044.5 - Math.pow(x8, 2)))) / 100
      } else if ((C1 === 'B' && N > 60) || (C1 === 'G' && N <= 60)) {
        Ga = 0.9
      } else if (C1 === 'G' && N > 60) {
        x7 = (N - 60)
        Ga = (90 - (1 / 8 * x7)) / 100
      }

      // extract saturation
      x2 = (Ra + Ga + Ba) / 3
      Rc = ((x2 - Ra) * (100 - C) / 100) + Ra
      Gc = ((x2 - Ga) * (100 - C) / 100) + Ga
      Bc = ((x2 - Ba) * (100 - C) / 100) + Ba

      // extract blackness
      top = Math.max(Rc, Gc, Bc)

      ss = 1 / top

      return {
        R: parseInt((Rc * ss * (100 - S) / 100) * 255, 10),
        G: parseInt((Gc * ss * (100 - S) / 100) * 255, 10),
        B: parseInt((Bc * ss * (100 - S) / 100) * 255, 10)
      }
    } else {
      var v = parseInt((1 - Sn / 100) * 255, 10)
      return {
        R: v,
        G: v,
        B: v
      }
    }
  }


  // Syntax and adjacent hue pairs only. No official swatch catalogue.
  FC.lacquerNcs = value => {
    const m = /^(?:NCS)?S?(\d{2})(\d{2})-?([NYRBG])(?:(\d{2})([YRBG]))?$/.exec(
      String(value).toUpperCase().replace(/\s/g,''));
    if(!m || Number(m[1])+Number(m[2])>100) return null;
    const [,black,chroma,start,amount,end] = m;
    if((start==='N') !== (chroma==='00')) return null;
    if(end && ({Y:'R',R:'B',B:'G',G:'Y'})[start]!==end) return null;
    const rgb = convert('NCS S '+black+chroma+'-'+start+(end ? amount+end : ''));
    return [rgb.R,rgb.G,rgb.B].map(n=>Math.max(0,Math.min(255,n)));
  };
})();
