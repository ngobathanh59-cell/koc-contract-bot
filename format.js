// format.js - dinh dang so, ngay, doc so thanh chu tieng Viet
function formatNumber(n) {
  if (n === null || n === undefined || n === '' || isNaN(Number(n))) return '';
  return Number(n).toLocaleString('en-US');
}
function formatPercent(v) {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'string') { const s = v.trim(); return s.endsWith('%') ? s : s + '%'; }
  let num = Number(v);
  if (isNaN(num)) return String(v);
  if (num > 0 && num <= 1) num = num * 100;
  num = Math.round(num * 100) / 100;
  return num + '%';
}
function formatDateSlash(v) {
  const d = toDate(v);
  if (!d) return '';
  return pad(d.getUTCDate()) + '/' + pad(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear();
}
function formatDateVN(d) {
  return 'ngày ' + pad(d.getUTCDate()) + ' tháng ' + pad(d.getUTCMonth() + 1) + ' năm ' + d.getUTCFullYear();
}
function formatDateDash(d) {
  return pad(d.getUTCDate()) + '-' + pad(d.getUTCMonth() + 1) + '-' + d.getUTCFullYear();
}
function nowVN() { return new Date(Date.now() + 7 * 3600 * 1000); }
function toDate(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return new Date(v);
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}
function pad(n) { return String(n).padStart(2, '0'); }
const CHU_SO = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
function docBaSo(tram, chuc, donvi, full) {
  let s = '';
  if (full || tram > 0) s += CHU_SO[tram] + ' trăm';
  if (chuc > 1) {
    s += (s ? ' ' : '') + CHU_SO[chuc] + ' mươi';
    if (donvi === 1) s += ' mốt';
    else if (donvi === 4) s += ' tư';
    else if (donvi === 5) s += ' lăm';
    else if (donvi > 0) s += ' ' + CHU_SO[donvi];
  } else if (chuc === 1) {
    s += (s ? ' ' : '') + 'mười';
    if (donvi === 5) s += ' lăm';
    else if (donvi > 0) s += ' ' + CHU_SO[donvi];
  } else {
    if (donvi > 0) {
      if (s) s += ' lẻ ' + (donvi === 5 ? 'năm' : CHU_SO[donvi]);
      else s += CHU_SO[donvi];
    } else if (!s) { s = ''; }
  }
  return s;
}
function numberToVietnameseWords(n) {
  n = Math.round(Number(n));
  if (isNaN(n)) return '';
  if (n === 0) return 'Không đồng';
  const donViLon = ['', ' nghìn', ' triệu', ' tỷ', ' nghìn tỷ'];
  const groups = [];
  while (n > 0) { groups.push(n % 1000); n = Math.floor(n / 1000); }
  let s = '';
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (g === 0) continue;
    const tram = Math.floor(g / 100);
    const chuc = Math.floor((g % 100) / 10);
    const donvi = g % 10;
    const full = i !== groups.length - 1;
    const phan = docBaSo(tram, chuc, donvi, full);
    if (phan) s += (s ? ' ' : '') + phan + donViLon[i];
  }
  s = s.trim();
  s = s.charAt(0).toUpperCase() + s.slice(1);
  return s + ' đồng';
}
module.exports = { formatNumber, formatPercent, formatDateSlash, formatDateVN, formatDateDash, nowVN, numberToVietnameseWords };
