'use strict';

// Code 128 symbol widths alternate black bars and white spaces.
const code128Patterns = (
  '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 ' +
  '112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 ' +
  '311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 ' +
  '112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 ' +
  '313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 ' +
  '314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 ' +
  '122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 ' +
  '124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 ' +
  '114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'
).split(' ');

export function barcode128(code) {
  if (!/^PM-[0-9A-F]+$/.test(code)) throw new Error('Kuzatuv kodi yaroqsiz.');
  const start = 104;
  const symbols = Array.from(code, char => char.charCodeAt(0) - 32);
  const check = symbols.reduce((sum, value, index) => sum + value * (index + 1), start) % 103;
  let x = 10;
  const bars = [];
  for (const symbol of [start, ...symbols, check, 106]) {
    Array.from(code128Patterns[symbol], Number).forEach((width, index) => {
      if (index % 2 === 0) bars.push('<rect x="'+x+'" width="'+width+'" height="55"/>');
      x += width;
    });
  }
  return '<svg class="barcode" role="img" aria-label="Code 128: '+code+'" viewBox="0 0 '+(x + 10)+' 55" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="white"/><g fill="black">'+bars.join('')+'</g></svg>';
}
