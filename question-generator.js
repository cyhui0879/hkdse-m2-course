// HKDSE M2 數理研習室 - Procedural Question Generator (All 10 Units, HKEAA MS Format)
(function () {
  'use strict';

  // ---------- Random & Arithmetic Helpers ----------
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function gcd(a, b) {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y !== 0) {
      const t = x % y;
      x = y;
      y = t;
    }
    return x || 1;
  }

  // Format exact reduced fraction for LaTeX: sign, numerator, denominator
  function fracTex(num, den = 1) {
    if (den === 0) return '0';
    if (num === 0) return '0';
    const sign = (num < 0) !== (den < 0) ? '-' : '';
    const an = Math.abs(num);
    const ad = Math.abs(den);
    const g = gcd(an, ad);
    const n = an / g;
    const d = ad / g;
    if (d === 1) return `${sign}${n}`;
    return `${sign}\\frac{${n}}{${d}}`;
  }

  // Format term c * varTex in a sum (with leading + / - when not first)
  function termTex(c, varTex, isFirst = false) {
    if (c === 0) return '';
    const absC = Math.abs(c);
    const mag = absC === 1 && varTex ? varTex : `${absC}${varTex}`;
    if (isFirst) return c < 0 ? `-${mag}` : mag;
    return c < 0 ? ` - ${mag}` : ` + ${mag}`;
  }

  function constTermTex(c, isFirst = false) {
    if (c === 0) return isFirst ? '0' : '';
    if (isFirst) return String(c);
    return c < 0 ? ` - ${Math.abs(c)}` : ` + ${c}`;
  }

  // Wrap negative integer in parentheses when multiplying: e.g. (-2) vs 3
  function wrapNeg(n) {
    return n < 0 ? `(${n})` : `${n}`;
  }

  // Simplify sqrt(n) -> { out, rad, tex }
  function sqrtTex(n) {
    if (n === 0) return { out: 0, rad: 0, tex: '0' };
    let out = 1;
    let rad = n;
    for (let f = 2; f * f <= rad; f++) {
      while (rad % (f * f) === 0) {
        out *= f;
        rad /= f * f;
      }
    }
    if (rad === 1) return { out, rad: 1, tex: `${out}` };
    if (out === 1) return { out: 1, rad, tex: `\\sqrt{${rad}}` };
    return { out, rad, tex: `${out}\\sqrt{${rad}}` };
  }

  // Format 3D vector in i, j, k notation
  function vecTex(x, y, z) {
    const parts = [];
    if (x !== 0) parts.push(termTex(x, '\\mathbf{i}', parts.length === 0));
    if (y !== 0) parts.push(termTex(y, '\\mathbf{j}', parts.length === 0));
    if (z !== 0) parts.push(termTex(z, '\\mathbf{k}', parts.length === 0));
    return parts.length ? parts.join('') : '\\mathbf{0}';
  }

  // Build HKDSE-style 3-column Marking Scheme table
  function msTable(rows) {
    const body = rows.map(r => (
      `<tr><td>${r[0]}</td><td>${r[1] || ''}</td><td>${r[2] || ''}</td></tr>`
    )).join('');
    return `<table class="ms-table"><thead><tr><th>參考評分步驟 (Solution)</th><th>分數</th><th>DSE 評分備註</th></tr></thead><tbody>${body}</tbody></table>`;
  }

  function formatPolyFromTerms(terms) {
    let out = '';
    terms.forEach(([c, v]) => {
      if (c === 0) return;
      out += v ? termTex(c, v, out === '') : constTermTex(c, out === '');
    });
    return out || '0';
  }

  // =====================================================================
  // 10-UNIT HKDSE M2 PROCEDURAL TEMPLATES
  // =====================================================================
  const TEMPLATES = {
    pmi: [
      {
        key: 'pmi-poly',
        name: '多項式級數求和 + 分段和計算',
        ref: '參考 2018-Q06 / 2020-Q05 HKDSE',
        generate() {
          const c = pick([2, 3, 4, 5]);
          const p = pick([2, 3, 4]);
          const q = pick([3, 5, 7]);
          const a = randInt(25, 65);
          const b = a + randInt(40, 90);
          const sumN = n => (n * (n + 1) * (2 * n + 3 * c + 1)) / 6;
          const sb = sumN(b);
          const sa1 = sumN(a - 1);
          const diff = sb - sa1;
          const ansTex = fracTex(diff, p * q);
          const rhsC = 3 * c + 1;
          const rhs1 = 1 + c;
          const rhsTop = 2 + rhsC;
          const mPoly1 = 2 * c + 4 + 3 * (c + 1); // wait: expand 2m^2 + (rhsC + 6)m + 6(1+c)
          const midCoef = rhsC + 6;
          const endConst = 6 * (1 + c);
          const nextRhsC = rhsC + 2;

          return {
            section: 'A',
            sectionLabel: 'Section A 短題目',
            marks: 7,
            difficulty: '進階',
            ref: '參考 2018-Q06 / 2020-Q05 HKDSE',
            title: `數學歸納法證明級數 $\\sum_{k=1}^n k(k+${c})$ 與分段求和`,
            statement: `
              <p>(a) 利用數學歸納法，證明對於所有正整數 $n$，</p>
              <p>$$\\sum_{k=1}^n k(k+${c}) = \\frac{n(n+1)(2n+${rhsC})}{6} \\text{。}$$</p>
              <p>(b) 由此，求 $\\displaystyle \\sum_{k=${a}}^{${b}} \\left(\\frac{k}{${p}}\\right)\\left(\\frac{k+${c}}{${q}}\\right)$ 的值。（7 分）</p>
            `,
            hint: `<p>(a) 歸納步驟抽出公因式 $\\frac{m+1}{6}$ 後整理二次多項式並分解為 $(m+2)(2m+${nextRhsC})$；(b) 注意下標由 $k=${a}$ 開始，必須將總和寫成 $\\sum_{k=1}^{${b}} - \\sum_{k=1}^{${a - 1}}$。</p>`,
            solution: `
              <p><strong>(a)</strong> 當 $n = 1$ 時，左方 $= 1(1+${c}) = ${rhs1}$，右方 $= \\frac{1(2)(${rhsTop})}{6} = ${rhs1}$。故命題對 $n=1$ 成立。</p>
              <p>假設命題對某正整數 $m$ 成立，即 $\\displaystyle \\sum_{k=1}^m k(k+${c}) = \\frac{m(m+1)(2m+${rhsC})}{6}$。</p>
              <p>當 $n = m+1$ 時：<br>
              $\\begin{aligned}
              \\sum_{k=1}^{m+1} k(k+${c}) &= \\frac{m(m+1)(2m+${rhsC})}{6} + (m+1)(m+${c + 1}) \\\\
              &= \\frac{m+1}{6}\\left[2m^2 + ${rhsC}m + 6m + ${endConst}\\right] \\\\
              &= \\frac{m+1}{6}\\left(2m^2 + ${midCoef}m + ${endConst}\\right) \\\\
              &= \\frac{(m+1)(m+2)(2(m+1)+${rhsC})}{6}
              \\end{aligned}$<br>
              因此命題對 $n = m+1$ 成立。由數學歸納法原理，對所有正整數 $n$ 該等式成立。</p>
              <p><strong>(b)</strong> $\\displaystyle \\sum_{k=${a}}^{${b}} \\frac{k(k+${c})}{${p * q}} = \\frac{1}{${p * q}}\\left(\\sum_{k=1}^{${b}} k(k+${c}) - \\sum_{k=1}^{${a - 1}} k(k+${c})\\right) = \\frac{${sb} - ${sa1}}{${p * q}} = ${ansTex}$。</p>
            `,
            markingScheme: msTable([
              [`當 $n=1$ 時，左方 $= 1(${1 + c}) = ${rhs1}$，右方 $= \\frac{1\\cdot 2\\cdot ${rhsTop}}{6} = ${rhs1}$。<br>∴ 命題對 $n=1$ 成立。`, '1', '必須清楚驗證左右兩方'],
              [`假設對某正整數 $m$ 成立：$\\displaystyle \\sum_{k=1}^m k(k+${c}) = \\frac{m(m+1)(2m+${rhsC})}{6}$。`, '1M', '必須寫明「某正整數 $m$」'],
              [`當 $n=m+1$ 時：<br>$\\displaystyle \\sum_{k=1}^{m+1} k(k+${c}) = \\frac{m(m+1)(2m+${rhsC})}{6} + (m+1)(m+${c + 1})$<br>$\\displaystyle = \\frac{m+1}{6}\\left(2m^2 + ${midCoef}m + ${endConst}\\right) = \\frac{(m+1)(m+2)(2m+${nextRhsC})}{6}$`, '1M+1A', '1M 引用歸納假設；1A 正確因式分解'],
              ['由數學歸納法原理，命題對所有正整數 $n$ 成立。', '1', '完整總結句'],
              [`(b) 利用 (a) 計算 $\\sum_{k=1}^{${b}} k(k+${c}) = ${sb}$ 或 $\\sum_{k=1}^{${a - 1}} k(k+${c}) = ${sa1}$。<br>$\\displaystyle \\sum_{k=${a}}^{${b}} \\frac{k(k+${c})}{${p * q}} = \\frac{1}{${p * q}}(${sb} - ${sa1}) = ${ansTex}$`, '1M+1A', `常見錯：誤減 $\\sum_{k=1}^{${a}}$ 而漏去 $k=${a}$ 項`]
            ])
          };
        }
      },
      {
        key: 'pmi-telescoping',
        name: '分式乘積求和 PMI 與倍數級數',
        ref: '參考 2013-Q03 / 2019-Q05 HKDSE',
        generate() {
          const d = pick([2, 3, 4]);
          const M = pick([6, 10, 12, 15, 20]);
          const a = randInt(15, 40);
          const b = a + randInt(30, 70);
          // sum_{k=1}^n 1 / ((dk - (d-1))(dk + 1)) = n / (dn + 1)
          const sh = d - 1;
          const num1 = b * (d * (a - 1) + 1) - (a - 1) * (d * b + 1);
          const den1 = (d * b + 1) * (d * (a - 1) + 1);
          const ansTex = fracTex(M * num1, den1);

          return {
            section: 'A',
            sectionLabel: 'Section A 短題目',
            marks: 6,
            difficulty: '基礎',
            ref: '參考 2013-Q03 / 2019-Q05 HKDSE',
            title: `數學歸納法證明分式級數 $\\sum \\frac{1}{(${d}k-${sh})(${d}k+1)}$`,
            statement: `
              <p>(a) 利用數學歸納法，證明對於所有正整數 $n$，</p>
              <p>$$\\sum_{k=1}^n \\frac{1}{(${d}k-${sh})(${d}k+1)} = \\frac{n}{${d}n+1} \\text{。}$$</p>
              <p>(b) 由此，求 $\\displaystyle \\sum_{k=${a}}^{${b}} \\frac{${M}}{(${d}k-${sh})(${d}k+1)}$ 的值。（6 分）</p>
            `,
            hint: `<p>(a) 通分時抽出分母公因式 $(${d}m+1)(${d}m+${d + 1})$，將分子分解因式並約去 $(${d}m+1)$；(b) 分拆成 $k=1$ 到 $${b}$ 與 $k=1$ 到 $${a - 1}$ 之差。</p>`,
            solution: `
              <p><strong>(a)</strong> 當 $n=1$ 時，左方 $= \\frac{1}{1(${d + 1})} = \\frac{1}{${d + 1}}$，右方 $= \\frac{1}{${d + 1}}$，命題成立。</p>
              <p>假設對某正整數 $m$ 成立，即 $\\displaystyle \\sum_{k=1}^m \\frac{1}{(${d}k-${sh})(${d}k+1)} = \\frac{m}{${d}m+1}$。</p>
              <p>當 $n=m+1$ 時：<br>
              $\\displaystyle \\sum_{k=1}^{m+1} \\frac{1}{(${d}k-${sh})(${d}k+1)} = \\frac{m}{${d}m+1} + \\frac{1}{(${d}m+1)(${d}m+${d + 1})} = \\frac{${d}m^2 + ${d + 1}m + 1}{(${d}m+1)(${d}m+${d + 1})} = \\frac{(${d}m+1)(m+1)}{(${d}m+1)(${d}(m+1)+1)} = \\frac{m+1}{${d}(m+1)+1}$。<br>
              由數學歸納法原理，命題對所有正整數 $n$ 成立。</p>
              <p><strong>(b)</strong> 原式 $= ${M}\\left(\\frac{${b}}{${d * b + 1}} - \\frac{${a - 1}}{${d * (a - 1) + 1}}\\right) = ${ansTex}$。</p>
            `,
            markingScheme: msTable([
              [`驗證 $n=1$：左方 $= \\frac{1}{${d + 1}}$，右方 $= \\frac{1}{${d + 1}}$。故命題對 $n=1$ 成立。`, '1', ''],
              [`假設命題對某正整數 $m$ 成立：$\\displaystyle \\sum_{k=1}^m \\frac{1}{(${d}k-${sh})(${d}k+1)} = \\frac{m}{${d}m+1}$。`, '1M', ''],
              [`當 $n=m+1$ 時：<br>$\\displaystyle = \\frac{m(${d}m+${d + 1}) + 1}{(${d}m+1)(${d}m+${d + 1})} = \\frac{(${d}m+1)(m+1)}{(${d}m+1)(${d}(m+1)+1)} = \\frac{m+1}{${d}(m+1)+1}$`, '1M+1A', '必須展示因式分解並約簡'],
              ['由數學歸納法原理，等式對所有正整數 $n$ 成立。', '1', '須依前面各步完全正確方給分'],
              [`(b) $\\displaystyle = ${M}\\left(\\sum_{k=1}^{${b}} - \\sum_{k=1}^{${a - 1}}\\right) = ${M}\\left(\\frac{${b}}{${d * b + 1}} - \\frac{${a - 1}}{${d * (a - 1) + 1}}\\right) = ${ansTex}$`, '1M+1A', '1M 正確套用分差式；1A 最簡分數']
            ])
          };
        }
      },
      {
        key: 'pmi-alt',
        name: '交錯正負號級數 PMI 與分區間求和',
        ref: '參考 2022-Q03 / 2025-Q05 HKDSE',
        generate() {
          const p = pick([2, 3, 4, 5]);
          const a = randInt(10, 25);
          const b = a + randInt(12, 28);
          const lo = 2 * a;
          const hi = 2 * b + 1;
          const sumHi = -p * (2 * b + 1) * (b + 1);
          const sumLoMinus = -p * a * (2 * a - 1);
          const total = sumHi - sumLoMinus;

          return {
            section: 'A',
            sectionLabel: 'Section A 短題目',
            marks: 6,
            difficulty: '進階',
            ref: '參考 2022-Q03 / 2025-Q05 HKDSE',
            title: `交錯平方級數 $\\sum (-1)^k ${p}k^2$ 的數學歸納法證明`,
            statement: `
              <p>(a) 利用數學歸納法，證明對於所有正整數 $n$，</p>
              <p>$$\\sum_{k=1}^n (-1)^k ${p}k^2 = \\frac{(-1)^n ${p}n(n+1)}{2} \\text{。}$$</p>
              <p>(b) 由此，求 $\\displaystyle \\sum_{k=${lo}}^{${hi}} (-1)^k ${p}k^2$。（6 分）</p>
            `,
            hint: `<p>(a) 在歸納步驟中抽出 $(-1)^{m+1} ${p}(m+1)$，留意 $-\\frac{m}{2} + (m+1) = \\frac{m+2}{2}$；(b) 注意上下標奇偶性以確定 $(-1)^n$ 的正負號。</p>`,
            solution: `
              <p><strong>(a)</strong> 當 $n=1$ 時，左方 $= -${p}$，右方 $= \\frac{(-1)^1 ${p}(1)(2)}{2} = -${p}$，成立。</p>
              <p>假設對某正整數 $m$ 成立：$\\displaystyle \\sum_{k=1}^m (-1)^k ${p}k^2 = \\frac{(-1)^m ${p}m(m+1)}{2}$。</p>
              <p>當 $n=m+1$ 時：<br>
              $\\begin{aligned}
              \\sum_{k=1}^{m+1} (-1)^k ${p}k^2 &= \\frac{(-1)^m ${p}m(m+1)}{2} + (-1)^{m+1} ${p}(m+1)^2 \\\\
              &= (-1)^{m+1}${p}(m+1)\\left(-\\frac{m}{2} + m + 1\\right) \\\\
              &= \\frac{(-1)^{m+1}${p}(m+1)(m+2)}{2}
              \\end{aligned}$<br>
              由數學歸納法原理，命題對所有正整數 $n$ 成立。</p>
              <p><strong>(b)</strong> 原式 $= \\left(\\frac{(-1)^{${hi}} ${p}(${hi})(${hi + 1})}{2}\\right) - \\left(\\frac{(-1)^{${lo - 1}} ${p}(${lo - 1})(${lo})}{2}\\right) = (${sumHi}) - (${sumLoMinus}) = ${total}$。</p>
            `,
            markingScheme: msTable([
              [`當 $n=1$ 時，左方 $= -${p}$，右方 $= -${p}$。故命題對 $n=1$ 成立。`, '1', ''],
              [`假設命題對某正整數 $m$ 成立：$\\displaystyle \\sum_{k=1}^m (-1)^k ${p}k^2 = \\frac{(-1)^m ${p}m(m+1)}{2}$。`, '1M', ''],
              [`當 $n=m+1$ 時，運用假設並抽出 $(-1)^{m+1}${p}(m+1)$：<br>$\\displaystyle = \\frac{(-1)^{m+1}${p}(m+1)(m+2)}{2}$`, '1M+1A', '留意 $(-1)^m = -(-1)^{m+1}$'],
              ['由數學歸納法，等式對所有正整數 $n$ 成立。', '1', ''],
              [`(b) $= \\sum_{k=1}^{${hi}} (-1)^k ${p}k^2 - \\sum_{k=1}^{${lo - 1}} (-1)^k ${p}k^2 = (${sumHi}) - (${sumLoMinus}) = ${total}$`, '1M+1A', `注意 ${hi} 與 ${lo - 1} 皆為奇數`]
            ])
          };
        }
      }
    ],

    binomial: [
      {
        key: 'bin-coeff-pair',
        name: '雙括號乘積係數反推 (n, a)',
        ref: '參考 2025-Q01 / 2013-Q02 HKDSE',
        generate() {
          const n = randInt(5, 9);
          const a = pick([-4, -3, -2, 2, 3, 4]);
          const m = pick([-3, -2, -1, 1, 2, 3]);
          const c1 = n * a + m;
          const c2 = (n * (n - 1) * a * a) / 2 + m * n * a;
          const mTerm = constTermTex(m);
          const expTex = `(1 ${termTex(m, 'x')})(1 ${termTex(a, 'x')})^n`;
          const aSign = a < 0 ? `(${a})` : `${a}`;
          const diffC = c1 - m;

          return {
            section: 'A',
            sectionLabel: 'Section A 短題目',
            marks: 5,
            difficulty: '基礎',
            ref: '參考 2025-Q01 / 2013-Q02 HKDSE',
            title: `二項式乘積 $${expTex}$ 展開式中的未知數求解`,
            statement: `
              <p>設 $n$ 為正整數及 $a$ 為非零常數。在 $${expTex}$ 的展開式中，$x$ 的係數為 $${c1}$，且 $x^2$ 的係數為 $${c2}$。求 $n$ 及 $a$ 的值。（5 分）</p>
            `,
            hint: `<p>先將 $(1 ${termTex(a, 'x')})^n$ 展開至 $x^2$ 項並保留「$+ \\cdots$」，再與 $(1 ${termTex(m, 'x')})$ 相乘以列出 $x$ 及 $x^2$ 係數的聯立方程。</p>`,
            solution: `
              <p>將 $(1 ${termTex(a, 'x')})^n$ 展開至 $x^2$ 項：<br>
              $(1 ${termTex(a, 'x')})^n = 1 + nax + \\frac{n(n-1)}{2}a^2 x^2 + \\cdots$</p>
              <p>比較 $x$ 及 $x^2$ 的係數得：<br>
              $\\begin{cases} na ${mTerm} = ${c1} \\implies na = ${diffC} & \\text{--- (1)} \\\\ \\frac{n(n-1)}{2}a^2 + (${m})na = ${c2} & \\text{--- (2)} \\end{cases}$</p>
              <p>由 (1) 得 $a = \\frac{${diffC}}{n}$ 及 $na = ${diffC}$，代入 (2)：<br>
              $\\frac{n-1}{2n}(${diffC})^2 + ${m}(${diffC}) = ${c2} \\implies \\frac{n-1}{2n}(${diffC * diffC}) = ${c2 - m * diffC}$。<br>
              解得 $n = ${n}$，從而 $a = \\frac{${diffC}}{${n}} = ${a}$。</p>
            `,
            markingScheme: msTable([
              [`$(1 ${termTex(a, 'x')})^n = 1 + C_1^n (ax) + C_2^n (ax)^2 + \\cdots = 1 + nax + \\frac{n(n-1)}{2}a^2x^2 + \\cdots$`, '1M', '展開式正確（展開至 $x^2$ 項）'],
              [`比較係數：<br>$na ${mTerm} = ${c1}$<br>$\\frac{n(n-1)}{2}a^2 + ${wrapNeg(m)}na = ${c2}$`, '1M+1A', '1M 列方程；1A 兩條關係皆正確'],
              [`將 $na = ${diffC}$ 代入第二式得：<br>$\\frac{n-1}{2n}(${diffC * diffC}) = ${c2 - m * diffC}$`, '1M', '消去 $a$ 化成只含 $n$ 的方程（若跳步驟或扣 1M）'],
              [`解得 $n = ${n}$ 及 $a = ${a}$。`, '1A', '兩者皆正確方給分']
            ])
          };
        }
      },
      {
        key: 'bin-product-term',
        name: '高次多項式與分式二項式交叉係數',
        ref: '參考 2018-Q02 / 2021-Q03 HKDSE',
        generate() {
          const deg = pick([4, 5]);
          const p = pick([-3, -2, -1, 1, 2, 3]);
          const q = pick([-3, -2, 2, 3]);
          const targetPow = deg === 4 ? 2 : 3;
          // (x + p)^4 = x^4 + 4p x^3 + 6p^2 x^2 + 4p^3 x + p^4
          // (x + p)^5 = x^5 + 5p x^4 + 10p^2 x^3 + 10p^3 x^2 + 5p^4 x + p^5
          const comb = (n, k) => (k === 0 ? 1 : k === 1 ? n : k === 2 ? (n * (n - 1)) / 2 : k === 3 ? (n * (n - 1) * (n - 2)) / 6 : k === 4 ? n : 1);
          const cDeg = 1; // coeff of x^deg in (x+p)^deg
          const cMid = comb(deg, 2) * p * p; // coeff of x^(deg-2)
          const cLow = comb(deg, 4) * Math.pow(p, 4); // coeff of x^(deg-4)
          // (x + q/x)^2 = x^2 + 2q + q^2/x^2
          const ans = cDeg * (q * q) + cMid * (2 * q) + cLow * 1;
          const inner2 = `\\left(x ${constTermTex(q) === '' ? '' : (q < 0 ? `- \\frac{${Math.abs(q)}}{x}` : `+ \\frac{${q}}{x}`)}\\right)^2`;
          const inner2Exp = `x^2 ${constTermTex(2 * q)} + \\frac{${q * q}}{x^2}`;

          // Full expansion string for (x+p)^deg
          const pExpParts = [];
          for (let k = 0; k <= deg; k++) {
            const c = comb(deg, k) * Math.pow(p, k);
            const pw = deg - k;
            const v = pw === 0 ? '' : pw === 1 ? 'x' : `x^${pw}`;
            pExpParts.push(v ? termTex(c, v, pExpParts.length === 0) : constTermTex(c, pExpParts.length === 0));
          }

          return {
            section: 'A',
            sectionLabel: 'Section A 短題目',
            marks: 5,
            difficulty: '基礎',
            ref: '參考 2018-Q02 / 2021-Q03 HKDSE',
            title: `展開式 $(x ${constTermTex(p)})^${deg}${inner2}$ 中 $x^${targetPow}$ 的係數`,
            statement: `<p>求 $(x ${constTermTex(p)})^${deg}${inner2}$ 的展開式中 $x^${targetPow}$ 的係數。（5 分）</p>`,
            hint: `<p>先各自展開兩個二項式括號，再逐一找出相乘後指數合計為 $${targetPow}$ 的所有交叉項（共 3 組），切忌漏掉常數項或負指數項。</p>`,
            solution: `
              <p>$(x ${constTermTex(p)})^${deg} = ${pExpParts.join('')}$</p>
              <p>${inner2} $= ${inner2Exp}$</p>
              <p>$x^${targetPow}$ 的係數 $= (${cDeg})(${q * q}) + (${cMid})(${2 * q}) + (${cLow})(1) = ${cDeg * q * q} ${constTermTex(cMid * 2 * q)} ${constTermTex(cLow)} = ${ans}$。</p>
            `,
            markingScheme: msTable([
              [`$(x ${constTermTex(p)})^${deg} = ${pExpParts.join('')}$`, '1M+1A', '1M 運用二項式定理；1A 展開式正確'],
              [`${inner2} $= ${inner2Exp}$`, '1M', '正確展開含 $x^{-2}$ 的括號'],
              [`$x^${targetPow}$ 的係數 $= (${cDeg})(${q * q}) + (${cMid})(${2 * q}) + (${cLow})(1)$`, '1M', '必須顯示交叉項乘積和（跳步驟將被扣 1M）'],
              [`$= ${ans}$`, '1A', '']
            ])
          };
        }
      }
    ],

    trigonometry: [
      {
        key: 'trig-half-angle-eq',
        name: '三角恆等式證明與倍角／半角方程',
        ref: '參考 2024-Q04 / 2022-Q02 HKDSE',
        generate() {
          const variant = pick([
            {
              k: 3,
              angTex: '\\frac{\\pi}{4}',
              solsText: '\\frac{\\pi}{4}',
              checkInfo: '$\\tan\\frac{3\\pi}{8}\\tan\\frac{\\pi}{8} = 1$'
            },
            {
              k: 5,
              angTex: '\\frac{\\pi}{6}',
              solsText: '\\frac{\\pi}{6}',
              checkInfo: '$\\tan\\frac{5\\pi}{12}\\tan\\frac{\\pi}{12} = 1$'
            }
          ]);
          const k = variant.k;
          const halfSum = (k + 1) / 2;

          return {
            section: 'A',
            sectionLabel: 'Section A 短題目',
            marks: 5,
            difficulty: '進階',
            ref: '參考 2024-Q04 / 2022-Q02 HKDSE',
            title: `證明 $\\csc 2x - \\cot 2x = \\tan x$ 與解三角方程 ($k=${k}$)`,
            statement: `
              <p>(a) 證明對於所有使表達式有定義的 $x$，$\\csc 2x - \\cot 2x = \\tan x$。</p>
              <p>(b) 由此，解方程 $(\\csc ${2 * k}\\theta - \\cot ${2 * k}\\theta)(\\csc 2\\theta - \\cot 2\\theta) = 1$，其中 $0 &lt; \\theta &lt; \\frac{\\pi}{2}$。（5 分）</p>
            `,
            hint: `<p>(a) 先改寫成 $\\sin 2x$ 與 $\\cos 2x$ 並利用二倍角公式；(b) 將結果化成 $\\frac{\\sin(${k}\\theta)\\sin\\theta}{\\cos(${k}\\theta)\\cos\\theta} = 1$，再移項利用複角餘弦公式 $\\cos(A+B)=0$ 求解（小心篩選開區間及有定義條件）。</p>`,
            solution: `
              <p><strong>(a)</strong> $\\csc 2x - \\cot 2x = \\frac{1 - \\cos 2x}{\\sin 2x} = \\frac{2\\sin^2 x}{2\\sin x\\cos x} = \\tan x$。</p>
              <p><strong>(b)</strong> 由 (a)，方程化為 $\\tan ${k}\\theta \\tan\\theta = 1$。<br>
              即 $\\sin ${k}\\theta \\sin\\theta = \\cos ${k}\\theta \\cos\\theta \\implies \\cos(${k + 1}\\theta) = 0$。<br>
              因為 $0 &lt; \\theta &lt; \\frac{\\pi}{2}$，所以 $0 &lt; ${k + 1}\\theta &lt; ${halfSum}\\pi$。<br>
              ${k === 3 ? '$4\\theta = \\frac{\\pi}{2}$ 或 $\\frac{3\\pi}{2}$，解得 $\\theta = \\frac{\\pi}{8}$ 或 $\\frac{3\\pi}{8}$' : '$6\\theta = \\frac{\\pi}{2}, \\frac{3\\pi}{2}, \\frac{5\\pi}{2}$，解得 $\\theta = \\frac{\\pi}{12}, \\frac{\\pi}{4}$ 或 $\\frac{5\\pi}{12}$'}；經檢驗上述各解處 $\\sin(${2 * k}\\theta) \\neq 0$ 且 $\\sin(2\\theta) \\neq 0$，原式皆有定義且左右相等。</p>
            `,
            markingScheme: msTable([
              ['(a) $\\csc 2x - \\cot 2x = \\frac{1}{\\sin 2x} - \\frac{\\cos 2x}{\\sin 2x} = \\frac{1-\\cos 2x}{\\sin 2x} = \\frac{2\\sin^2 x}{2\\sin x\\cos x} = \\tan x$', '1M+1', '1M 二倍角化簡；1 完成證明'],
              [`(b) 運用 (a) 得 $\\tan ${k}\\theta \\tan\\theta = 1$`, '1M', `留意無定義點（$\\sin 2\\theta=0$ 或 $\\sin ${2 * k}\\theta=0$）須剔除`],
              [`$\\cos ${k}\\theta \\cos\\theta - \\sin ${k}\\theta \\sin\\theta = 0 \\implies \\cos(${k + 1}\\theta) = 0$`, '1M', '運用餘弦複角公式'],
              [k === 3
                ? '解得 $\\theta = \\frac{\\pi}{8}$ 或 $\\frac{3\\pi}{8}$（均在開區間內且原式有定義）'
                : '解得 $\\theta = \\frac{\\pi}{12},\\ \\frac{\\pi}{4}$ 或 $\\frac{5\\pi}{12}$（均在開區間內且原式有定義）', '1A', '遺漏任一解皆不得 A 分']
            ])
          };
        }
      },
      {
        key: 'trig-ratio-compound',
        name: '三角正切比值恆等式與平移解方程',
        ref: '參考 2018-Q03 / 2023-Q04 HKDSE',
        generate() {
          const r = pick([2, 3, 4]);
          // If cot A = r cot B => cos A sin B = r sin A cos B
          // Notice sin(A+B) = (r+1) sinA cosB? Wait:
          // sin(A+B) = sinA cosB + cosA sinB = (1 + r) sinA cosB
          // sin(A-B) = sinA cosB - cosA sinB = (1 - r) sinA cosB => (r+1) sin(A-B) = (1-r) sin(A+B)
          // Let's write cleanly as: cot A = r cot B => (r-1) sin(A+B) = -(r+1) sin(A-B) = (r+1) sin(B-A)
          // For tan: tan A = r tan B => sinA cosB = r cosA sinB
          // sin(A+B) = (r+1) cosA sinB, sin(A-B) = (r-1) cosA sinB => (r-1) sin(A+B) = (r+1) sin(A-B) ! Super clean!
          // For r = 3, (r+1)/(r-1) = 2: solve tan(x + alpha) = 3 tan(x + beta) where alpha - beta = pi/6 => sin(2x + alpha + beta) = 1
          // Or solve for general r: set alpha - beta = pi/6 when r=3, or for r=2 set sin(A-B)=1/3? No, keep r in {3} or generalize nicely:
          // Pick r = 3 (ratio 2, sin(pi/6)=1/2 -> sin=1) OR r = 3, A-B = pi/4? No keep exact rational pi!
          // If r=2 -> (r+1)/(r-1) = 3 (no clean sin=1/3). What about tan(A) = r tan(B) with equation tan(x + alpha) = r tan(beta - x)?
          // Let's vary shift beta cleanly! For r = 3: (r-1)=2, (r+1)=4 -> sin(A+B) = 2 sin(A-B).
          // Set beta = pick([pi/12, pi/9, pi/8])? Let's use fraction multiples of pi/36 or pi/12!
          const cases = [
            { r: 3, aTex: '\\frac{5\\pi}{18}', bTex: '\\frac{\\pi}{9}', sumTex: '\\frac{7\\pi}{18}', ansTex: '\\frac{\\pi}{18}', cotAnsTex: '\\frac{5\\pi}{9}' },
            { r: 3, aTex: '\\frac{7\\pi}{24}', bTex: '\\frac{\\pi}{8}', sumTex: '\\frac{5\\pi}{12}', ansTex: '\\frac{\\pi}{24}', cotAnsTex: '\\frac{13\\pi}{24}' },
            { r: 3, aTex: '\\frac{\\pi}{4}', bTex: '\\frac{\\pi}{12}', sumTex: '\\frac{\\pi}{3}', ansTex: '\\frac{\\pi}{12}', cotAnsTex: '\\frac{7\\pi}{12}' }
          ];
          const chosen = pick(cases);
          //Wait: also vary ratio r=2? If r=2, sin(A+B)=3 sin(A-B) -> not standard angle. What about tan(A) = -cot(B) or cot A = 3 cot B?
          // Let's include cot A = 3 cot B with swapped roles (A-B -> B-A)! Let's randomize tan vs cot cleanly:
          const useCot = Math.random() < 0.5;
          if (!useCot) {
            return {
              section: 'A',
              sectionLabel: 'Section A 短題目',
              marks: 5,
              difficulty: '進階',
              ref: '參考 2018-Q03 HKDSE',
              title: '正切倍比恆等式與解平移三角方程',
              statement: `
                <p>(a) 已知 $\\tan A = 3\\tan B$，證明 $\\sin(A+B) = 2\\sin(A-B)$。</p>
                <p>(b) 由此，解方程 $\\tan\\left(x + ${chosen.aTex}\\right) = 3\\tan\\left(x + ${chosen.bTex}\\right)$，其中 $0 \\le x \\le \\frac{\\pi}{2}$。（5 分）</p>
              `,
              hint: `<p>(a) 把正切改寫成正弦與餘弦後交叉相乘得 $\\sin A\\cos B = 3\\cos A\\sin B$；(b) 設 $A = x + ${chosen.aTex}$ 及 $B = x + ${chosen.bTex}$，注意 $A - B = \\frac{\\pi}{6}$。</p>`,
              solution: `
                <p><strong>(a)</strong> $\\frac{\\sin A}{\\cos A} = \\frac{3\\sin B}{\\cos B} \\implies \\sin A\\cos B = 3\\cos A\\sin B$。<br>
                左方 $= \\sin(A+B) = \\sin A\\cos B + \\cos A\\sin B = 4\\cos A\\sin B$；<br>
                右方 $= 2\\sin(A-B) = 2(\\sin A\\cos B - \\cos A\\sin B) = 2(2\\cos A\\sin B) = 4\\cos A\\sin B$。故得證。</p>
                <p><strong>(b)</strong> 令 $A = x + ${chosen.aTex}$，$B = x + ${chosen.bTex}$，則 $A - B = \\frac{\\pi}{6}$。<br>
                由 (a) 得 $\\sin\\left(2x + ${chosen.sumTex}\\right) = 2\\sin\\frac{\\pi}{6} = 1$。<br>
                由於 $0 \\le x \\le \\frac{\\pi}{2}$，唯一解為 $2x + ${chosen.sumTex} = \\frac{\\pi}{2} \\implies x = ${chosen.ansTex}$。</p>
              `,
              markingScheme: msTable([
                ['(a) $\\frac{\\sin A}{\\cos A} = \\frac{3\\sin B}{\\cos B} \\implies \\sin A\\cos B = 3\\cos A\\sin B$', '1M', ''],
                ['展示 $\\sin(A+B) = 4\\cos A\\sin B$ 及 $2\\sin(A-B) = 4\\cos A\\sin B$（或直接由差式推出）', '1', '證明完整給 1 分'],
                [`(b) 令 $A = x + ${chosen.aTex}, B = x + ${chosen.bTex}$，套用 (a) 得 $\\sin\\left(2x + ${chosen.sumTex}\\right) = 2\\sin\\frac{\\pi}{6}$`, '1M+1M', '1M 代換；1M 化為正弦值 $= 1$'],
                [`解得 $x = ${chosen.ansTex}$（檢驗該處 $\\tan$ 有定義）`, '1A', '']
              ])
            };
          } else {
            return {
              section: 'A',
              sectionLabel: 'Section A 短題目',
              marks: 5,
              difficulty: '進階',
              ref: '參考 2018-Q03 HKDSE',
              title: '餘切倍比恆等式與解平移三角方程',
              statement: `
                <p>(a) 已知 $\\cot A = 3\\cot B$，證明 $\\sin(A+B) = 2\\sin(B-A)$。</p>
                <p>(b) 由此，解方程 $\\cot\\left(x + ${chosen.aTex}\\right) = 3\\cot\\left(x + ${chosen.bTex}\\right)$，其中 $0 \\le x \\le \\pi$。（5 分）</p>
              `,
              hint: `<p>(a) 改寫成 $\\cos A\\sin B = 3\\sin A\\cos B$；(b) 注意 $B - A = -\\frac{\\pi}{6}$，即 $\\sin\\left(2x + ${chosen.sumTex}\\right) = -1$，在 $0 \\le x \\le \\pi$ 內取 $2x + ${chosen.sumTex} = \\frac{3\\pi}{2}$。</p>`,
              solution: `
                <p><strong>(a)</strong> $\\frac{\\cos A}{\\sin A} = \\frac{3\\cos B}{\\sin B} \\implies 3\\sin A\\cos B = \\cos A\\sin B$。<br>
                $\\sin(A+B) = 4\\sin A\\cos B$，而 $2\\sin(B-A) = 2(\\sin B\\cos A - \\cos B\\sin A) = 4\\sin A\\cos B$，故得證。</p>
                <p><strong>(b)</strong> 令 $A = x + ${chosen.aTex}$，$B = x + ${chosen.bTex}$，則 $B - A = -\\frac{\\pi}{6}$。<br>
                得 $\\sin\\left(2x + ${chosen.sumTex}\\right) = 2\\sin\\left(-\\frac{\\pi}{6}\\right) = -1$。<br>
                因為 $0 \\le x \\le \\pi$，故 $2x + ${chosen.sumTex} = \\frac{3\\pi}{2} \\implies x = ${chosen.cotAnsTex}$；驗算得 $\\cot\\frac{5\\pi}{6} = -\\sqrt{3} = 3\\cot\\frac{2\\pi}{3}$，確為方程的解。</p>
              `,
              markingScheme: msTable([
                ['(a) $\\frac{\\cos A}{\\sin A} = \\frac{3\\cos B}{\\sin B} \\implies 3\\sin A\\cos B = \\cos A\\sin B$', '1M', ''],
                ['展示 $\\sin(A+B) = 4\\sin A\\cos B = 2\\sin(B-A)$', '1', ''],
                [`(b) 設 $A = x + ${chosen.aTex}, B = x + ${chosen.bTex}$，運用 (a) 得 $\\sin\\left(2x + ${chosen.sumTex}\\right) = -1$`, '1M+1M', '1M 代換；1M 求出 $-1$'],
                [`解得 $x = ${chosen.cotAnsTex}$（驗算兩邊 $\\cot$ 值均有定義）`, '1A', '']
              ])
            };
          }
        }
      }
    ],

    limits: [
      {
        key: 'lim-trig-exp',
        name: '三角極限與自然底數 e 極限計算',
        ref: '參考 HKDSE Unit 04 必考基礎題型',
        generate() {
          const a = pick([2, 3, 4, 6]);
          const b = pick([1, 2, 3, 5]);
          const k = pick([-3, -2, 2, 3, 4]);
          const m = pick([1, 2, 3]);
          const p = pick([2, 3, 4]);
          const q = pick([-1, 1, 2]);
          const ansA = fracTex(a * a, 2 * b);
          const expPow = fracTex(k * p, m);
          const ansB = expPow === '1' ? 'e' : `e^{${expPow}}`;
          const innerSign = k < 0 ? `- \\frac{${Math.abs(k)}}{${m === 1 ? '' : m}x}` : `+ \\frac{${k}}{${m === 1 ? '' : m}x}`;
          const mStr = m === 1 ? '' : `${m}`;

          return {
            section: 'A',
            sectionLabel: 'Section A 短題目',
            marks: 6,
            difficulty: '基礎',
            ref: '參考 HKDSE 極限標準題型',
            title: `重要三角極限與底數 $e$ 極限計算`,
            statement: `
              <p>求下列各極限的值：</p>
              <p>(a) $\\displaystyle \\lim_{x \\to 0} \\frac{1 - \\cos ${a}x}{${b === 1 ? '' : b}x^2}$；</p>
              <p>(b) $\\displaystyle \\lim_{x \\to \\infty} \\left(1 ${innerSign}\\right)^{${p}x ${constTermTex(q)}}$。（6 分）</p>
            `,
            hint: `<p>(a) 利用 $1 - \\cos ${a}x = 2\\sin^2\\left(\\frac{${a}x}{2}\\right)$ 配湊 $\\lim_{\\theta\\to 0}\\frac{\\sin\\theta}{\\theta}=1$；(b) 先分拆常數次方 ${q}$，再令 $u = \\frac{${mStr}x}{${k}}$ 配湊 $\\left(1+\\frac{1}{u}\\right)^u \\to e$。</p>`,
            solution: `
              <p><strong>(a)</strong> $\\displaystyle \\lim_{x\\to 0} \\frac{2\\sin^2(${fracTex(a, 2)}x)}{${b === 1 ? '' : b}x^2} = \\frac{2}{${b}} \\left(${fracTex(a, 2)}\\right)^2 \\lim_{x\\to 0}\\left(\\frac{\\sin(${fracTex(a, 2)}x)}{${fracTex(a, 2)}x}\\right)^2 = ${ansA}$。</p>
              <p><strong>(b)</strong> $\\displaystyle \\lim_{x\\to\\infty} \\left[\\left(1 ${innerSign}\\right)^{\\frac{${mStr}x}{${k}}}\\right]^{${expPow}} \\cdot \\left(1 ${innerSign}\\right)^{${q}} = ${ansB} \\cdot 1 = ${ansB}$。</p>
            `,
            markingScheme: msTable([
              [`(a) 使用半角／二倍角公式 $1 - \\cos ${a}x = 2\\sin^2\\left(${fracTex(a, 2)}x\\right)$`, '1M', ''],
              [`配湊 $\\left(\\frac{\\sin(\\alpha x)}{\\alpha x}\\right)^2$ 並得 $\\frac{2}{${b}}\\cdot\\left(${fracTex(a, 2)}\\right)^2 = ${ansA}$`, '1M+1A', '1M 運用極限公式；1A 最簡分數'],
              [`(b) 將指數改寫為 $\\left[\\left(1 ${innerSign}\\right)^{\\frac{${mStr}x}{${k}}}\\right]^{${expPow}} \\left(1 ${innerSign}\\right)^{${q}}$`, '1M', `拆開常數冪 ${q}`],
              [`引用 $\\lim_{u\\to\\pm\\infty}\\left(1+\\frac{1}{u}\\right)^u = e$ 及 $\\lim_{x\\to\\infty}\\left(1 ${innerSign}\\right)^{${q}} = 1$`, '1M', ''],
              [`$= ${ansB}$`, '1A', '']
            ])
          };
        }
      },
      {
        key: 'lim-radical-asymp',
        name: '根式無窮極限與斜漸近線求解',
        ref: '參考 HKDSE 漸近線與極限經典題',
        generate() {
          const k = pick([2, 3, 4, 5]);
          const c = pick([-3, 1, 5, 7]);
          const a = pick([1, 2, 3]);
          const p = pick([-2, -1, 1, 2, 3]);
          const m = pick([-3, -1, 2, 4]);
          // f(x) = (ax + m) + r/(x - p) = (ax^2 + (m - ap)x + (r - mp)) / (x - p)
          const r = pick([-4, -2, 3, 5]);
          const B = m - a * p;
          const C = r - m * p;
          const numTex = formatPolyFromTerms([[a, 'x^2'], [B, 'x'], [C, '']]);
          const denTex = `x ${constTermTex(-p)}`;
          const asympTex = formatPolyFromTerms([[a, 'x'], [m, '']]);

          return {
            section: 'A',
            sectionLabel: 'Section A 短題目',
            marks: 6,
            difficulty: '進階',
            ref: '參考 HKDSE 極限與漸近線標準題型',
            title: '根式分母有理化極限及有理函數漸近線',
            statement: `
              <p>(a) 求 $\\displaystyle \\lim_{x \\to +\\infty} \\left(\\sqrt{x^2 ${termTex(2 * k, 'x')} ${constTermTex(c)}} - x\\right)$。</p>
              <p>(b) 設 $f(x) = \\frac{${numTex}}{${denTex}}$，利用極限求曲線 $y = f(x)$ 的所有漸近線方程。（6 分）</p>
            `,
            hint: `<p>(a) 乘以共軛根式，分子化為線性後上下同除 $x$（注意 $x > 0$ 故 $\\sqrt{x^2} = x$）；(b) 先長除法改寫成「一次式 + 真分式」，再取 $x \\to \\pm\\infty$ 極限。</p>`,
            solution: `
              <p><strong>(a)</strong> 上下同乘 $\\sqrt{x^2 ${termTex(2 * k, 'x')} ${constTermTex(c)}} + x$，得 $\\displaystyle \\lim_{x\\to+\\infty} \\frac{${2 * k}x ${constTermTex(c)}}{\\sqrt{x^2 ${termTex(2 * k, 'x')} ${constTermTex(c)}} + x} = \\frac{${2 * k}}{1 + 1} = ${k}$。</p>
              <p><strong>(b)</strong> 鉛垂漸近線為 $${denTex} = 0 \\implies x = ${p}$。<br>
              長除法得 $f(x) = ${asympTex} + \\frac{${r}}{${denTex}}$，因 $\\lim_{x\\to\\pm\\infty}\\left[f(x) - (${asympTex})\\right] = \\lim_{x\\to\\pm\\infty}\\frac{${r}}{${denTex}} = 0$，斜漸近線為 $y = ${asympTex}$。</p>
            `,
            markingScheme: msTable([
              [`(a) 乘以共軛式得 $\\displaystyle \\lim_{x\\to+\\infty} \\frac{${2 * k}x ${constTermTex(c)}}{\\sqrt{x^2 ${termTex(2 * k, 'x')} ${constTermTex(c)}} + x}$`, '1M', '有理化分子'],
              [`分子分母同除 $x$（由 $x>0$）：$\\displaystyle \\frac{${2 * k} + \\frac{${c}}{x}}{\\sqrt{1 + \\frac{${2 * k}}{x} + \\frac{${c}}{x^2}} + 1} = ${k}$`, '1M+1A', ''],
              [`(b) 鉛垂漸近線：$x = ${p}$`, '1A', '必須清楚寫出為漸近線方程'],
              [`改寫為 $f(x) = ${asympTex} + \\frac{${r}}{${denTex}}$ 並驗證 $\\lim_{x\\to\\pm\\infty}\\left(f(x) - (${asympTex})\\right) = 0$`, '1M', ''],
              [`斜漸近線：$y = ${asympTex}$`, '1A', '沒有水平漸近線']
            ])
          };
        }
      }
    ],

    differentiation: [
      {
        key: 'diff-first-principles',
        name: '從基本原理求導數（分式／根式／指數三角）',
        ref: '參考 2012-Q01 / 2021-Q01 / 2022-Q01 HKDSE',
        generate() {
          const mode = randInt(0, 2);
          if (mode === 0) {
            // f(x) = a / (b x^2 + c)
            const a = pick([1, 2, 3, 4]);
            const b = pick([1, 2, 3]);
            const c = pick([1, 2, 3, 5]);
            const twoAb = -2 * a * b;
            const denStr = `${b === 1 ? '' : b}x^2 + ${c}`;
            return {
              section: 'A',
              sectionLabel: 'Section A 短題目',
              marks: 4,
              difficulty: '基礎',
              ref: '參考 2021-Q01 HKDSE',
              title: `基本原理求分式函數 $f(x) = \\frac{${a}}{${denStr}}$ 的導數`,
              statement: `<p>設 $f(x) = \\frac{${a}}{${denStr}}$。從基本原理求 $f'(x)$。（4 分）</p>`,
              hint: `<p>先通分計算 $f(x+h)-f(x)$，展開分子提取因子 $h$ 與分母約簡後才取極限 $h \\to 0$。</p>`,
              solution: `
                <p>$\\begin{aligned}
                f'(x) &= \\lim_{h\\to 0}\\frac{1}{h}\\left(\\frac{${a}}{${b === 1 ? '' : b}(x+h)^2+${c}} - \\frac{${a}}{${denStr}}\\right) \\\\
                &= \\lim_{h\\to 0} \\frac{${-a * b}(2xh + h^2)}{h(${b === 1 ? '' : b}(x+h)^2+${c})(${denStr})} \\\\
                &= \\lim_{h\\to 0} \\frac{${-a * b}(2x + h)}{(${b === 1 ? '' : b}(x+h)^2+${c})(${denStr})} = \\frac{${twoAb}x}{(${denStr})^2}
                \\end{aligned}$</p>
              `,
              markingScheme: msTable([
                [`$f'(x) = \\lim_{h\\to 0}\\frac{\\frac{${a}}{${b === 1 ? '' : b}(x+h)^2+${c}} - \\frac{${a}}{${denStr}}}{h}$`, '1M', '正確寫出基本原理定義式（漏寫極限符號扣 1 分）'],
                [`通分整理為 $\\displaystyle \\lim_{h\\to 0}\\frac{${-a * b}(2xh + h^2)}{h(${b === 1 ? '' : b}(x+h)^2+${c})(${denStr})}$`, '1A', ''],
                [`約去 $h$ 並代入 $h\\to 0$：$\\displaystyle = \\lim_{h\\to 0}\\frac{${-a * b}(2x+h)}{(${b === 1 ? '' : b}(x+h)^2+${c})(${denStr})}$`, '1M', '若跳過約去 $h$ 的極限步驟將被扣 1M'],
                [`$= \\frac{${twoAb}x}{(${denStr})^2}$`, '1A', '']
              ])
            };
          } else if (mode === 1) {
            // f(x) = sqrt(ax + b)
            const a = pick([2, 3, 4, 5]);
            const b = pick([1, 2, 3, 5, 7]);
            const ansTex = fracTex(a, 2);
            const finalAns = ansTex.startsWith('\\frac') ? `\\frac{${a}}{2\\sqrt{${a}x+${b}}}` : `${ansTex === '1' ? '' : ansTex}\\frac{1}{\\sqrt{${a}x+${b}}}`.replace(/^(\d+)\\frac\{1\}/, '\\frac{$1}');
            return {
              section: 'A',
              sectionLabel: 'Section A 短題目',
              marks: 4,
              difficulty: '基礎',
              ref: '參考 2016-Q02 / 2022-Q01 HKDSE',
              title: `基本原理求根式函數 $\\sqrt{${a}x+${b}}$ 的導數`,
              statement: `<p>從基本原理求 $\\frac{\\mathrm{d}}{\\mathrm{d}x}\\sqrt{${a}x+${b}}$。（4 分）</p>`,
              hint: `<p>將 $\\frac{\\sqrt{${a}(x+h)+${b}} - \\sqrt{${a}x+${b}}}{h}$ 上下同乘共軛根式有理化分子，再約去 $h$。</p>`,
              solution: `
                <p>$\\displaystyle \\frac{\\mathrm{d}}{\\mathrm{d}x}\\sqrt{${a}x+${b}} = \\lim_{h\\to 0}\\frac{\\sqrt{${a}(x+h)+${b}}-\\sqrt{${a}x+${b}}}{h} \\cdot \\frac{\\sqrt{${a}(x+h)+${b}}+\\sqrt{${a}x+${b}}}{\\sqrt{${a}(x+h)+${b}}+\\sqrt{${a}x+${b}}}$<br>
                $= \\lim_{h\\to 0}\\frac{${a}h}{h(\\sqrt{${a}(x+h)+${b}}+\\sqrt{${a}x+${b}})} = \\frac{${a}}{2\\sqrt{${a}x+${b}}}$。</p>
              `,
              markingScheme: msTable([
                [`$\\lim_{h\\to 0}\\frac{\\sqrt{${a}(x+h)+${b}} - \\sqrt{${a}x+${b}}}{h}$`, '1M', ''],
                [`分子有理化得 $\\lim_{h\\to 0}\\frac{${a}h}{h\\left(\\sqrt{${a}x+${a}h+${b}} + \\sqrt{${a}x+${b}}\\right)}$`, '1M', '乘以共軛根式'],
                [`約去 $h$ 得 $\\lim_{h\\to 0}\\frac{${a}}{\\sqrt{${a}x+${a}h+${b}} + \\sqrt{${a}x+${b}}}$`, '1M', '若跳過此步驟扣 1M'],
                [`$= \\frac{${a}}{2\\sqrt{${a}x+${b}}}$` + (a % 2 === 0 ? ` $= \\frac{${a / 2}}{\\sqrt{${a}x+${b}}}$` : ''), '1A', '須約至最簡']
              ])
            };
          } else {
            // f(x) = e^{kx} or sin(kx)
            const k = pick([2, 3, 4]);
            const isExp = Math.random() < 0.5;
            if (isExp) {
              return {
                section: 'A',
                sectionLabel: 'Section A 短題目',
                marks: 4,
                difficulty: '基礎',
                ref: '參考 2012-Q01 HKDSE',
                title: `基本原理求指數函數 $e^{${k}x}$ 的導數`,
                statement: `<p>從基本原理求 $\\frac{\\mathrm{d}}{\\mathrm{d}x}\\left(e^{${k}x}\\right)$。（4 分）</p>`,
                hint: `<p>抽出 $e^{${k}x}$ 後利用標準極限 $\\lim_{u\\to 0}\\frac{e^u - 1}{u} = 1$（記緊配湊分母 ${k}h$）。</p>`,
                solution: `<p>$\\lim_{h\\to 0}\\frac{e^{${k}(x+h)} - e^{${k}x}}{h} = e^{${k}x} \\cdot ${k} \\lim_{h\\to 0}\\frac{e^{${k}h} - 1}{${k}h} = ${k}e^{${k}x}$。</p>`,
                markingScheme: msTable([
                  [`$\\lim_{h\\to 0}\\frac{e^{${k}(x+h)} - e^{${k}x}}{h}$`, '1M', ''],
                  [`$= e^{${k}x}\\lim_{h\\to 0}\\frac{e^{${k}h}-1}{h}$`, '1M', '抽公因式'],
                  [`$= ${k}e^{${k}x}\\lim_{h\\to 0}\\frac{e^{${k}h}-1}{${k}h}$`, '1M', `若直接跳至答案而未顯示 $\\frac{e^{${k}h}-1}{${k}h}$ 扣 1M`],
                  [`$= ${k}e^{${k}x}$`, '1A', '']
                ])
              };
            } else {
              return {
                section: 'A',
                sectionLabel: 'Section A 短題目',
                marks: 4,
                difficulty: '進階',
                ref: '參考 2013-Q01 HKDSE',
                title: `基本原理求三角函數 $\\sin ${k}x$ 的導數`,
                statement: `<p>從基本原理求 $\\frac{\\mathrm{d}}{\\mathrm{d}x}(\\sin ${k}x)$。（4 分）</p>`,
                hint: `<p>利用和差化積公式 $\\sin A - \\sin B = 2\\cos\\frac{A+B}{2}\\sin\\frac{A-B}{2}$，再配湊 $\\lim_{\\theta\\to 0}\\frac{\\sin\\theta}{\\theta}=1$。</p>`,
                solution: `<p>$\\lim_{h\\to 0}\\frac{\\sin(${k}x+${k}h)-\\sin ${k}x}{h} = \\lim_{h\\to 0}\\frac{2\\cos\\left(${k}x + ${fracTex(k, 2)}h\\right)\\sin\\left(${fracTex(k, 2)}h\\right)}{h} = ${k}\\cos ${k}x$。</p>`,
                markingScheme: msTable([
                  [`$\\lim_{h\\to 0}\\frac{\\sin ${k}(x+h) - \\sin ${k}x}{h}$`, '1M', ''],
                  [`運用和差化積得 $\\lim_{h\\to 0}\\frac{2\\cos\\left(${k}x + ${fracTex(k, 2)}h\\right)\\sin\\left(${fracTex(k, 2)}h\\right)}{h}$`, '1M', `或複角展開後抽 $\\sin ${k}x\\frac{\\cos ${k}h-1}{h} + \\cos ${k}x\\frac{\\sin ${k}h}{h}$`],
                  [`配湊 $\\lim_{h\\to 0}\\frac{\\sin\\left(${fracTex(k, 2)}h\\right)}{${fracTex(k, 2)}h} = 1$`, '1M', '若跳過此極限步驟扣 1M'],
                  [`$= ${k}\\cos ${k}x$`, '1A', '']
                ])
              };
            }
          }
        }
      },
      {
        key: 'diff-higher-implicit',
        name: '高階導數常數關係與隱函數求導',
        ref: '參考 2015-Q02 / 2024-Q02 HKDSE',
        generate() {
          const isHigher = Math.random() < 0.5;
          if (isHigher) {
            const a = pick([-2, -1, 1, 2]);
            const b = pick([1, 2, 3]);
            const trig = Math.random() < 0.5 ? 'sin' : 'cos';
            const dTrig = trig === 'sin' ? '\\cos' : '-\\sin';
            const fTex = `e^{${a === 1 ? '' : a === -1 ? '-' : a}x}\\${trig} ${b === 1 ? '' : b}x`;
            const p = -2 * a;
            const q = a * a + b * b;
            // y' = e^{ax}(a sin bx + b cos bx) or (a cos bx - b sin bx)
            const cSin1 = trig === 'sin' ? a : -b;
            const cCos1 = trig === 'sin' ? b : a;
            // y'' = e^{ax}((a cSin1 - b cCos1) sin bx + (a cCos1 + b cSin1) cos bx)
            const cSin2 = a * cSin1 - b * cCos1;
            const cCos2 = a * cCos1 + b * cSin1;
            const bStr = b === 1 ? '' : `${b}`;
            const expPart = `e^{${a === 1 ? '' : a === -1 ? '-' : a}x}`;

            return {
              section: 'A',
              sectionLabel: 'Section A 短題目',
              marks: 5,
              difficulty: '進階',
              ref: '參考 2015-Q02 HKDSE',
              title: `乘積法則高階導數與微分等式求常數 $(p, q)$`,
              statement: `
                <p>設 $y = ${fTex}$。</p>
                <p>(a) 求 $\\frac{\\mathrm{d}y}{\\mathrm{d}x}$ 及 $\\frac{\\mathrm{d}^2y}{\\mathrm{d}x^2}$。</p>
                <p>(b) 若對所有實數 $x$ 皆有 $\\frac{\\mathrm{d}^2y}{\\mathrm{d}x^2} + p\\frac{\\mathrm{d}y}{\\mathrm{d}x} + qy = 0$，求常數 $p$ 及 $q$ 的值。（5 分）</p>
              `,
              hint: `<p>(a) 用乘積法則求一階與二階導數；(b) 將 $y, y', y''$ 代入等式，抽出 $${expPart}$ 後比較 $\\sin ${bStr}x$ 與 $\\cos ${bStr}x$ 的係數為零。</p>`,
              solution: `
                <p><strong>(a)</strong> $\\frac{\\mathrm{d}y}{\\mathrm{d}x} = ${expPart}(${termTex(cSin1, `\\sin ${bStr}x`, true)}${termTex(cCos1, `\\cos ${bStr}x`, false)})$；<br>
                $\\frac{\\mathrm{d}^2y}{\\mathrm{d}x^2} = ${expPart}(${formatPolyFromTerms([[cSin2, `\\sin ${bStr}x`], [cCos2, `\\cos ${bStr}x`]])})$。</p>
                <p><strong>(b)</strong> 比較線性獨立的 $\\sin ${bStr}x$ 與 $\\cos ${bStr}x$ 係數為 $0$，解得 $p = ${p}$，$q = ${q}$。</p>
              `,
              markingScheme: msTable([
                [`(a) $\\frac{\\mathrm{d}y}{\\mathrm{d}x} = ${expPart}(${formatPolyFromTerms([[cSin1, `\\sin ${bStr}x`], [cCos1, `\\cos ${bStr}x`]])})$`, '1M+1A', '1M 乘積法則及鏈式法則'],
                [`$\\frac{\\mathrm{d}^2y}{\\mathrm{d}x^2} = ${expPart}(${formatPolyFromTerms([[cSin2, `\\sin ${bStr}x`], [cCos2, `\\cos ${bStr}x`]])})$`, '1A', ''],
                ['(b) 代入等式並比較 $\\sin$ 與 $\\cos$ 係數（或用 $y\' - ay$ 關係聯立求解）', '1M', ''],
                [`解得 $p = ${p},\\ q = ${q}$`, '1A', '兩者皆正確方給分']
              ])
            };
          } else {
            // Implicit: ax^2 + bxy + cy^2 = d through (x0, y0)
            const a = pick([1, 2, 3]);
            const b = pick([-2, 2, 3, 4]);
            const c = pick([1, 2]);
            const x0 = pick([-1, 1, 2]);
            let y0 = pick([-2, -1, 1, 2]);
            if (b * x0 + 2 * c * y0 === 0) y0 = y0 + 1;
            const d = a * x0 * x0 + b * x0 * y0 + c * y0 * y0;
            const numSlope = -(2 * a * x0 + b * y0);
            const denSlope = b * x0 + 2 * c * y0;
            const slopeTex = fracTex(numSlope, denSlope);
            // Tangent line: (y - y0) = slope*(x - x0)
            const g = gcd(numSlope, denSlope);
            const sn = (denSlope < 0 ? -numSlope : numSlope) / g;
            const sd = Math.abs(denSlope) / g;
            // sd*y - sn*x = sd*y0 - sn*x0
            const lineRhs = sd * y0 - sn * x0;
            const lineLhs = formatPolyFromTerms([[-sn, 'x'], [sd, 'y']]);
            const curveTex = formatPolyFromTerms([[a, 'x^2'], [b, 'xy'], [c, 'y^2']]);

            return {
              section: 'A',
              sectionLabel: 'Section A 短題目',
              marks: 5,
              difficulty: '基礎',
              ref: '參考 2014-Q04 / 2024-Q07 HKDSE',
              title: '隱函數求導法與曲線切線方程',
              statement: `
                <p>設曲線 $C$ 的方程為 $${curveTex} = ${d}$。</p>
                <p>(a) 以 $x$ 及 $y$ 表示 $\\frac{\\mathrm{d}y}{\\mathrm{d}x}$。</p>
                <p>(b) 求 $C$ 在點 $(${x0}, ${y0})$ 處的切線方程。（5 分）</p>
              `,
              hint: `<p>兩邊對 $x$ 求導時，緊記 $xy$ 項需使用乘積法則 $\\frac{\\mathrm{d}}{\\mathrm{d}x}(xy) = y + x\\frac{\\mathrm{d}y}{\\mathrm{d}x}$，而 $y^2$ 項需乘上 $\\frac{\\mathrm{d}y}{\\mathrm{d}x}$。</p>`,
              solution: `
                <p><strong>(a)</strong> 兩邊對 $x$ 微分得 $${2 * a}x ${termTex(b, 'y')} ${termTex(b, 'x\\frac{\\mathrm{d}y}{\\mathrm{d}x}')} ${termTex(2 * c, 'y\\frac{\\mathrm{d}y}{\\mathrm{d}x}')} = 0$，整理得 $\\frac{\\mathrm{d}y}{\\mathrm{d}x} = \\frac{-(${2 * a}x ${termTex(b, 'y')})}{${b}x ${termTex(2 * c, 'y')}}$。</p>
                <p><strong>(b)</strong> 在 $(${x0}, ${y0})$ 處切線斜率為 $${slopeTex}$，切線方程為 $y - ${wrapNeg(y0)} = ${slopeTex}(x - ${wrapNeg(x0)})$，即 $${lineLhs} = ${lineRhs}$。</p>
              `,
              markingScheme: msTable([
                [`(a) $${2 * a}x ${termTex(b, 'y')} ${termTex(b, 'x\\frac{\\mathrm{d}y}{\\mathrm{d}x}')} ${termTex(2 * c, 'y\\frac{\\mathrm{d}y}{\\mathrm{d}x}')} = 0$`, '1M+1A', '1M 正確運用乘積與鏈式法則'],
                [`$\\frac{\\mathrm{d}y}{\\mathrm{d}x} = \\frac{-(${2 * a}x ${termTex(b, 'y')})}{${b}x ${termTex(2 * c, 'y')}}$`, '1A', ''],
                [`(b) 代入 $(${x0}, ${y0})$ 得切線斜率 $= ${slopeTex}$`, '1M', ''],
                [`切線方程為 $${lineLhs} = ${lineRhs}$`, '1A', '接受點斜式或一般式']
              ])
            };
          }
        }
      }
    ],

    'app-diff': [
      {
        key: 'appdiff-curve-sketch',
        name: '漸近線、一階/二階符號檢驗與極值',
        ref: '參考 2018-Q08 / 2025-Q10 HKDSE',
        generate() {
          const a = pick([1, 2, 3]);
          const q = pick([-2, -1, 1, 2]);
          const p = pick([-2, -1, 0, 1, 2]);
          // f(x) = x - p + a^2 / (x - q)
          // Expanded: ( (x-p)(x-q) + a^2 ) / (x - q) = (x^2 - (p+q)x + (pq + a^2)) / (x - q)
          const B = -(p + q);
          const C = p * q + a * a;
          const numTex = formatPolyFromTerms([[1, 'x^2'], [B, 'x'], [C, '']]);
          const denTex = `x ${constTermTex(-q)}`;
          const obAsym = formatPolyFromTerms([[1, 'x'], [-p, '']]);
          const x1 = q - a; // local max
          const x2 = q + a; // local min
          const y1 = q - p - 2 * a;
          const y2 = q - p + 2 * a;

          return {
            section: 'B',
            sectionLabel: 'Section B 長題目',
            marks: 9,
            difficulty: '挑戰',
            ref: '參考 2018-Q08 / 2025-Q10 HKDSE',
            title: '有理函數漸近線、極值檢驗及拐點判斷',
            statement: `
              <p>考慮函數 $f(x) = \\frac{${numTex}}{${denTex}}$，其中 $x \\neq ${q}$。</p>
              <p>(a) 求曲線 $y = f(x)$ 的所有漸近線方程。</p>
              <p>(b) 求 $f'(x)$ 及 $f''(x)$。</p>
              <p>(c) 求曲線 $y = f(x)$ 的極大點與極小點，並判斷曲線是否存在拐點。（9 分）</p>
            `,
            hint: `<p>先將 $f(x)$ 改寫為 $${obAsym} + \\frac{${a * a}}{${denTex}}$ 再分別計算漸近線與各階導數；注意不可跨越鉛垂漸近線 $x=${q}$ 取點，須於 $f'(x)$ 符號表內寫出全部四個區間。</p>`,
            solution: `
              <p><strong>(a)</strong> 鉛垂漸近線為 $x = ${q}$。<br>
              由多項式除法，$f(x) = ${obAsym} + \\frac{${a * a}}{${denTex}}$，因 $\\lim_{x\\to\\pm\\infty}\\left(f(x) - (${obAsym})\\right) = 0$，斜漸近線為 $y = ${obAsym}$。</p>
              <p><strong>(b)</strong> $f'(x) = 1 - \\frac{${a * a}}{(${denTex})^2} = \\frac{(x ${constTermTex(-x1)})(x ${constTermTex(-x2)})}{(${denTex})^2}$；$f''(x) = \\frac{${2 * a * a}}{(${denTex})^3}$。</p>
              <p><strong>(c)</strong> 令 $f'(x) = 0$ 得 $x = ${x1}$ 或 $x = ${x2}$。因為 $f''(${x1}) &lt; 0$ 且 $f''(${x2}) &gt; 0$，故極大點為 $(${x1}, ${y1})$，極小點為 $(${x2}, ${y2})$。由於對所有 $x \\neq ${q}$ 均有 $f''(x) \\neq 0$（且在 $x=${q}$ 無定義），曲線<strong>不存在拐點</strong>。</p>
            `,
            markingScheme: msTable([
              [`(a) 鉛垂漸近線：$x = ${q}$`, '1A', ''],
              [`將 $f(x) = ${obAsym} + \\frac{${a * a}}{${denTex}}$ 並論證 $\\lim_{x\\to\\pm\\infty}\\frac{${a * a}}{${denTex}} = 0$<br>∴ 斜漸近線為 $y = ${obAsym}$`, '1M+1A', ''],
              [`(b) $f'(x) = 1 - \\frac{${a * a}}{(${denTex})^2} = \\frac{(x ${constTermTex(-x1)})(x ${constTermTex(-x2)})}{(${denTex})^2}$`, '1M+1A', '1M 商法則或改寫後求導'],
              [`$f''(x) = \\frac{${2 * a * a}}{(${denTex})^3}$`, '1A', ''],
              [`(c) 令 $f'(x)=0 \\implies x=${x1}$ 或 $${x2}$；展示極值檢驗表或 $f''(${x1})&lt;0, f''(${x2})&gt;0$`, '1M', '未展示測試步驟不得 A 分'],
              [`極大點為 $(${x1}, ${y1})$，極小點為 $(${x2}, ${y2})$`, '1A', ''],
              [`因對所有定義域內 $x \\neq ${q}$ 皆有 $f''(x) \\neq 0$，且 $f(x)$ 在 $x=${q}$ 不連續，故無拐點`, '1A', `切勿把 $x=${q}$ 誤作拐點`]
            ])
          };
        }
      },
      {
        key: 'appdiff-opt-rate',
        name: '拋物線內接矩形極大值與相關變率',
        ref: '參考 2018-Q09 / 2025-Q08 HKDSE',
        generate() {
          const a = pick([1, 2]);
          const t = pick([1, 2, 3]);
          const k = 3 * a * t * t; // max occurs at x = t
          const maxArea = 2 * a * t * t * t;
          const r = t === 1 ? 2 : 1; // rate point r != t
          const v = pick([2, 3, 4]);
          const rateAns = (k - 3 * a * r * r) * v;
          const aStr = a === 1 ? '' : `${a}`;

          return {
            section: 'A',
            sectionLabel: 'Section A 短題目',
            marks: 7,
            difficulty: '進階',
            ref: '參考 2025-Q08 / 2016-Q04 HKDSE',
            title: `拋物線 $y = ${k} - ${aStr}x^2$ 內接矩形最大面積及變率`,
            statement: `
              <p>在第一象限中，矩形 $OPQR$ 的頂點分別為原點 $O(0,0)$、$x$ 軸上的點 $P(x,0)$、曲線 $y = ${k} - ${aStr}x^2$ 上的點 $Q(x,y)$，以及 $y$ 軸上的點 $R(0,y)$（其中 $x &gt; 0$ 及 $y &gt; 0$）。</p>
              <p>(a) 設矩形 $OPQR$ 的面積為 $A$，求 $A$ 的極大值。（5 分）</p>
              <p>(b) 若點 $P$ 沿 $x$ 軸正方向移動，當 $x = ${r}$ 時其速率為每秒 $${v}$ 單位，求此時矩形面積 $A$ 的變化率。（2 分）</p>
            `,
            hint: `<p>(a) 先確定 $x$ 的定義域 $(0, \\sqrt{${fracTex(k, a)}})$，對 $A(x) = x(${k}-${aStr}x^2)$ 求導並以符號表或二階導數確認極大值；(b) 直接對時間 $t$ 使用鏈式法則 $\\frac{\\mathrm{d}A}{\\mathrm{d}t} = \\frac{\\mathrm{d}A}{\\mathrm{d}x}\\frac{\\mathrm{d}x}{\\mathrm{d}t}$。</p>`,
            solution: `
              <p><strong>(a)</strong> $A = x(${k} - ${aStr}x^2) = ${k}x - ${aStr}x^3$。$\\frac{\\mathrm{d}A}{\\mathrm{d}x} = ${k} - ${3 * a}x^2 = 0 \\implies x = ${t}$（因 $x &gt; 0$）。<br>
              由於 $\\frac{\\mathrm{d}^2A}{\\mathrm{d}x^2} = -${6 * a}x &lt; 0$（當 $x=${t}$ 時），故 $A$ 於 $x=${t}$ 取極大值 $${maxArea}$ 平方單位。</p>
              <p><strong>(b)</strong> $\\frac{\\mathrm{d}A}{\\mathrm{d}t} = (${k} - ${3 * a}x^2)\\frac{\\mathrm{d}x}{\\mathrm{d}t}$。當 $x = ${r}$ 且 $\\frac{\\mathrm{d}x}{\\mathrm{d}t} = ${v}$ 時，$\\frac{\\mathrm{d}A}{\\mathrm{d}t} = (${k} - ${3 * a * r * r})(${v}) = ${rateAns}$ 平方單位／秒。</p>
            `,
            markingScheme: msTable([
              [`(a) $A = x(${k} - ${aStr}x^2) = ${k}x - ${aStr}x^3$`, '1M', '正確寫出面積函數'],
              [`$\\frac{\\mathrm{d}A}{\\mathrm{d}x} = ${k} - ${3 * a}x^2$<br>令 $\\frac{\\mathrm{d}A}{\\mathrm{d}x} = 0$ 得 $x = ${t}$（捨去負值）`, '1M+1A', ''],
              [`展示檢驗：當 $x=${t}$ 時 $\\frac{\\mathrm{d}^2A}{\\mathrm{d}x^2} = -${6 * a * t} &lt; 0$（或一階導數正負符號測試表）`, '1M', 'HKDSE 評分必考「極值檢驗」分數'],
              [`$A$ 的極大值為 $${maxArea}$`, '1A', ''],
              [`(b) $\\left.\\frac{\\mathrm{d}A}{\\mathrm{d}t}\\right|_{x=${r}} = \\left(${k} - ${3 * a}(${r})^2\\right)(${v}) = ${rateAns}$`, '1M+1A', '1M 鏈式法則；1A 答案正確（須留意正負號）']
            ])
          };
        }
      }
    ],

    integration: [
      {
        key: 'int-sub-curve',
        name: '根式代換不定積分與切線斜率求曲線',
        ref: '參考 2018-Q05 / 2025-Q03 HKDSE',
        generate() {
          const a = pick([1, 2]);
          const b = pick([1, 3, 4]);
          // Make point x0=0 when b is square (1,4), or x0=1 when a+b is square:
          let x0 = 0;
          let mRoot = 1;
          if (b === 1) { x0 = 0; mRoot = 1; }
          else if (b === 4) { x0 = 0; mRoot = 2; }
          else if (a === 1 && b === 3) { x0 = 1; mRoot = 2; } // x0=1 -> 1+3=4 -> sqrt=2!
          else { x0 = 2; mRoot = Math.round(Math.sqrt(a * x0 * x0 + b)); }

          // Let slope = 15 * a^2 * x^3 * sqrt(a x^2 + b)
          // Integral of slope = 3 (a x^2 + b)^{5/2} - 5 b (a x^2 + b)^{3/2} + C
          const kFactor = 15 * a * a;
          const valAtX0 = 3 * Math.pow(mRoot, 5) - 5 * b * Math.pow(mRoot, 3);
          const C = randInt(-4, 6);
          const y0 = valAtX0 + C;
          const innerTex = `${a === 1 ? '' : a}x^2 + ${b}`;

          return {
            section: 'A',
            sectionLabel: 'Section A 短題目',
            marks: 7,
            difficulty: '進階',
            ref: '參考 2018-Q05 HKDSE',
            title: `代換積分 $\\int x^3\\sqrt{${innerTex}}\\,\\mathrm{d}x$ 與求曲線方程`,
            statement: `
              <p>(a) 求 $\\displaystyle \\int x^3 \\sqrt{${innerTex}}\\,\\mathrm{d}x$。（3 分）</p>
              <p>(b) 曲線 $\\Gamma$ 通過點 $(${x0}, ${y0})$。在 $\\Gamma$ 上任意一點 $(x, y)$ 處，切線的斜率為 $${kFactor}x^3\\sqrt{${innerTex}}$。求 $\\Gamma$ 的方程。（4 分）</p>
            `,
            hint: `<p>(a) 設 $u = ${innerTex}$，從而 $\\mathrm{d}u = ${2 * a}x\\,\\mathrm{d}x$ 且 $x^2 = \\frac{u - ${b}}{${a}}$；(b) 利用 $\\frac{\\mathrm{d}y}{\\mathrm{d}x}$ 積分並代入經過點求積分常數 $C$（切記不可遺漏 $+ C$）。</p>`,
            solution: `
              <p><strong>(a)</strong> 令 $u = ${innerTex}$，則 $x\\,\\mathrm{d}x = \\frac{\\mathrm{d}u}{${2 * a}}$。<br>
              原積分 $= \\frac{1}{${2 * a * a}}\\int (u - ${b})u^{\\frac{1}{2}}\\,\\mathrm{d}u = \\frac{1}{${5 * a * a}}(${innerTex})^{\\frac{5}{2}} - ${fracTex(b, 3 * a * a)}(${innerTex})^{\\frac{3}{2}} + \\text{常數}$。</p>
              <p><strong>(b)</strong> $y = ${kFactor}\\int x^3\\sqrt{${innerTex}}\\,\\mathrm{d}x = 3(${innerTex})^{\\frac{5}{2}} - ${5 * b}(${innerTex})^{\\frac{3}{2}} + C$。<br>
              代入 $(${x0}, ${y0})$ 得 $${valAtX0} + C = ${y0} \\implies C = ${C}$。故 $\\Gamma$ 方程為 $y = 3(${innerTex})^{\\frac{5}{2}} - ${5 * b}(${innerTex})^{\\frac{3}{2}} ${constTermTex(C)}$。</p>
            `,
            markingScheme: msTable([
              [`(a) 令 $u = ${innerTex}$，得 $\\frac{\\mathrm{d}u}{\\mathrm{d}x} = ${2 * a}x$`, '1M', '或三角代換法'],
              [`$\\displaystyle = \\frac{1}{${2 * a * a}}\\int \\left(u^{\\frac{3}{2}} - ${b}u^{\\frac{1}{2}}\\right)\\,\\mathrm{d}u$`, '1M', ''],
              [`$= \\frac{1}{${5 * a * a}}(${innerTex})^{\\frac{5}{2}} - ${fracTex(b, 3 * a * a)}(${innerTex})^{\\frac{3}{2}} + \\text{常數}$`, '1A', '遺漏常數「$+ C$」扣 1A'],
              [`(b) $y = \\int ${kFactor}x^3\\sqrt{${innerTex}}\\,\\mathrm{d}x = 3(${innerTex})^{\\frac{5}{2}} - ${5 * b}(${innerTex})^{\\frac{3}{2}} + C$`, '1M+1M', '1M 積分關係；1M 引用 (a) 結果'],
              [`代入 $(${x0}, ${y0})$ 解得 $C = ${C}$`, '1M', ''],
              [`$y = 3(${innerTex})^{\\frac{5}{2}} - ${5 * b}(${innerTex})^{\\frac{3}{2}} ${constTermTex(C)}$`, '1A', '']
            ])
          };
        }
      },
      {
        key: 'int-parts-exp',
        name: '分部積分法 (Integration by Parts) 與遞推求解',
        ref: '參考 2015-Q04 / 2020-Q07 HKDSE',
        generate() {
          const k = pick([-2, -1, 2, 3]);
          const p = pick([1, 2, 3]);
          const q = pick([-4, -2, 1, 3, 5]);
          // I = int (px + q) e^{kx} dx
          // u = px + q, dv = e^{kx} dx => v = (1/k) e^{kx}
          // I = ((px+q)/k) e^{kx} - (p/k^2) e^{kx} + C = e^{kx} ( (pkx + qk - p)/k^2 ) + C
          const Acoef = p * k;
          const Bcoef = q * k - p;
          const den = k * k;
          const g = gcd(gcd(Acoef, Bcoef), den);
          const sA = Acoef / g;
          const sB = Bcoef / g;
          const sDen = den / g;
          const polyTex = formatPolyFromTerms([[p, 'x'], [q, '']]);
          const expTex = `e^{${k === 1 ? '' : k === -1 ? '-' : k}x}`;
          const finalPoly = formatPolyFromTerms([[sA, 'x'], [sB, '']]);
          const ansExpr = sDen === 1 ? `(${finalPoly})${expTex}` : `\\frac{${finalPoly}}{${sDen}}${expTex}`;
          const y0 = randInt(1, 5);
          // At x=0: value is Bcoef / den + C = y0 => C = (y0 * den - Bcoef) / den
          const cTex = fracTex(y0 * den - Bcoef, den);
          const cSignStr = (y0 * den - Bcoef) === 0 ? '' : ((y0 * den - Bcoef) > 0 ? ` + ${cTex}` : ` - ${fracTex(Math.abs(y0 * den - Bcoef), den)}`);

          return {
            section: 'A',
            sectionLabel: 'Section A 短題目',
            marks: 6,
            difficulty: '基礎',
            ref: '參考 2015-Q04 HKDSE',
            title: `分部積分法求 $\\int (${polyTex})${expTex}\\,\\mathrm{d}x$ 與特定解`,
            statement: `
              <p>(a) 求 $\\displaystyle \\int (${polyTex})${expTex}\\,\\mathrm{d}x$。（3 分）</p>
              <p>(b) 已知 $f'(x) = (${polyTex})${expTex}$ 且 $f(0) = ${y0}$，求 $f(x)$。（3 分）</p>
            `,
            hint: `<p>(a) 選 $u = ${polyTex}$、$\\mathrm{d}v = ${expTex}\\,\\mathrm{d}x$ 套用分部積分公式 $\\int u\\,\\mathrm{d}v = uv - \\int v\\,\\mathrm{d}u$，注意積分後的正負號與公因數化簡。</p>`,
            solution: `
              <p><strong>(a)</strong> $\\displaystyle \\int (${polyTex})${expTex}\\,\\mathrm{d}x = ${fracTex(1, k)}(${polyTex})${expTex} - ${fracTex(p, k)}\\int ${expTex}\\,\\mathrm{d}x = ${ansExpr} + C$。</p>
              <p><strong>(b)</strong> 由 $f(0) = ${fracTex(Bcoef, den)} + C = ${y0}$ 得 $C = ${cTex}$，故 $f(x) = ${ansExpr}${cSignStr}$。</p>
            `,
            markingScheme: msTable([
              [`(a) 應用分部積分法：$\\displaystyle = ${fracTex(1, k)}(${polyTex})${expTex} - \\int ${fracTex(p, k)}${expTex}\\,\\mathrm{d}x$`, '1M+1M', '1M 正確寫出分部積分式；1M 積分常數項正確處理'],
              [`$= ${ansExpr} + C$`, '1A', '必須包含積分常數'],
              [`(b) $f(x) = ${ansExpr} + C$`, '1M', '引用 (a)'],
              [`代入 $f(0) = ${y0}$ 解得 $C = ${cTex}$`, '1M', ''],
              [`$f(x) = ${ansExpr}${cSignStr}$`, '1A', '']
            ])
          };
        }
      }
    ],

    'definite-int': [
      {
        key: 'defint-area-volume',
        name: '曲線圍成面積與繞 x 軸旋轉體積',
        ref: '參考 2016-Q07 / 2025-Q09 HKDSE',
        generate() {
          const a = pick([1, 2]);
          const c = pick([2, 3, 4]);
          const ac = a * c;
          const areaTex = fracTex(a * c * c * c, 6);
          const volTex = fracTex(2 * a * a * Math.pow(c, 5), 15);
          const aStr = a === 1 ? '' : `${a}`;

          return {
            section: 'A',
            sectionLabel: 'Section A 短題目',
            marks: 7,
            difficulty: '基礎',
            ref: '參考 2016-Q07 / 2025-Q09 HKDSE',
            title: `直線 $y=${ac}x$ 與拋物線 $y=${aStr}x^2$ 所圍面積及旋轉體積`,
            statement: `
              <p>設 $R$ 為第一象限中由直線 $y = ${ac}x$ 與拋物線 $y = ${aStr}x^2$ 所圍成的有界區域。</p>
              <svg viewBox="0 0 260 150" width="260" height="150" aria-label="直線與拋物線圍成區域 R 示意圖">
                <line x1="25" y1="130" x2="245" y2="130" stroke="#475569" stroke-width="1.5"/>
                <line x1="40" y1="142" x2="40" y2="12" stroke="#475569" stroke-width="1.5"/>
                <path d="M 40 130 Q 125 130 205 22" fill="none" stroke="#2563eb" stroke-width="2"/>
                <path d="M 40 130 L 185 38 Q 112 120 40 130 Z" fill="rgba(37,99,235,0.16)" stroke="none"/>
                <line x1="40" y1="130" x2="215" y2="18" stroke="#dc2626" stroke-width="2"/>
                <circle cx="185" cy="38" r="3.5" fill="#0f172a"/>
                <text x="191" y="42" font-size="11" fill="#0f172a">(${c}, ${ac * c})</text>
                <text x="115" y="88" font-size="12" font-weight="bold" fill="#1d4ed8">R</text>
                <text x="27" y="141" font-size="11" fill="#475569">O</text>
              </svg>
              <p>(a) 求區域 $R$ 的面積。（3 分）</p>
              <p>(b) 求區域 $R$ 繞 $x$ 軸旋轉一週所得旋轉體的體積（答案以 $\\pi$ 表示）。（4 分）</p>
            `,
            hint: `<p>先聯立方程求交點橫坐標 $x = 0$ 及 $x = ${c}$；計算繞 $x$ 軸旋轉體積時使用圓盤／墊圈法 $\\pi\\int (y_{\\text{上}}^2 - y_{\\text{下}}^2)\\,\\mathrm{d}x$，切忌誤寫成 $\\pi\\int (y_{\\text{上}} - y_{\\text{下}})^2\\,\\mathrm{d}x$！</p>`,
            solution: `
              <p>解聯立方程 $${aStr}x^2 = ${ac}x$ 得交點為 $x = 0$ 與 $x = ${c}$。</p>
              <p><strong>(a)</strong> 面積 $= \\int_0^{${c}} (${ac}x - ${aStr}x^2)\\,\\mathrm{d}x = \\left[${fracTex(ac, 2)}x^2 - ${fracTex(a, 3)}x^3\\right]_0^{${c}} = ${areaTex}$。</p>
              <p><strong>(b)</strong> 體積 $= \\pi\\int_0^{${c}} \\left((${ac}x)^2 - (${aStr}x^2)^2\\right)\\,\\mathrm{d}x = \\pi\\left[${fracTex(ac * ac, 3)}x^3 - ${fracTex(a * a, 5)}x^5\\right]_0^{${c}} = ${volTex}\\pi$。</p>
            `,
            markingScheme: msTable([
              [`聯立得交點 $x = 0$ 及 $x = ${c}$`, '1A', '正確積分上下限'],
              [`(a) 面積 $= \\int_0^{${c}} (${ac}x - ${aStr}x^2)\\,\\mathrm{d}x = ${areaTex}$`, '1M+1A', ''],
              [`(b) 體積 $= \\pi \\int_0^{${c}} \\left((${ac}x)^2 - (${aStr}x^2)^2\\right)\\,\\mathrm{d}x$`, '1M+1M', '1M 圓盤相減式（寫 $(y_1 - y_2)^2$ 得 0 分）；1M 積分上下限'],
              [`$= \\pi\\left[${fracTex(ac * ac, 3)}x^3 - ${fracTex(a * a, 5)}x^5\\right]_0^{${c}}$`, '1M', '正確原函數'],
              [`$= ${volTex}\\pi$`, '1A', '漏寫 $\\pi$ 失 A 分']
            ])
          };
        }
      },
      {
        key: 'defint-symmetry',
        name: '對稱代換定積分技巧 (King\'s Property)',
        ref: '參考 2018-Q10 / 2022-Q10 HKDSE',
        generate() {
          const k = pick([1, 2, 3]);
          const kStr = k === 1 ? '' : `${k}`;
          return {
            section: 'B',
            sectionLabel: 'Section B 長題目',
            marks: 6,
            difficulty: '進階',
            ref: '參考 2018-Q10(b) / 2022-Q10 HKDSE',
            title: `對稱性質與計算 $\\int_0^\\pi x\\sin^2(${kStr}x)\\,\\mathrm{d}x$`,
            statement: `
              <p>(a) 設 $f(x)$ 為一連續函數且對所有實數 $x$ 皆滿足 $f(\\pi - x) = f(x)$。利用代換積分法證明</p>
              <p>$$\\int_0^\\pi x f(x)\\,\\mathrm{d}x = \\frac{\\pi}{2}\\int_0^\\pi f(x)\\,\\mathrm{d}x \\text{。}$$</p>
              <p>(b) 由此，求 $\\displaystyle \\int_0^\\pi x\\sin^2(${kStr}x)\\,\\mathrm{d}x$。（6 分）</p>
            `,
            hint: `<p>(a) 令 $u = \\pi - x$ 並將積分拆為兩項；(b) 先驗證 $\\sin^2(\\pi - ${kStr}x) = \\sin^2 ${kStr}x$（HKEAA 明確要求檢驗條件），再用降冪公式 $\\sin^2\\theta = \\frac{1-\\cos 2\\theta}{2}$。</p>`,
            solution: `
              <p><strong>(a)</strong> 令 $u = \\pi - x$，則 $\\mathrm{d}x = -\\mathrm{d}u$，且積分為 $\\int_\\pi^0 (\\pi - u)f(\\pi - u)(-\\mathrm{d}u) = \\pi\\int_0^\\pi f(u)\\,\\mathrm{d}u - \\int_0^\\pi u f(u)\\,\\mathrm{d}u$。移項即得 $2\\int_0^\\pi xf(x)\\,\\mathrm{d}x = \\pi\\int_0^\\pi f(x)\\,\\mathrm{d}x$。</p>
              <p><strong>(b)</strong> 留意 $f(x) = \\sin^2 ${kStr}x$ 滿足 $f(\\pi - x) = \\sin^2(${k === 1 ? '\\pi - x' : `${k}\\pi - ${k}x`}) = (-1)^2\\sin^2 ${kStr}x = f(x)$。<br>
              由 (a)，原式 $= \\frac{\\pi}{2}\\int_0^\\pi \\frac{1 - \\cos ${2 * k}x}{2}\\,\\mathrm{d}x = \\frac{\\pi}{4}\\left[x - \\frac{\\sin ${2 * k}x}{${2 * k}}\\right]_0^\\pi = \\frac{\\pi^2}{4}$。</p>
            `,
            markingScheme: msTable([
              ['(a) 設 $u = \\pi - x$，正確變換上下限與 $\\mathrm{d}x = -\\mathrm{d}u$：<br>$\\int_0^\\pi xf(x)\\,\\mathrm{d}x = \\int_0^\\pi (\\pi - u)f(\\pi - u)\\,\\mathrm{d}u = \\pi\\int_0^\\pi f(u)\\,\\mathrm{d}u - \\int_0^\\pi uf(u)\\,\\mathrm{d}u$', '1M', ''],
              ['合併同類項並除 $2$ 完成證明', '1', '須注意啞變數轉換'],
              [`(b) 驗證 $\\sin^2(${k === 1 ? '\\pi - x' : `${k}\\pi - ${k}x`}) = \\sin^2 ${kStr}x$`, '1M', '若跳過條件檢驗，將被扣去此 1M'],
              [`運用 (a) 得 $\\frac{\\pi}{2}\\int_0^\\pi \\sin^2 ${kStr}x\\,\\mathrm{d}x$`, '1M', ''],
              [`運用降冪公式求得 $\\frac{\\pi}{4}\\left[x - \\frac{\\sin ${2 * k}x}{${2 * k}}\\right]_0^\\pi = \\frac{\\pi^2}{4}$`, '1M+1A', '']
            ])
          };
        }
      }
    ],

    matrices: [
      {
        key: 'mat-linear-system',
        name: '含參數三元一次聯立方程組（唯一解／無窮解／無解）',
        ref: '參考 2018-Q11 / 2025-Q12 HKDSE',
        generate() {
          const p = pick([1, 2, -1]);
          let r = pick([-2, -1, 1, 2]);
          let s = pick([-1, 1, 2, 3]);
          if (r === s) s = r + 2;
          const c1 = pick([2, 3, 4, 5]);
          const diffC = pick([-3, -2, 2, 3]); // c2 - 2*c1
          const c2 = 2 * c1 + diffC;
          // System:
          // x + p y + z = c1
          // 2x + (2p + 1)y + (a - s + 2)z = c2
          // x + (p + a - r)y + z = b
          const aCoef2y = 2 * p + 1;
          const zShift = 2 - s;
          const rShift = p - r;
          const eq1 = `x ${termTex(p, 'y')} + z = ${c1}`;
          const eq2 = `2x ${termTex(aCoef2y, 'y')} + (a ${constTermTex(zShift)})z = ${c2}`;
          const eq3 = `x + (a ${constTermTex(rShift)})y + z = b`;
          // Determinant = -(a - r)(a - s)
          // When a = r and b = c1:
          // y + (r - s)z = diffC => z = t, y = diffC - (r - s)t
          // x = c1 - p(diffC - (r-s)t) - t = (c1 - p*diffC) + (p*(r-s) - 1)t
          const rs = r - s;
          const xConst = c1 - p * diffC;
          const xT = p * rs - 1;
          const yConst = diffC;
          const yT = -rs;

          return {
            section: 'B',
            sectionLabel: 'Section B 長題目',
            marks: 8,
            difficulty: '挑戰',
            ref: '參考 2018-Q11 / 2022-Q08 HKDSE',
            title: '含雙參數 $(a, b)$ 線性方程組相容性與通解',
            statement: `
              <p>考慮以下關於實數 $x, y, z$ 的線性方程組 $(E)$：</p>
              <p>$$(E): \\begin{cases} ${eq1} \\\\ ${eq2} \\\\ ${eq3} \\end{cases}$$</p>
              <p>其中 $a$ 及 $b$ 為實常數。</p>
              <p>(a) 求當 $(E)$ 有唯一解時 $a$ 的取值範圍。（3 分）</p>
              <p>(b) 設 $a = ${r}$。(i) 若 $(E)$ 有解，求 $b$ 的值及 $(E)$ 的通解；(ii) 當 $b \\neq ${c1}$ 時，指出 $(E)$ 解的數目。（5 分）</p>
            `,
            hint: `<p>(a) 先用行列式或高斯消去化簡增廣矩陣；留意在 $(b)$ 若採用高斯消去時不可隨便除以 $0$ 或 $(a-${r})$。參數表達為 $(x, y, z) = (\\dots, \\dots, t)$ 且必須寫明 $t \\in \\mathbb{R}$。</p>`,
            solution: `
              <p><strong>(a)</strong> 係數矩陣行列式 $\\Delta = \\begin{vmatrix} 1 & ${p} & 1 \\\\ 2 & ${aCoef2y} & a${constTermTex(zShift)} \\\\ 1 & a${constTermTex(rShift)} & 1 \\end{vmatrix} = -(a ${constTermTex(-r)})(a ${constTermTex(-s)})$。<br>
              方程組有唯一解 $\\iff \\Delta \\neq 0 \\iff a \\neq ${r}$ 且 $a \\neq ${s}$。</p>
              <p><strong>(b)(i)</strong> 當 $a = ${r}$ 時，高斯消去法：<br>
              $\\begin{pmatrix} 1 & ${p} & 1 & \\bigm| & ${c1} \\\\ 0 & 1 & ${rs} & \\bigm| & ${diffC} \\\\ 0 & 0 & 0 & \\bigm| & b ${constTermTex(-c1)} \\end{pmatrix}$。<br>
              故當且僅當 $b = ${c1}$ 時相容，解為 $x = ${xConst} ${termTex(xT, 't')},\\ y = ${yConst} ${termTex(yT, 't')},\\ z = t$（其中 $t \\in \\mathbb{R}$）。</p>
              <p><strong>(b)(ii)</strong> 當 $b \\neq ${c1}$ 時，最後一行給出 $0 = b - ${c1} \\neq 0$，故 $(E)$ <strong>無解（0 個解）</strong>。</p>
            `,
            markingScheme: msTable([
              [`(a) 計算行列式 $\\Delta = -(a ${constTermTex(-r)})(a ${constTermTex(-s)})$（或高斯消去化出列階梯形）`, '1M+1A', ''],
              [`$\\Delta \\neq 0 \\implies a \\neq ${r}$ 且 $a \\neq ${s}$`, '1A', '漏去任一條件皆不得分'],
              [`(b)(i) 當 $a=${r}$ 時增廣矩陣化為 $\\begin{pmatrix} 1 & ${p} & 1 & | & ${c1} \\\\ 0 & 1 & ${rs} & | & ${diffC} \\\\ 0 & 0 & 0 & | & b${constTermTex(-c1)} \\end{pmatrix}$`, '1M', '列運算正確'],
              [`相容條件：$b = ${c1}$`, '1A', ''],
              [`通解：$(x, y, z) = (${xConst}${termTex(xT, 't')},\\ ${yConst}${termTex(yT, 't')},\\ t)$，其中 $t \\in \\mathbb{R}$`, '1M+1A', '1M 引入參數 $t$；漏寫 $t\\in\\mathbb{R}$ 扣 1A'],
              [`(b)(ii) 當 $b \\neq ${c1}$ 時方程組不相容，故有 $0$ 個解（無解）`, '1A', '']
            ])
          };
        }
      },
      {
        key: 'mat-diag-power',
        name: '矩陣對角化 $P^{-1}AP = D$ 與高次冪 $A^n$',
        ref: '參考 2014-Q12 / 2024-Q13 HKDSE',
        generate() {
          const p = pick([-3, -2, 1, 2]);
          // P = [[1, p], [1, p+1]] => det P = 1 => P^-1 = [[p+1, -p], [-1, 1]]
          const l1 = pick([-1, 1, 2]);
          const l2 = l1 === 2 ? 3 : 2;
          // A = P diag(l1, l2) P^-1
          // P * diag = [[l1, p*l2], [l1, (p+1)*l2]]
          // * [[p+1, -p], [-1, 1]]:
          const a11 = l1 * (p + 1) - p * l2;
          const a12 = -p * l1 + p * l2;
          const a21 = l1 * (p + 1) - (p + 1) * l2;
          const a22 = -p * l1 + (p + 1) * l2;

          // Verify A^n:
          // [[ l1^n (p+1) - l2^n p,  p (l2^n - l1^n) ],
          //  [ (p+1)(l1^n - l2^n),  -p l1^n + (p+1) l2^n ]]
          const powTex = (l, n = 'n') => l === 1 ? '1' : l < 0 ? `(${l})^${n}` : `${l}^${n}`;
          const l1n = powTex(l1);
          const l2n = powTex(l2);
          const e11 = `${p + 1 === 1 ? '' : p + 1 === -1 ? '-' : p + 1}${l1n} ${termTex(-p, l2n)}`;
          const e12 = `${p}(${l2n} - ${l1n})`;
          const e21 = `${p + 1 === 1 ? '' : `${p + 1}`}(${l1n} - ${l2n})`;
          const e22 = `${termTex(-p, l1n, true)} ${p + 1 > 0 ? `+ ${p + 1 === 1 ? '' : p + 1}${l2n}` : `- ${Math.abs(p + 1)}${l2n}`}`;

          return {
            section: 'B',
            sectionLabel: 'Section B 長題目',
            marks: 8,
            difficulty: '挑戰',
            ref: '參考 2014-Q12 / 2024-Q13 HKDSE',
            title: '矩陣對角化 $P^{-1}AP=D$ 及求任意正整數冪 $A^n$',
            statement: `
              <p>設 $A = \\begin{pmatrix} ${a11} & ${a12} \\\\ ${a21} & ${a22} \\end{pmatrix}$ 及 $P = \\begin{pmatrix} 1 & ${p} \\\\ 1 & ${p + 1} \\end{pmatrix}$。</p>
              <p>(a) 求 $P^{-1}$ 並計算 $P^{-1}AP$。（4 分）</p>
              <p>(b) 由此，對任意正整數 $n$，以 $n$ 表示 $A^n$。（4 分）</p>
            `,
            hint: `<p>(a) $P$ 的行列式恰好為 $1$，可用伴隨矩陣法求 $P^{-1}$，小心矩陣乘法順序；(b) 先寫出 $(P^{-1}AP)^n = P^{-1}A^n P = D^n$，再左乘 $P$ 及右乘 $P^{-1}$。</p>`,
            solution: `
              <p><strong>(a)</strong> $\\det(P) = 1(${p + 1}) - ${p}(1) = 1$，故 $P^{-1} = \\begin{pmatrix} ${p + 1} & ${-p} \\\\ -1 & 1 \\end{pmatrix}$。<br>
              計算得 $P^{-1}AP = \\begin{pmatrix} ${l1} & 0 \\\\ 0 & ${l2} \\end{pmatrix}$。</p>
              <p><strong>(b)</strong> 令 $D = \\begin{pmatrix} ${l1} & 0 \\\\ 0 & ${l2} \\end{pmatrix}$，由 $A = PDP^{-1}$ 得 $A^n = PD^nP^{-1} = \\begin{pmatrix} 1 & ${p} \\\\ 1 & ${p + 1} \\end{pmatrix}\\begin{pmatrix} ${l1n} & 0 \\\\ 0 & ${l2n} \\end{pmatrix}\\begin{pmatrix} ${p + 1} & ${-p} \\\\ -1 & 1 \\end{pmatrix} = \\begin{pmatrix} ${e11} & ${e12} \\\\ ${e21} & ${e22} \\end{pmatrix}$。</p>
            `,
            markingScheme: msTable([
              [`(a) $P^{-1} = \\begin{pmatrix} ${p + 1} & ${-p} \\\\ -1 & 1 \\end{pmatrix}$`, '1M+1A', '1M $\\frac{1}{\\det P}\\text{adj}(P)$'],
              [`$P^{-1}AP = \\begin{pmatrix} ${p + 1} & ${-p} \\\\ -1 & 1 \\end{pmatrix}\\begin{pmatrix} ${a11} & ${a12} \\\\ ${a21} & ${a22} \\end{pmatrix}\\begin{pmatrix} 1 & ${p} \\\\ 1 & ${p + 1} \\end{pmatrix} = \\begin{pmatrix} ${l1} & 0 \\\\ 0 & ${l2} \\end{pmatrix}$`, '1M+1A', ''],
              [`(b) 指出 $A^n = P D^n P^{-1} = P\\begin{pmatrix} ${l1n} & 0 \\\\ 0 & ${l2n} \\end{pmatrix}P^{-1}$`, '1M+1M', '1M 用 $(PDP^{-1})^n$；1M 寫出 $D^n$ 對角冪'],
              [`乘出最終矩陣：<br>$A^n = \\begin{pmatrix} ${e11} & ${e12} \\\\ ${e21} & ${e22} \\end{pmatrix}$`, '1M+1A', '']
            ])
          };
        }
      }
    ],

    vectors: [
      {
        key: 'vec-3d-cross-vol',
        name: '3D 向量分點、叉積面積、單位法向量與四面體體積',
        ref: '參考 2012-Q07 / 2014-Q08 / 2025-Q13 HKDSE',
        generate() {
          // Pick clean non-parallel A, B, C such that OA x OB != 0 and (OA x OB) . OC != 0
          const pairs = [
            [[1, 2, 1], [2, 1, -1], [1, -1, 3]],
            [[2, -1, 1], [1, 2, -2], [3, 1, 2]],
            [[1, -2, 2], [2, 1, -1], [1, 3, 1]],
            [[2, 1, -1], [1, -1, 2], [2, 2, 3]]
          ];
          const [A, B, C] = pick(pairs);
          const m = randInt(1, 3);
          const n = randInt(1, 3);
          // P divides AB in ratio m:n => OP = (n*OA + m*OB)/(m+n)
          const sumMn = m + n;
          const px = n * A[0] + m * B[0];
          const py = n * A[1] + m * B[1];
          const pz = n * A[2] + m * B[2];
          // Cross product N = OA x OB
          const nx = A[1] * B[2] - A[2] * B[1];
          const ny = A[2] * B[0] - A[0] * B[2];
          const nz = A[0] * B[1] - A[1] * B[0];
          const normSq = nx * nx + ny * ny + nz * nz;
          const normObj = sqrtTex(normSq);
          // Area of triangle OAB = norm / 2
          let areaTex;
          if (normObj.rad === 1) {
            areaTex = fracTex(normObj.out, 2);
          } else if (normObj.out % 2 === 0) {
            const half = normObj.out / 2;
            areaTex = `${half === 1 ? '' : half}\\sqrt{${normObj.rad}}`;
          } else {
            areaTex = `\\frac{${normObj.tex}}{2}`;
          }
          // Dot product N . C -> det
          const triple = Math.abs(nx * C[0] + ny * C[1] + nz * C[2]);
          const volTex = fracTex(triple, 6);

          const oaTex = vecTex(A[0], A[1], A[2]);
          const obTex = vecTex(B[0], B[1], B[2]);
          const ocTex = vecTex(C[0], C[1], C[2]);
          const opNumTex = vecTex(px, py, pz);
          const opTex = `\\frac{1}{${sumMn}}(${opNumTex})`;
          const nTex = vecTex(nx, ny, nz);

          return {
            section: 'B',
            sectionLabel: 'Section B 長題目',
            marks: 8,
            difficulty: '進階',
            ref: '參考 2014-Q08 / 2025-Q13 HKDSE',
            title: '空間點分點公式、叉積求三角形面積及四面體體積',
            statement: `
              <p>設 $O$ 為原點。點 $A$、$B$ 及 $C$ 的位置向量分別為 $\\overrightarrow{OA} = ${oaTex}$、$\\overrightarrow{OB} = ${obTex}$ 及 $\\overrightarrow{OC} = ${ocTex}$。</p>
              <p>(a) 點 $P$ 在線段 $AB$ 上且滿足 $AP : PB = ${m} : ${n}$，以 $\\mathbf{i}, \\mathbf{j}, \\mathbf{k}$ 表示 $\\overrightarrow{OP}$。（2 分）</p>
              <p>(b) 求 $\\overrightarrow{OA} \\times \\overrightarrow{OB}$，並求 $\\triangle OAB$ 的面積。（3 分）</p>
              <p>(c) 求四面體 $OABC$ 的體積。（3 分）</p>
            `,
            hint: `<p>(a) 分點公式注意交叉權重：$n\\overrightarrow{OA} + m\\overrightarrow{OB}$；(b) $\\triangle OAB$ 面積 $= \\frac{1}{2}|\\overrightarrow{OA} \\times \\overrightarrow{OB}|$；(c) 四面體體積 $= \\frac{1}{6}|(\\overrightarrow{OA} \\times \\overrightarrow{OB}) \\cdot \\overrightarrow{OC}|$。</p>`,
            solution: `
              <p><strong>(a)</strong> $\\overrightarrow{OP} = \\frac{${n}\\overrightarrow{OA} + ${m}\\overrightarrow{OB}}{${sumMn}} = ${opTex}$。</p>
              <p><strong>(b)</strong> $\\overrightarrow{OA} \\times \\overrightarrow{OB} = ${nTex}$，故面積 $= \\frac{1}{2}\\sqrt{(${nx})^2+(${ny})^2+(${nz})^2} = ${areaTex}$。</p>
              <p><strong>(c)</strong> 體積 $= \\frac{1}{6}|(${nTex}) \\cdot (${ocTex})| = \\frac{${triple}}{6} = ${volTex}$。</p>
            `,
            markingScheme: msTable([
              [`(a) $\\overrightarrow{OP} = \\frac{${n}(${oaTex}) + ${m}(${obTex})}{${sumMn}} = ${opTex}$`, '1M+1A', '常見錯：交叉權重顛倒'],
              [`(b) $\\overrightarrow{OA} \\times \\overrightarrow{OB} = \\begin{vmatrix} \\mathbf{i} & \\mathbf{j} & \\mathbf{k} \\\\ ${A[0]} & ${A[1]} & ${A[2]} \\\\ ${B[0]} & ${B[1]} & ${B[2]} \\end{vmatrix} = ${nTex}$`, '1M+1A', ''],
              [`$\\triangle OAB$ 面積 $= \\frac{1}{2}|\\overrightarrow{OA} \\times \\overrightarrow{OB}| = \\frac{1}{2}\\sqrt{${normSq}} = ${areaTex}$`, '1A', '漏乘 $\\frac{1}{2}$ 扣分'],
              [`(c) 體積 $= \\frac{1}{6}|(\\overrightarrow{OA} \\times \\overrightarrow{OB}) \\cdot \\overrightarrow{OC}|$`, '1M', '純量三重積公式（必須乘 $\\frac{1}{6}$）'],
              [`$= \\frac{1}{6}|(${nx})(${C[0]}) + (${ny})(${C[1]}) + (${nz})(${C[2]})| = ${volTex}$`, '1M+1A', '']
            ])
          };
        }
      },
      {
        key: 'vec-2d-perp',
        name: '平面幾何向量截點比例與垂直條件',
        ref: '參考 2013-Q10 / 2024-Q01 HKDSE',
        generate() {
          const la = pick([2, 4, 6]);
          const lb = pick([2, 4, 6]);
          // angle AOB = 60 deg => a . b = la * lb / 2
          const dotAB = (la * lb) / 2;
          const m = randInt(1, 3);
          const n = randInt(1, 3);
          // Point P divides AB in m:n => OP = (n a + m b)/(m+n)
          // Find k such that OQ = k a + b is perpendicular to AB = b - a:
          // (k a + b) . (b - a) = 0 => k (a.b - |a|^2) + (|b|^2 - a.b) = 0
          // => k = (|b|^2 - a.b) / (|a|^2 - a.b)
          // Ensure |a|^2 != a.b (ensure la != lb/2!)
          let la2 = la;
          if (la2 * la2 === dotAB) la2 = la === 2 ? 4 : 2;
          const dot2 = (la2 * lb) / 2;
          const numK = lb * lb - dot2;
          const denK = la2 * la2 - dot2;
          const kTex = fracTex(numK, denK);
          // Also |OP|^2 = (n^2 |a|^2 + 2mn (a.b) + m^2 |b|^2) / (m+n)^2
          const opNumSq = n * n * la2 * la2 + 2 * m * n * dot2 + m * m * lb * lb;
          const opDenSq = (m + n) * (m + n);
          const opMagSq = fracTex(opNumSq, opDenSq);

          return {
            section: 'A',
            sectionLabel: 'Section A 短題目',
            marks: 6,
            difficulty: '進階',
            ref: '參考 2013-Q10 / 2024-Q12 HKDSE',
            title: '平面幾何向量點積、分點模長與垂直參數求解',
            statement: `
              <p>在 $\\triangle OAB$ 中，設 $\\overrightarrow{OA} = \\mathbf{a}$ 及 $\\overrightarrow{OB} = \\mathbf{b}$，其中 $|\\mathbf{a}| = ${la2}$、$|\\mathbf{b}| = ${lb}$ 及 $\\angle AOB = 60^\\circ$。</p>
              <p>(a) 點 $P$ 在線段 $AB$ 上使得 $AP : PB = ${m} : ${n}$。以 $\\mathbf{a}$ 及 $\\mathbf{b}$ 表示 $\\overrightarrow{OP}$，並求 $|\\overrightarrow{OP}|^2$。（4 分）</p>
              <p>(b) 設點 $Q$ 滿足 $\\overrightarrow{OQ} = k\\mathbf{a} + \\mathbf{b}$。若 $OQ \\perp AB$，求實數 $k$ 的值。（2 分）</p>
            `,
            hint: `<p>(a) 先求 $\\mathbf{a}\\cdot\\mathbf{b} = |\\mathbf{a}||\\mathbf{b}|\\cos 60^\\circ$，再運用 $|\\mathbf{u}|^2 = \\mathbf{u}\\cdot\\mathbf{u}$ 展開；(b) 寫出 $\\overrightarrow{AB} = \\mathbf{b} - \\mathbf{a}$，令 $\\overrightarrow{OQ}\\cdot\\overrightarrow{AB} = 0$。</p>`,
            solution: `
              <p><strong>(a)</strong> $\\mathbf{a}\\cdot\\mathbf{b} = (${la2})(${lb})\\cos 60^\\circ = ${dot2}$。<br>
              $\\overrightarrow{OP} = \\frac{${n}\\mathbf{a} + ${m}\\mathbf{b}}{${m + n}}$，故 $|\\overrightarrow{OP}|^2 = \\frac{${n * n}|\\mathbf{a}|^2 + ${2 * m * n}(\\mathbf{a}\\cdot\\mathbf{b}) + ${m * m}|\\mathbf{b}|^2}{${opDenSq}} = ${opMagSq}$。</p>
              <p><strong>(b)</strong> $\\overrightarrow{AB} = \\mathbf{b} - \\mathbf{a}$，由 $(k\\mathbf{a} + \\mathbf{b})\\cdot(\\mathbf{b} - \\mathbf{a}) = 0$ 得 $k(${dot2} - ${la2 * la2}) + (${lb * lb} - ${dot2}) = 0 \\implies k = ${kTex}$。</p>
            `,
            markingScheme: msTable([
              [`(a) $\\mathbf{a}\\cdot\\mathbf{b} = ${la2}\\cdot ${lb}\\cos 60^\\circ = ${dot2}$`, '1A', ''],
              [`$\\overrightarrow{OP} = \\frac{${n}\\mathbf{a} + ${m}\\mathbf{b}}{${m + n}}$`, '1A', ''],
              [`$|\\overrightarrow{OP}|^2 = \\frac{1}{${opDenSq}}(${n}\\mathbf{a} + ${m}\\mathbf{b})\\cdot(${n}\\mathbf{a} + ${m}\\mathbf{b}) = ${opMagSq}$`, '1M+1A', '1M 展開點積平方'],
              [`(b) $(k\\mathbf{a} + \\mathbf{b})\\cdot(\\mathbf{b} - \\mathbf{a}) = 0 \\implies k(${-denK}) + ${numK} = 0$`, '1M', '利用垂直向量點積為 $0$'],
              [`解得 $k = ${kTex}$`, '1A', '']
            ])
          };
        }
      }
    ]
  };

  let genSeq = 0;

  function listTemplates(topicId) {
    const list = TEMPLATES[topicId] || [];
    return list.map(t => ({ key: t.key, name: t.name, ref: t.ref }));
  }

  function generateForTopic(topicId, templateKey = 'random') {
    const pool = TEMPLATES[topicId] || [];
    if (pool.length === 0) return null;
    const tpl = templateKey && templateKey !== 'random'
      ? (pool.find(t => t.key === templateKey) || pick(pool))
      : pick(pool);
    const data = tpl.generate();
    genSeq += 1;
    const seqStr = String(genSeq).padStart(2, '0');
    return {
      id: `gen-${topicId}-${Date.now().toString(36)}-${genSeq}`,
      topicId,
      code: `SIM-${seqStr}`,
      isGenerated: true,
      isOfficialDse: false,
      templateKey: tpl.key,
      templateRef: data.ref || tpl.ref,
      section: data.section,
      sectionLabel: data.sectionLabel,
      marks: data.marks,
      difficulty: data.difficulty,
      title: data.title,
      statement: data.statement,
      hint: data.hint,
      solution: data.solution,
      markingScheme: data.markingScheme,
      markingTip: `參考評分來源：${data.ref || tpl.ref}（M 分為方法分，A 分為答案分，漏寫必要步驟或常數 $C$ 會扣分）。`
    };
  }

  window.M2QuestionGenerator = {
    listTemplates,
    generateForTopic
  };
})();
