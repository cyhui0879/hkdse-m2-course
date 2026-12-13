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
  function msTable(rows, lang = 'zh') {
    const body = rows.map(r => (
      `<tr><td>${r[0]}</td><td>${r[1] || ''}</td><td>${r[2] || ''}</td></tr>`
    )).join('');
    const heads = lang === 'en'
      ? ['Solution', 'Marks', 'Remarks']
      : ['參考評分步驟 (Solution)', '分數', 'DSE 評分備註'];
    return `<table class="ms-table"><thead><tr><th>${heads[0]}</th><th>${heads[1]}</th><th>${heads[2]}</th></tr></thead><tbody>${body}</tbody></table>`;
  }

  function makeBilingualItem({ section, marks, diffKey, refZh, refEn, zh, en }) {
    const secLabelZh = section === 'A' ? 'Section A 短題目' : 'Section B 長題目';
    const secLabelEn = section === 'A' ? 'Section A Short Questions' : 'Section B Long Questions';
    const diffZh = { base: '基礎', inter: '進階', hard: '挑戰' }[diffKey] || '進階';
    const diffEn = { base: 'Foundation', inter: 'Intermediate', hard: 'Challenging' }[diffKey] || 'Intermediate';
    return {
      section,
      sectionLabel: secLabelZh,
      marks,
      difficulty: diffZh,
      ref: refZh,
      title: zh.title,
      statement: zh.statement,
      hint: zh.hint,
      solution: zh.solution,
      markingScheme: msTable(zh.ms, 'zh'),
      en: {
        sectionLabel: secLabelEn,
        difficulty: diffEn,
        templateRef: refEn,
        title: en.title,
        statement: en.statement,
        hint: en.hint,
        solution: en.solution,
        markingScheme: msTable(en.ms, 'en'),
        markingTip: `Reference: ${refEn} ('M' marks for method, 'A' marks for accuracy; omitting essential steps or constant C deducts marks).`
      }
    };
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
        nameEn: 'Polynomial Series PMI & Partial Sum',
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
          const midCoef = rhsC + 6;
          const endConst = 6 * (1 + c);
          const nextRhsC = rhsC + 2;

          return makeBilingualItem({
            section: 'A', marks: 7, diffKey: 'inter',
            refZh: '參考 2018-Q06 / 2020-Q05 HKDSE',
            refEn: 'Ref: 2018-Q06 / 2020-Q05 HKDSE',
            zh: {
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
                &= \\frac{m+1}{6}\\left(2m^2 + ${midCoef}m + ${endConst}\\right) = \\frac{(m+1)(m+2)(2(m+1)+${rhsC})}{6}
                \\end{aligned}$<br>
                由數學歸納法原理，對所有正整數 $n$ 該等式成立。</p>
                <p><strong>(b)</strong> $\\displaystyle \\sum_{k=${a}}^{${b}} \\frac{k(k+${c})}{${p * q}} = \\frac{1}{${p * q}}(${sb} - ${sa1}) = ${ansTex}$。</p>
              `,
              ms: [
                [`當 $n=1$ 時，左方 $= 1(${1 + c}) = ${rhs1}$，右方 $= \\frac{1\\cdot 2\\cdot ${rhsTop}}{6} = ${rhs1}$。<br>∴ 命題對 $n=1$ 成立。`, '1', '必須清楚驗證左右兩方'],
                [`假設對某正整數 $m$ 成立：$\\displaystyle \\sum_{k=1}^m k(k+${c}) = \\frac{m(m+1)(2m+${rhsC})}{6}$。`, '1M', '必須寫明「某正整數 $m$」'],
                [`當 $n=m+1$ 時：<br>$\\displaystyle \\sum_{k=1}^{m+1} k(k+${c}) = \\frac{m(m+1)(2m+${rhsC})}{6} + (m+1)(m+${c + 1})$<br>$\\displaystyle = \\frac{m+1}{6}\\left(2m^2 + ${midCoef}m + ${endConst}\\right) = \\frac{(m+1)(m+2)(2m+${nextRhsC})}{6}$`, '1M+1A', '1M 引用歸納假設；1A 正確因式分解'],
                ['由數學歸納法原理，命題對所有正整數 $n$ 成立。', '1', '完整總結句'],
                [`(b) 利用 (a) 計算 $\\sum_{k=1}^{${b}} k(k+${c}) = ${sb}$ 或 $\\sum_{k=1}^{${a - 1}} k(k+${c}) = ${sa1}$。<br>$\\displaystyle \\sum_{k=${a}}^{${b}} \\frac{k(k+${c})}{${p * q}} = \\frac{1}{${p * q}}(${sb} - ${sa1}) = ${ansTex}$`, '1M+1A', `常見錯：誤減 $\\sum_{k=1}^{${a}}$ 而漏去 $k=${a}$ 項`]
              ]
            },
            en: {
              title: `Prove $\\sum_{k=1}^n k(k+${c})$ by Mathematical Induction & Evaluate Partial Sum`,
              statement: `
                <p>(a) Using mathematical induction, prove that for all positive integers $n$,</p>
                <p>$$\\sum_{k=1}^n k(k+${c}) = \\frac{n(n+1)(2n+${rhsC})}{6}.$$</p>
                <p>(b) Hence, evaluate $\\displaystyle \\sum_{k=${a}}^{${b}} \\left(\\frac{k}{${p}}\\right)\\left(\\frac{k+${c}}{${q}}\\right)$. (7 marks)</p>
              `,
              hint: `<p>(a) Factor out $\\frac{m+1}{6}$ in the inductive step and factorize the quadratic into $(m+2)(2m+${nextRhsC})$. (b) Express the sum from $k=${a}$ as $\\sum_{k=1}^{${b}} - \\sum_{k=1}^{${a - 1}}$.</p>`,
              solution: `
                <p><strong>(a)</strong> For $n = 1$, LHS $= 1(1+${c}) = ${rhs1}$ and RHS $= \\frac{1(2)(${rhsTop})}{6} = ${rhs1}$. Thus the statement holds for $n=1$.</p>
                <p>Assume the statement is true for some positive integer $m$, i.e. $\\displaystyle \\sum_{k=1}^m k(k+${c}) = \\frac{m(m+1)(2m+${rhsC})}{6}$.</p>
                <p>For $n = m+1$:<br>
                $\\begin{aligned}
                \\sum_{k=1}^{m+1} k(k+${c}) &= \\frac{m(m+1)(2m+${rhsC})}{6} + (m+1)(m+${c + 1}) \\\\
                &= \\frac{m+1}{6}\\left(2m^2 + ${midCoef}m + ${endConst}\\right) = \\frac{(m+1)(m+2)(2(m+1)+${rhsC})}{6}.
                \\end{aligned}$<br>
                By mathematical induction, the statement is true for all positive integers $n$.</p>
                <p><strong>(b)</strong> $\\displaystyle \\sum_{k=${a}}^{${b}} \\frac{k(k+${c})}{${p * q}} = \\frac{1}{${p * q}}(${sb} - ${sa1}) = ${ansTex}$.</p>
              `,
              ms: [
                [`For $n=1$, LHS $= 1(${1 + c}) = ${rhs1}$ and RHS $= \\frac{1\\cdot 2\\cdot ${rhsTop}}{6} = ${rhs1}$.<br>So the statement holds for $n=1$.`, '1', 'Check both LHS and RHS'],
                [`Assume $\\displaystyle \\sum_{k=1}^m k(k+${c}) = \\frac{m(m+1)(2m+${rhsC})}{6}$ for some positive integer $m$.`, '1M', 'State "for some positive integer"'],
                [`For $n=m+1$:<br>$\\displaystyle \\sum_{k=1}^{m+1} k(k+${c}) = \\frac{m(m+1)(2m+${rhsC})}{6} + (m+1)(m+${c + 1})$<br>$\\displaystyle = \\frac{m+1}{6}\\left(2m^2 + ${midCoef}m + ${endConst}\\right) = \\frac{(m+1)(m+2)(2m+${nextRhsC})}{6}$`, '1M+1A', '1M for induction assumption'],
                ['By mathematical induction, the statement is true for all positive integers $n$.', '1', ''],
                [`(b) Using (a): $\\displaystyle \\frac{1}{${p * q}}\\left(\\sum_{k=1}^{${b}} - \\sum_{k=1}^{${a - 1}}\\right) = \\frac{1}{${p * q}}(${sb} - ${sa1}) = ${ansTex}$`, '1M+1A', `Common error: subtracting $\\sum_{k=1}^{${a}}$`]
              ]
            }
          });
        }
      },
      {
        key: 'pmi-telescoping',
        name: '分式乘積求和 PMI 與倍數級數',
        nameEn: 'Telescoping Fraction Series PMI',
        ref: '參考 2013-Q03 / 2019-Q05 HKDSE',
        generate() {
          const d = pick([2, 3, 4]);
          const M = pick([6, 10, 12, 15, 20]);
          const a = randInt(15, 40);
          const b = a + randInt(30, 70);
          const sh = d - 1;
          const num1 = b * (d * (a - 1) + 1) - (a - 1) * (d * b + 1);
          const den1 = (d * b + 1) * (d * (a - 1) + 1);
          const ansTex = fracTex(M * num1, den1);

          return makeBilingualItem({
            section: 'A', marks: 6, diffKey: 'base',
            refZh: '參考 2013-Q03 / 2019-Q05 HKDSE',
            refEn: 'Ref: 2013-Q03 / 2019-Q05 HKDSE',
            zh: {
              title: `數學歸納法證明分式級數 $\\sum \\frac{1}{(${d}k-${sh})(${d}k+1)}$`,
              statement: `
                <p>(a) 利用數學歸納法，證明對於所有正整數 $n$，</p>
                <p>$$\\sum_{k=1}^n \\frac{1}{(${d}k-${sh})(${d}k+1)} = \\frac{n}{${d}n+1} \\text{。}$$</p>
                <p>(b) 由此，求 $\\displaystyle \\sum_{k=${a}}^{${b}} \\frac{${M}}{(${d}k-${sh})(${d}k+1)}$ 的值。（6 分）</p>
              `,
              hint: `<p>(a) 通分時抽出分母公因式 $(${d}m+1)(${d}m+${d + 1})$，將分子分解因式並約去 $(${d}m+1)$；(b) 分拆成 $k=1$ 到 $${b}$ 與 $k=1$ 到 $${a - 1}$ 之差。</p>`,
              solution: `
                <p><strong>(a)</strong> 當 $n=1$ 時，左方 $= \\frac{1}{${d + 1}}$，右方 $= \\frac{1}{${d + 1}}$，命題成立。</p>
                <p>假設對某正整數 $m$ 成立：$\\displaystyle \\sum_{k=1}^m \\frac{1}{(${d}k-${sh})(${d}k+1)} = \\frac{m}{${d}m+1}$。當 $n=m+1$ 時，左方 $= \\frac{${d}m^2 + ${d + 1}m + 1}{(${d}m+1)(${d}m+${d + 1})} = \\frac{m+1}{${d}(m+1)+1}$。由數學歸納法得證。</p>
                <p><strong>(b)</strong> 原式 $= ${M}\\left(\\frac{${b}}{${d * b + 1}} - \\frac{${a - 1}}{${d * (a - 1) + 1}}\\right) = ${ansTex}$。</p>
              `,
              ms: [
                [`驗證 $n=1$：左方 $= \\frac{1}{${d + 1}}$，右方 $= \\frac{1}{${d + 1}}$。故命題對 $n=1$ 成立。`, '1', ''],
                [`假設命題對某正整數 $m$ 成立：$\\displaystyle \\sum_{k=1}^m \\frac{1}{(${d}k-${sh})(${d}k+1)} = \\frac{m}{${d}m+1}$。`, '1M', ''],
                [`當 $n=m+1$ 時：<br>$\\displaystyle = \\frac{m(${d}m+${d + 1}) + 1}{(${d}m+1)(${d}m+${d + 1})} = \\frac{(${d}m+1)(m+1)}{(${d}m+1)(${d}(m+1)+1)} = \\frac{m+1}{${d}(m+1)+1}$`, '1M+1A', '必須展示因式分解並約簡'],
                ['由數學歸納法原理，等式對所有正整數 $n$ 成立。', '1', '須依前面各步完全正確方給分'],
                [`(b) $\\displaystyle = ${M}\\left(\\sum_{k=1}^{${b}} - \\sum_{k=1}^{${a - 1}}\\right) = ${M}\\left(\\frac{${b}}{${d * b + 1}} - \\frac{${a - 1}}{${d * (a - 1) + 1}}\\right) = ${ansTex}$`, '1M+1A', '1M 正確套用分差式；1A 最簡分數']
              ]
            },
            en: {
              title: `Prove $\\sum \\frac{1}{(${d}k-${sh})(${d}k+1)}$ by Induction & Evaluate Partial Sum`,
              statement: `
                <p>(a) Prove, by mathematical induction, that for all positive integers $n$,</p>
                <p>$$\\sum_{k=1}^n \\frac{1}{(${d}k-${sh})(${d}k+1)} = \\frac{n}{${d}n+1}.$$</p>
                <p>(b) Using (a), evaluate $\\displaystyle \\sum_{k=${a}}^{${b}} \\frac{${M}}{(${d}k-${sh})(${d}k+1)}$. (6 marks)</p>
              `,
              hint: `<p>(a) Combine terms over $(${d}m+1)(${d}m+${d + 1})$, factorize the numerator, and cancel $(${d}m+1)$. (b) Split as ${M} times the difference of sums to ${b} and ${a - 1}.</p>`,
              solution: `
                <p><strong>(a)</strong> For $n=1$, LHS $= \\frac{1}{${d + 1}} =$ RHS. Assume it holds for $n=m$. For $n=m+1$,<br>
                LHS $= \\frac{m}{${d}m+1} + \\frac{1}{(${d}m+1)(${d}m+${d + 1})} = \\frac{(${d}m+1)(m+1)}{(${d}m+1)(${d}(m+1)+1)} = \\frac{m+1}{${d}(m+1)+1}$.<br>
                By mathematical induction, the statement holds for all positive integers $n$.</p>
                <p><strong>(b)</strong> Sum $= ${M}\\left(\\frac{${b}}{${d * b + 1}} - \\frac{${a - 1}}{${d * (a - 1) + 1}}\\right) = ${ansTex}$.</p>
              `,
              ms: [
                [`Verify $n=1$: LHS $= \\frac{1}{${d + 1}}$, RHS $= \\frac{1}{${d + 1}}$. Statement holds for $n=1$.`, '1', ''],
                [`Assume $\\displaystyle \\sum_{k=1}^m \\frac{1}{(${d}k-${sh})(${d}k+1)} = \\frac{m}{${d}m+1}$ for some positive integer $m$.`, '1M', ''],
                [`For $n=m+1$: $\\displaystyle \\frac{m(${d}m+${d + 1})+1}{(${d}m+1)(${d}m+${d + 1})} = \\frac{(${d}m+1)(m+1)}{(${d}m+1)(${d}(m+1)+1)} = \\frac{m+1}{${d}(m+1)+1}$`, '1M+1A', 'Show factorization explicitly'],
                ['By mathematical induction, the statement is true for all positive integers $n$.', '1', ''],
                [`(b) $\\displaystyle = ${M}\\left(\\frac{${b}}{${d * b + 1}} - \\frac{${a - 1}}{${d * (a - 1) + 1}}\\right) = ${ansTex}$`, '1M+1A', '1M for using (a); 1A exact fraction']
              ]
            }
          });
        }
      },
      {
        key: 'pmi-alt',
        name: '交錯正負號級數 PMI 與分區間求和',
        nameEn: 'Alternating Square Series PMI',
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

          return makeBilingualItem({
            section: 'A', marks: 6, diffKey: 'inter',
            refZh: '參考 2022-Q03 / 2025-Q05 HKDSE',
            refEn: 'Ref: 2022-Q03 / 2025-Q05 HKDSE',
            zh: {
              title: `交錯平方級數 $\\sum (-1)^k ${p}k^2$ 的數學歸納法證明`,
              statement: `
                <p>(a) 利用數學歸納法，證明對於所有正整數 $n$，</p>
                <p>$$\\sum_{k=1}^n (-1)^k ${p}k^2 = \\frac{(-1)^n ${p}n(n+1)}{2} \\text{。}$$</p>
                <p>(b) 由此，求 $\\displaystyle \\sum_{k=${lo}}^{${hi}} (-1)^k ${p}k^2$。（6 分）</p>
              `,
              hint: `<p>(a) 在歸納步驟中抽出 $(-1)^{m+1} ${p}(m+1)$，留意 $-\\frac{m}{2} + (m+1) = \\frac{m+2}{2}$；(b) 注意上下標奇偶性以確定 $(-1)^n$ 的正負號。</p>`,
              solution: `
                <p><strong>(a)</strong> 當 $n=1$ 時，左方 $= -${p} =$ 右方，成立。假設對某正整數 $m$ 成立，則當 $n=m+1$ 時，左方 $= (-1)^{m+1}${p}(m+1)\\left(-\\frac{m}{2}+m+1\\right) = \\frac{(-1)^{m+1}${p}(m+1)(m+2)}{2}$。由數學歸納法得證。</p>
                <p><strong>(b)</strong> 原式 $= (${sumHi}) - (${sumLoMinus}) = ${total}$。</p>
              `,
              ms: [
                [`當 $n=1$ 時，左方 $= -${p}$，右方 $= -${p}$。故命題對 $n=1$ 成立。`, '1', ''],
                [`假設命題對某正整數 $m$ 成立：$\\displaystyle \\sum_{k=1}^m (-1)^k ${p}k^2 = \\frac{(-1)^m ${p}m(m+1)}{2}$。`, '1M', ''],
                [`當 $n=m+1$ 時，運用假設並抽出 $(-1)^{m+1}${p}(m+1)$：<br>$\\displaystyle = \\frac{(-1)^{m+1}${p}(m+1)(m+2)}{2}$`, '1M+1A', '留意 $(-1)^m = -(-1)^{m+1}$'],
                ['由數學歸納法，等式對所有正整數 $n$ 成立。', '1', ''],
                [`(b) $= \\sum_{k=1}^{${hi}} (-1)^k ${p}k^2 - \\sum_{k=1}^{${lo - 1}} (-1)^k ${p}k^2 = (${sumHi}) - (${sumLoMinus}) = ${total}$`, '1M+1A', `注意 ${hi} 與 ${lo - 1} 皆為奇數`]
              ]
            },
            en: {
              title: `Prove Alternating Series $\\sum (-1)^k ${p}k^2$ by Induction`,
              statement: `
                <p>(a) Using mathematical induction, prove that for all positive integers $n$,</p>
                <p>$$\\sum_{k=1}^n (-1)^k ${p}k^2 = \\frac{(-1)^n ${p}n(n+1)}{2}.$$</p>
                <p>(b) Hence, evaluate $\\displaystyle \\sum_{k=${lo}}^{${hi}} (-1)^k ${p}k^2$. (6 marks)</p>
              `,
              hint: `<p>(a) Factor out $(-1)^{m+1}${p}(m+1)$ and note $(-1)^m = -(-1)^{m+1}$. (b) Check the parity of ${hi} and ${lo - 1} carefully.</p>`,
              solution: `
                <p><strong>(a)</strong> When $n=1$, LHS $= -${p} =$ RHS. Assume it holds for $n=m$. For $n=m+1$,<br>
                $\\sum_{k=1}^{m+1}(-1)^k ${p}k^2 = (-1)^{m+1}${p}(m+1)\\left(-\\frac{m}{2}+m+1\\right) = \\frac{(-1)^{m+1}${p}(m+1)(m+2)}{2}$.<br>
                By mathematical induction, it holds for all positive integers $n$.</p>
                <p><strong>(b)</strong> Sum $= \\sum_{k=1}^{${hi}} - \\sum_{k=1}^{${lo - 1}} = (${sumHi}) - (${sumLoMinus}) = ${total}$.</p>
              `,
              ms: [
                [`For $n=1$, LHS $= -${p}$ and RHS $= -${p}$. Statement holds for $n=1$.`, '1', ''],
                [`Assume $\\displaystyle \\sum_{k=1}^m (-1)^k ${p}k^2 = \\frac{(-1)^m ${p}m(m+1)}{2}$ for some positive integer $m$.`, '1M', ''],
                [`For $n=m+1$, factor out $(-1)^{m+1}${p}(m+1)$ to obtain $\\displaystyle \\frac{(-1)^{m+1}${p}(m+1)(m+2)}{2}$`, '1M+1A', 'Use $(-1)^m = -(-1)^{m+1}$'],
                ['By mathematical induction, the statement holds for all positive integers $n$.', '1', ''],
                [`(b) $= \\sum_{k=1}^{${hi}} (-1)^k ${p}k^2 - \\sum_{k=1}^{${lo - 1}} (-1)^k ${p}k^2 = (${sumHi}) - (${sumLoMinus}) = ${total}$`, '1M+1A', `Note both ${hi} and ${lo - 1} are odd`]
              ]
            }
          });
        }
      }
    ],

    binomial: [
      {
        key: 'bin-coeff-pair',
        name: '雙括號乘積係數反推 (n, a)',
        nameEn: 'Find Unknowns (n, a) in Binomial Product',
        ref: '參考 2025-Q01 / 2013-Q02 HKDSE',
        generate() {
          const n = randInt(5, 9);
          const a = pick([-4, -3, -2, 2, 3, 4]);
          const m = pick([-3, -2, -1, 1, 2, 3]);
          const c1 = n * a + m;
          const c2 = (n * (n - 1) * a * a) / 2 + m * n * a;
          const mTerm = constTermTex(m);
          const expTex = `(1 ${termTex(m, 'x')})(1 ${termTex(a, 'x')})^n`;
          const diffC = c1 - m;

          return makeBilingualItem({
            section: 'A', marks: 5, diffKey: 'base',
            refZh: '參考 2025-Q01 / 2013-Q02 HKDSE',
            refEn: 'Ref: 2025-Q01 / 2013-Q02 HKDSE',
            zh: {
              title: `二項式乘積 $${expTex}$ 展開式中的未知數求解`,
              statement: `<p>設 $n$ 為正整數及 $a$ 為非零常數。在 $${expTex}$ 的展開式中，$x$ 的係數為 $${c1}$，且 $x^2$ 的係數為 $${c2}$。求 $n$ 及 $a$ 的值。（5 分）</p>`,
              hint: `<p>先將 $(1 ${termTex(a, 'x')})^n$ 展開至 $x^2$ 項並保留「$+ \\cdots$」，再與 $(1 ${termTex(m, 'x')})$ 相乘以列出 $x$ 及 $x^2$ 係數的聯立方程。</p>`,
              solution: `
                <p>將 $(1 ${termTex(a, 'x')})^n$ 展開至 $x^2$ 項：$(1 ${termTex(a, 'x')})^n = 1 + nax + \\frac{n(n-1)}{2}a^2 x^2 + \\cdots$</p>
                <p>比較係數得 $na ${mTerm} = ${c1} \\implies na = ${diffC}$，及 $\\frac{n-1}{2n}(${diffC})^2 + ${m}(${diffC}) = ${c2}$。解得 $n = ${n}$，$a = ${a}$。</p>
              `,
              ms: [
                [`$(1 ${termTex(a, 'x')})^n = 1 + C_1^n (ax) + C_2^n (ax)^2 + \\cdots = 1 + nax + \\frac{n(n-1)}{2}a^2x^2 + \\cdots$`, '1M', '展開式正確（展開至 $x^2$ 項）'],
                [`比較係數：<br>$na ${mTerm} = ${c1}$<br>$\\frac{n(n-1)}{2}a^2 + ${wrapNeg(m)}na = ${c2}$`, '1M+1A', '1M 列方程；1A 兩條關係皆正確'],
                [`將 $na = ${diffC}$ 代入第二式得 $\\frac{n-1}{2n}(${diffC * diffC}) = ${c2 - m * diffC}$`, '1M', '消去 $a$ 化成只含 $n$ 的方程（若跳步驟或扣 1M）'],
                [`解得 $n = ${n}$ 及 $a = ${a}$。`, '1A', '兩者皆正確方給分']
              ]
            },
            en: {
              title: `Find $n$ and $a$ from Coefficients of $${expTex}$`,
              statement: `<p>Let $n$ be a positive integer and $a$ be a non-zero constant. In the expansion of $${expTex}$, the coefficient of $x$ is $${c1}$ and the coefficient of $x^2$ is $${c2}$. Find $n$ and $a$. (5 marks)</p>`,
              hint: `<p>Expand $(1 ${termTex(a, 'x')})^n$ up to the $x^2$ term, multiply by $(1 ${termTex(m, 'x')})$, and equate coefficients of $x$ and $x^2$.</p>`,
              solution: `
                <p>$(1 ${termTex(a, 'x')})^n = 1 + nax + \\frac{n(n-1)}{2}a^2 x^2 + \\cdots$</p>
                <p>Comparing coefficients gives $na ${mTerm} = ${c1} \\implies na = ${diffC}$ and $\\frac{n-1}{2n}(${diffC})^2 + ${m}(${diffC}) = ${c2}$. Solving yields $n = ${n}$ and $a = ${a}$.</p>
              `,
              ms: [
                [`$(1 ${termTex(a, 'x')})^n = 1 + C_1^n (ax) + C_2^n (ax)^2 + \\cdots = 1 + nax + \\frac{n(n-1)}{2}a^2x^2 + \\cdots$`, '1M', 'Expand up to $x^2$ term'],
                [`Equating coefficients: $na ${mTerm} = ${c1}$ and $\\frac{n(n-1)}{2}a^2 + ${wrapNeg(m)}na = ${c2}$`, '1M+1A', ''],
                [`Eliminating $a$: $\\frac{n-1}{2n}(${diffC * diffC}) = ${c2 - m * diffC}$`, '1M', 'Withhold 1M if skipped'],
                [`$n = ${n}$ and $a = ${a}$`, '1A', 'For both correct']
              ]
            }
          });
        }
      },
      {
        key: 'bin-product-term',
        name: '高次多項式與分式二項式交叉係數',
        nameEn: 'Cross-Term Coefficient in Product Expansion',
        ref: '參考 2018-Q02 / 2021-Q03 HKDSE',
        generate() {
          const deg = pick([4, 5]);
          const p = pick([-3, -2, -1, 1, 2, 3]);
          const q = pick([-3, -2, 2, 3]);
          const targetPow = deg === 4 ? 2 : 3;
          const comb = (n, k) => (k === 0 ? 1 : k === 1 ? n : k === 2 ? (n * (n - 1)) / 2 : k === 3 ? (n * (n - 1) * (n - 2)) / 6 : k === 4 ? n : 1);
          const cDeg = 1;
          const cMid = comb(deg, 2) * p * p;
          const cLow = comb(deg, 4) * Math.pow(p, 4);
          const ans = cDeg * (q * q) + cMid * (2 * q) + cLow * 1;
          const inner2 = `\\left(x ${constTermTex(q) === '' ? '' : (q < 0 ? `- \\frac{${Math.abs(q)}}{x}` : `+ \\frac{${q}}{x}`)}\\right)^2`;
          const inner2Exp = `x^2 ${constTermTex(2 * q)} + \\frac{${q * q}}{x^2}`;
          const pExpParts = [];
          for (let k = 0; k <= deg; k++) {
            const c = comb(deg, k) * Math.pow(p, k);
            const pw = deg - k;
            const v = pw === 0 ? '' : pw === 1 ? 'x' : `x^${pw}`;
            pExpParts.push(v ? termTex(c, v, pExpParts.length === 0) : constTermTex(c, pExpParts.length === 0));
          }

          return makeBilingualItem({
            section: 'A', marks: 5, diffKey: 'base',
            refZh: '參考 2018-Q02 / 2021-Q03 HKDSE',
            refEn: 'Ref: 2018-Q02 / 2021-Q03 HKDSE',
            zh: {
              title: `展開式 $(x ${constTermTex(p)})^${deg}${inner2}$ 中 $x^${targetPow}$ 的係數`,
              statement: `<p>求 $(x ${constTermTex(p)})^${deg}${inner2}$ 的展開式中 $x^${targetPow}$ 的係數。（5 分）</p>`,
              hint: `<p>先各自展開兩個二項式括號，再逐一找出相乘後指數合計為 $${targetPow}$ 的所有交叉項（共 3 組），切忌漏掉常數項或負指數項。</p>`,
              solution: `
                <p>$(x ${constTermTex(p)})^${deg} = ${pExpParts.join('')}$，且 ${inner2} $= ${inner2Exp}$。</p>
                <p>$x^${targetPow}$ 的係數 $= (${cDeg})(${q * q}) + (${cMid})(${2 * q}) + (${cLow})(1) = ${ans}$。</p>
              `,
              ms: [
                [`$(x ${constTermTex(p)})^${deg} = ${pExpParts.join('')}$`, '1M+1A', '1M 運用二項式定理；1A 展開式正確'],
                [`${inner2} $= ${inner2Exp}$`, '1M', '正確展開含 $x^{-2}$ 的括號'],
                [`$x^${targetPow}$ 的係數 $= (${cDeg})(${q * q}) + (${cMid})(${2 * q}) + (${cLow})(1)$`, '1M', '必須顯示交叉項乘積和（跳步驟將被扣 1M）'],
                [`$= ${ans}$`, '1A', '']
              ]
            },
            en: {
              title: `Coefficient of $x^${targetPow}$ in $(x ${constTermTex(p)})^${deg}${inner2}$`,
              statement: `<p>Find the coefficient of $x^${targetPow}$ in the expansion of $(x ${constTermTex(p)})^${deg}${inner2}$. (5 marks)</p>`,
              hint: `<p>Expand both brackets first, then collect all three pairs of terms whose powers sum to $${targetPow}$.</p>`,
              solution: `
                <p>$(x ${constTermTex(p)})^${deg} = ${pExpParts.join('')}$ and ${inner2} $= ${inner2Exp}$.</p>
                <p>Coefficient of $x^${targetPow}$ $= (${cDeg})(${q * q}) + (${cMid})(${2 * q}) + (${cLow})(1) = ${ans}$.</p>
              `,
              ms: [
                [`$(x ${constTermTex(p)})^${deg} = ${pExpParts.join('')}$`, '1M+1A', ''],
                [`${inner2} $= ${inner2Exp}$`, '1M', ''],
                [`Coefficient of $x^${targetPow}$ $= (${cDeg})(${q * q}) + (${cMid})(${2 * q}) + (${cLow})(1)$`, '1M', 'Withhold 1M if skipped'],
                [`$= ${ans}$`, '1A', '']
              ]
            }
          });
        }
      }
    ],

    trigonometry: [
      {
        key: 'trig-half-angle-eq',
        name: '三角恆等式證明與倍角／半角方程',
        nameEn: 'Trig Identity Proof & Half-Angle Equation',
        ref: '參考 2024-Q04 / 2022-Q02 HKDSE',
        generate() {
          const k = pick([3, 5]);
          const halfSum = (k + 1) / 2;

          return makeBilingualItem({
            section: 'A', marks: 5, diffKey: 'inter',
            refZh: '參考 2024-Q04 / 2022-Q02 HKDSE',
            refEn: 'Ref: 2024-Q04 / 2022-Q02 HKDSE',
            zh: {
              title: `證明 $\\csc 2x - \\cot 2x = \\tan x$ 與解三角方程 ($k=${k}$)`,
              statement: `
                <p>(a) 證明對於所有使表達式有定義的 $x$，$\\csc 2x - \\cot 2x = \\tan x$。</p>
                <p>(b) 由此，解方程 $(\\csc ${2 * k}\\theta - \\cot ${2 * k}\\theta)(\\csc 2\\theta - \\cot 2\\theta) = 1$，其中 $0 &lt; \\theta &lt; \\frac{\\pi}{2}$。（5 分）</p>
              `,
              hint: `<p>(a) 先改寫成 $\\sin 2x$ 與 $\\cos 2x$ 並利用二倍角公式；(b) 將結果化成 $\\tan(${k}\\theta)\\tan\\theta = 1$，再移項利用 $\\cos(${k + 1}\\theta)=0$ 求解。</p>`,
              solution: `
                <p><strong>(a)</strong> $\\csc 2x - \\cot 2x = \\frac{1 - \\cos 2x}{\\sin 2x} = \\frac{2\\sin^2 x}{2\\sin x\\cos x} = \\tan x$。</p>
                <p><strong>(b)</strong> $\\tan ${k}\\theta \\tan\\theta = 1 \\implies \\cos(${k + 1}\\theta) = 0$。在 $0 &lt; ${k + 1}\\theta &lt; ${halfSum}\\pi$ 內，${k === 3 ? '解得 $\\theta = \\frac{\\pi}{8}$ 或 $\\frac{3\\pi}{8}$' : '解得 $\\theta = \\frac{\\pi}{12}, \\frac{\\pi}{4}$ 或 $\\frac{5\\pi}{12}$'}（皆使原式有定義）。</p>
              `,
              ms: [
                ['(a) $\\csc 2x - \\cot 2x = \\frac{1-\\cos 2x}{\\sin 2x} = \\frac{2\\sin^2 x}{2\\sin x\\cos x} = \\tan x$', '1M+1', '1M 二倍角化簡；1 完成證明'],
                [`(b) 運用 (a) 得 $\\tan ${k}\\theta \\tan\\theta = 1$`, '1M', `留意無定義點（$\\sin 2\\theta=0$ 或 $\\sin ${2 * k}\\theta=0$）須剔除`],
                [`$\\cos(${k + 1}\\theta) = 0$`, '1M', '運用餘弦複角公式'],
                [k === 3 ? '解得 $\\theta = \\frac{\\pi}{8}$ 或 $\\frac{3\\pi}{8}$' : '解得 $\\theta = \\frac{\\pi}{12},\\ \\frac{\\pi}{4}$ 或 $\\frac{5\\pi}{12}$', '1A', '遺漏任一解皆不得 A 分']
              ]
            },
            en: {
              title: `Prove $\\csc 2x - \\cot 2x = \\tan x$ & Solve Trig Equation ($k=${k}$)`,
              statement: `
                <p>(a) Prove that $\\csc 2x - \\cot 2x = \\tan x$ for all $x$ where both sides are defined.</p>
                <p>(b) Hence, solve $(\\csc ${2 * k}\\theta - \\cot ${2 * k}\\theta)(\\csc 2\\theta - \\cot 2\\theta) = 1$ for $0 &lt; \\theta &lt; \\frac{\\pi}{2}$. (5 marks)</p>
              `,
              hint: `<p>(a) Convert to $\\sin 2x, \\cos 2x$ and apply double-angle identities. (b) Rewrite as $\\tan ${k}\\theta\\tan\\theta = 1$ and rearrange to $\\cos(${k + 1}\\theta) = 0$.</p>`,
              solution: `
                <p><strong>(a)</strong> $\\csc 2x - \\cot 2x = \\frac{1 - \\cos 2x}{\\sin 2x} = \\frac{2\\sin^2 x}{2\\sin x\\cos x} = \\tan x$.</p>
                <p><strong>(b)</strong> By (a), $\\tan ${k}\\theta \\tan\\theta = 1 \\implies \\cos(${k + 1}\\theta) = 0$ with $0 &lt; ${k + 1}\\theta &lt; ${halfSum}\\pi$. Thus ${k === 3 ? '$\\theta = \\frac{\\pi}{8}$ or $\\frac{3\\pi}{8}$' : '$\\theta = \\frac{\\pi}{12}, \\frac{\\pi}{4}$ or $\\frac{5\\pi}{12}$'} (all valid).</p>
              `,
              ms: [
                ['(a) $\\csc 2x - \\cot 2x = \\frac{1-\\cos 2x}{\\sin 2x} = \\frac{2\\sin^2 x}{2\\sin x\\cos x} = \\tan x$', '1M+1', ''],
                [`(b) By (a), $\\tan ${k}\\theta \\tan\\theta = 1$`, '1M', `Check $\\sin 2\\theta \\neq 0$ and $\\sin ${2 * k}\\theta \\neq 0$`],
                [`$\\cos(${k + 1}\\theta) = 0$`, '1M', 'Compound angle identity'],
                [k === 3 ? '$\\theta = \\frac{\\pi}{8}$ or $\\frac{3\\pi}{8}$' : '$\\theta = \\frac{\\pi}{12},\\ \\frac{\\pi}{4}$ or $\\frac{5\\pi}{12}$', '1A', 'All roots required']
              ]
            }
          });
        }
      },
      {
        key: 'trig-ratio-compound',
        name: '三角正切比值恆等式與平移解方程',
        nameEn: 'Tan/Cot Ratio Identity & Shifted Equation',
        ref: '參考 2018-Q03 / 2023-Q04 HKDSE',
        generate() {
          const cases = [
            { aTex: '\\frac{5\\pi}{18}', bTex: '\\frac{\\pi}{9}', sumTex: '\\frac{7\\pi}{18}', ansTex: '\\frac{\\pi}{18}', cotAnsTex: '\\frac{5\\pi}{9}' },
            { aTex: '\\frac{7\\pi}{24}', bTex: '\\frac{\\pi}{8}', sumTex: '\\frac{5\\pi}{12}', ansTex: '\\frac{\\pi}{24}', cotAnsTex: '\\frac{13\\pi}{24}' },
            { aTex: '\\frac{\\pi}{4}', bTex: '\\frac{\\pi}{12}', sumTex: '\\frac{\\pi}{3}', ansTex: '\\frac{\\pi}{12}', cotAnsTex: '\\frac{7\\pi}{12}' }
          ];
          const chosen = pick(cases);
          const useCot = Math.random() < 0.5;
          if (!useCot) {
            return makeBilingualItem({
              section: 'A', marks: 5, diffKey: 'inter',
              refZh: '參考 2018-Q03 HKDSE', refEn: 'Ref: 2018-Q03 HKDSE',
              zh: {
                title: '正切倍比恆等式與解平移三角方程',
                statement: `<p>(a) 已知 $\\tan A = 3\\tan B$，證明 $\\sin(A+B) = 2\\sin(A-B)$。</p><p>(b) 由此，解方程 $\\tan\\left(x + ${chosen.aTex}\\right) = 3\\tan\\left(x + ${chosen.bTex}\\right)$，其中 $0 \\le x \\le \\frac{\\pi}{2}$。（5 分）</p>`,
                hint: `<p>(a) 改寫為 $\\sin A\\cos B = 3\\cos A\\sin B$；(b) 設 $A = x + ${chosen.aTex}, B = x + ${chosen.bTex}$，注意 $A - B = \\frac{\\pi}{6}$。</p>`,
                solution: `<p><strong>(a)</strong> $\\sin A\\cos B = 3\\cos A\\sin B \\implies \\sin(A+B) = 4\\cos A\\sin B = 2\\sin(A-B)$。</p><p><strong>(b)</strong> $\\sin\\left(2x + ${chosen.sumTex}\\right) = 2\\sin\\frac{\\pi}{6} = 1 \\implies x = ${chosen.ansTex}$。</p>`,
                ms: [
                  ['(a) $\\frac{\\sin A}{\\cos A} = \\frac{3\\sin B}{\\cos B} \\implies \\sin A\\cos B = 3\\cos A\\sin B$', '1M', ''],
                  ['展示 $\\sin(A+B) = 4\\cos A\\sin B = 2\\sin(A-B)$', '1', ''],
                  [`(b) 套用 (a) 得 $\\sin\\left(2x + ${chosen.sumTex}\\right) = 2\\sin\\frac{\\pi}{6} = 1$`, '1M+1M', ''],
                  [`$x = ${chosen.ansTex}$`, '1A', '']
                ]
              },
              en: {
                title: 'Tangent Ratio Identity & Shifted Trig Equation',
                statement: `<p>(a) Given that $\\tan A = 3\\tan B$, prove that $\\sin(A+B) = 2\\sin(A-B)$.</p><p>(b) Hence, solve $\\tan\\left(x + ${chosen.aTex}\\right) = 3\\tan\\left(x + ${chosen.bTex}\\right)$ for $0 \\le x \\le \\frac{\\pi}{2}$. (5 marks)</p>`,
                hint: `<p>(a) Convert to $\\sin A\\cos B = 3\\cos A\\sin B$. (b) Let $A = x + ${chosen.aTex}$ and $B = x + ${chosen.bTex}$, so $A - B = \\frac{\\pi}{6}$.</p>`,
                solution: `<p><strong>(a)</strong> $\\sin A\\cos B = 3\\cos A\\sin B$, so $\\sin(A+B) = 4\\cos A\\sin B = 2\\sin(A-B)$.</p><p><strong>(b)</strong> $\\sin\\left(2x + ${chosen.sumTex}\\right) = 2\\sin\\frac{\\pi}{6} = 1 \\implies x = ${chosen.ansTex}$.</p>`,
                ms: [
                  ['(a) $\\sin A\\cos B = 3\\cos A\\sin B$', '1M', ''],
                  ['Show $\\sin(A+B) = 4\\cos A\\sin B = 2\\sin(A-B)$', '1', ''],
                  [`(b) Apply (a): $\\sin\\left(2x + ${chosen.sumTex}\\right) = 2\\sin\\frac{\\pi}{6} = 1$`, '1M+1M', ''],
                  [`$x = ${chosen.ansTex}$`, '1A', '']
                ]
              }
            });
          } else {
            return makeBilingualItem({
              section: 'A', marks: 5, diffKey: 'inter',
              refZh: '參考 2018-Q03 HKDSE', refEn: 'Ref: 2018-Q03 HKDSE',
              zh: {
                title: '餘切倍比恆等式與解平移三角方程',
                statement: `<p>(a) 已知 $\\cot A = 3\\cot B$，證明 $\\sin(A+B) = 2\\sin(B-A)$。</p><p>(b) 由此，解方程 $\\cot\\left(x + ${chosen.aTex}\\right) = 3\\cot\\left(x + ${chosen.bTex}\\right)$，其中 $0 \\le x \\le \\pi$。（5 分）</p>`,
                hint: `<p>(a) 改寫成 $3\\sin A\\cos B = \\cos A\\sin B$；(b) 注意 $B - A = -\\frac{\\pi}{6}$，取 $2x + ${chosen.sumTex} = \\frac{3\\pi}{2}$。</p>`,
                solution: `<p><strong>(a)</strong> $3\\sin A\\cos B = \\cos A\\sin B \\implies \\sin(A+B) = 4\\sin A\\cos B = 2\\sin(B-A)$。</p><p><strong>(b)</strong> $\\sin\\left(2x + ${chosen.sumTex}\\right) = -1 \\implies x = ${chosen.cotAnsTex}$。</p>`,
                ms: [
                  ['(a) $\\frac{\\cos A}{\\sin A} = \\frac{3\\cos B}{\\sin B} \\implies 3\\sin A\\cos B = \\cos A\\sin B$', '1M', ''],
                  ['展示 $\\sin(A+B) = 4\\sin A\\cos B = 2\\sin(B-A)$', '1', ''],
                  [`(b) 設代換得 $\\sin\\left(2x + ${chosen.sumTex}\\right) = -1$`, '1M+1M', ''],
                  [`$x = ${chosen.cotAnsTex}$`, '1A', '']
                ]
              },
              en: {
                title: 'Cotangent Ratio Identity & Shifted Trig Equation',
                statement: `<p>(a) Given that $\\cot A = 3\\cot B$, prove that $\\sin(A+B) = 2\\sin(B-A)$.</p><p>(b) Hence, solve $\\cot\\left(x + ${chosen.aTex}\\right) = 3\\cot\\left(x + ${chosen.bTex}\\right)$ for $0 \\le x \\le \\pi$. (5 marks)</p>`,
                hint: `<p>(a) Rewrite as $3\\sin A\\cos B = \\cos A\\sin B$. (b) Note $B - A = -\\frac{\\pi}{6}$, giving $2x + ${chosen.sumTex} = \\frac{3\\pi}{2}$.</p>`,
                solution: `<p><strong>(a)</strong> $3\\sin A\\cos B = \\cos A\\sin B$, so $\\sin(A+B) = 4\\sin A\\cos B = 2\\sin(B-A)$.</p><p><strong>(b)</strong> $\\sin\\left(2x + ${chosen.sumTex}\\right) = -1 \\implies x = ${chosen.cotAnsTex}$.</p>`,
                ms: [
                  ['(a) $3\\sin A\\cos B = \\cos A\\sin B$', '1M', ''],
                  ['Show $\\sin(A+B) = 4\\sin A\\cos B = 2\\sin(B-A)$', '1', ''],
                  [`(b) By (a), $\\sin\\left(2x + ${chosen.sumTex}\\right) = -1$`, '1M+1M', ''],
                  [`$x = ${chosen.cotAnsTex}$`, '1A', '']
                ]
              }
            });
          }
        }
      }
    ],

    limits: [
      {
        key: 'lim-trig-exp',
        name: '三角極限與自然底數 e 極限計算',
        nameEn: 'Trigonometric Limits & Limits Involving e',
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

          return makeBilingualItem({
            section: 'A', marks: 6, diffKey: 'base',
            refZh: '參考 HKDSE 極限標準題型', refEn: 'Ref: HKDSE Standard Limits Archetype',
            zh: {
              title: '重要三角極限與底數 $e$ 極限計算',
              statement: `<p>求下列各極限的值：</p><p>(a) $\\displaystyle \\lim_{x \\to 0} \\frac{1 - \\cos ${a}x}{${b === 1 ? '' : b}x^2}$；</p><p>(b) $\\displaystyle \\lim_{x \\to \\infty} \\left(1 ${innerSign}\\right)^{${p}x ${constTermTex(q)}}$。（6 分）</p>`,
              hint: `<p>(a) 利用 $1 - \\cos ${a}x = 2\\sin^2\\left(\\frac{${a}x}{2}\\right)$ 配湊 $\\lim_{\\theta\\to 0}\\frac{\\sin\\theta}{\\theta}=1$；(b) 先分拆常數次方 ${q}$，再令 $u = \\frac{${mStr}x}{${k}}$。</p>`,
              solution: `<p><strong>(a)</strong> 原極限 $= \\frac{2}{${b}}\\left(${fracTex(a, 2)}\\right)^2 = ${ansA}$。</p><p><strong>(b)</strong> 原極限 $= ${ansB} \\cdot 1 = ${ansB}$。</p>`,
              ms: [
                [`(a) 使用半角／二倍角公式 $1 - \\cos ${a}x = 2\\sin^2\\left(${fracTex(a, 2)}x\\right)$`, '1M', ''],
                [`配湊 $\\left(\\frac{\\sin(\\alpha x)}{\\alpha x}\\right)^2$ 並得 $${ansA}$`, '1M+1A', '1M 運用極限公式；1A 最簡分數'],
                [`(b) 將指數改寫為 $\\left[\\left(1 ${innerSign}\\right)^{\\frac{${mStr}x}{${k}}}\\right]^{${expPow}} \\left(1 ${innerSign}\\right)^{${q}}$`, '1M', `拆開常數冪 ${q}`],
                [`引用 $\\lim_{u\\to\\pm\\infty}\\left(1+\\frac{1}{u}\\right)^u = e$ 及常數冪極限 $= 1$`, '1M', ''],
                [`$= ${ansB}$`, '1A', '']
              ]
            },
            en: {
              title: 'Trigonometric Limits & Limits Involving $e$',
              statement: `<p>Evaluate the following limits:</p><p>(a) $\\displaystyle \\lim_{x \\to 0} \\frac{1 - \\cos ${a}x}{${b === 1 ? '' : b}x^2}$;</p><p>(b) $\\displaystyle \\lim_{x \\to \\infty} \\left(1 ${innerSign}\\right)^{${p}x ${constTermTex(q)}}$. (6 marks)</p>`,
              hint: `<p>(a) Rewrite $1 - \\cos ${a}x = 2\\sin^2\\left(\\frac{${a}x}{2}\\right)$. (b) Split off the constant power ${q} and substitute $u = \\frac{${mStr}x}{${k}}$.</p>`,
              solution: `<p><strong>(a)</strong> Limit $= \\frac{2}{${b}}\\left(${fracTex(a, 2)}\\right)^2 = ${ansA}$.</p><p><strong>(b)</strong> Limit $= ${ansB} \\cdot 1 = ${ansB}$.</p>`,
              ms: [
                [`(a) Write $1 - \\cos ${a}x = 2\\sin^2\\left(${fracTex(a, 2)}x\\right)$`, '1M', ''],
                [`$= ${ansA}$`, '1M+1A', 'Using $\\lim_{\\theta\\to 0}\\frac{\\sin\\theta}{\\theta}=1$'],
                [`(b) Express as $\\left[\\left(1 ${innerSign}\\right)^{\\frac{${mStr}x}{${k}}}\\right]^{${expPow}} \\left(1 ${innerSign}\\right)^{${q}}$`, '1M', ''],
                [`Use $\\lim_{u\\to\\pm\\infty}(1+\\frac{1}{u})^u = e$ and $(1 ${innerSign})^{${q}} \\to 1$`, '1M', ''],
                [`$= ${ansB}$`, '1A', '']
              ]
            }
          });
        }
      },
      {
        key: 'lim-radical-asymp',
        name: '根式無窮極限與斜漸近線求解',
        nameEn: 'Irrational Infinity Limit & Oblique Asymptotes',
        ref: '參考 HKDSE 漸近線與極限經典題',
        generate() {
          const k = pick([2, 3, 4, 5]);
          const c = pick([-3, 1, 5, 7]);
          const a = pick([1, 2, 3]);
          const p = pick([-2, -1, 1, 2, 3]);
          const m = pick([-3, -1, 2, 4]);
          const r = pick([-4, -2, 3, 5]);
          const B = m - a * p;
          const C = r - m * p;
          const numTex = formatPolyFromTerms([[a, 'x^2'], [B, 'x'], [C, '']]);
          const denTex = `x ${constTermTex(-p)}`;
          const asympTex = formatPolyFromTerms([[a, 'x'], [m, '']]);

          return makeBilingualItem({
            section: 'A', marks: 6, diffKey: 'inter',
            refZh: '參考 HKDSE 極限與漸近線標準題型', refEn: 'Ref: HKDSE Limits & Asymptotes',
            zh: {
              title: '根式分母有理化極限及有理函數漸近線',
              statement: `<p>(a) 求 $\\displaystyle \\lim_{x \\to +\\infty} \\left(\\sqrt{x^2 ${termTex(2 * k, 'x')} ${constTermTex(c)}} - x\\right)$。</p><p>(b) 設 $f(x) = \\frac{${numTex}}{${denTex}}$，利用極限求曲線 $y = f(x)$ 的所有漸近線方程。（6 分）</p>`,
              hint: `<p>(a) 乘以共軛根式後上下同除 $x$；(b) 先長除法改寫成 $${asympTex} + \\frac{${r}}{${denTex}}$。</p>`,
              solution: `<p><strong>(a)</strong> 上下同乘共軛根式並除 $x$ 得 $\\frac{${2 * k}}{1+1} = ${k}$。</p><p><strong>(b)</strong> 鉛垂漸近線 $x = ${p}$；因 $f(x) = ${asympTex} + \\frac{${r}}{${denTex}}$，斜漸近線 $y = ${asympTex}$。</p>`,
              ms: [
                [`(a) 乘以共軛式得 $\\displaystyle \\lim_{x\\to+\\infty} \\frac{${2 * k}x ${constTermTex(c)}}{\\sqrt{x^2 ${termTex(2 * k, 'x')} ${constTermTex(c)}} + x}$`, '1M', '有理化分子'],
                [`分子分母同除 $x$ 得 $${k}$`, '1M+1A', ''],
                [`(b) 鉛垂漸近線：$x = ${p}$`, '1A', '必須清楚寫出為漸近線方程'],
                [`改寫為 $f(x) = ${asympTex} + \\frac{${r}}{${denTex}}$ 並驗證極限為 $0$`, '1M', ''],
                [`斜漸近線：$y = ${asympTex}$`, '1A', '沒有水平漸近線']
              ]
            },
            en: {
              title: 'Irrational Infinity Limit & Asymptotes of Rational Function',
              statement: `<p>(a) Evaluate $\\displaystyle \\lim_{x \\to +\\infty} \\left(\\sqrt{x^2 ${termTex(2 * k, 'x')} ${constTermTex(c)}} - x\\right)$.</p><p>(b) Let $f(x) = \\frac{${numTex}}{${denTex}}$. Find all asymptotes of the graph of $y = f(x)$. (6 marks)</p>`,
              hint: `<p>(a) Rationalize the numerator and divide top and bottom by $x$. (b) Perform long division first: $f(x) = ${asympTex} + \\frac{${r}}{${denTex}}$.</p>`,
              solution: `<p><strong>(a)</strong> Rationalizing and dividing by $x$ yields $\\frac{${2 * k}}{1+1} = ${k}$.</p><p><strong>(b)</strong> Vertical asymptote: $x = ${p}$. Since $f(x) = ${asympTex} + \\frac{${r}}{${denTex}}$, oblique asymptote: $y = ${asympTex}$.</p>`,
              ms: [
                [`(a) Rationalize: $\\displaystyle \\lim_{x\\to+\\infty} \\frac{${2 * k}x ${constTermTex(c)}}{\\sqrt{x^2 ${termTex(2 * k, 'x')} ${constTermTex(c)}} + x}$`, '1M', ''],
                [`Divide top and bottom by $x$ to get $${k}$`, '1M+1A', ''],
                [`(b) Vertical asymptote: $x = ${p}$`, '1A', ''],
                [`Write $f(x) = ${asympTex} + \\frac{${r}}{${denTex}}$ and check limit as $x\\to\\pm\\infty$`, '1M', ''],
                [`Oblique asymptote: $y = ${asympTex}$`, '1A', '']
              ]
            }
          });
        }
      }
    ],

    differentiation: [
      {
        key: 'diff-first-principles',
        name: '從基本原理求導數（分式／根式／指數三角）',
        nameEn: 'Differentiation from First Principles',
        ref: '參考 2012-Q01 / 2021-Q01 / 2022-Q01 HKDSE',
        generate() {
          const mode = randInt(0, 2);
          if (mode === 0) {
            const a = pick([1, 2, 3, 4]);
            const b = pick([1, 2, 3]);
            const c = pick([1, 2, 3, 5]);
            const twoAb = -2 * a * b;
            const denStr = `${b === 1 ? '' : b}x^2 + ${c}`;
            const denHStr = `${b === 1 ? '' : b}(x+h)^2 + ${c}`;
            return makeBilingualItem({
              section: 'A', marks: 4, diffKey: 'base',
              refZh: '參考 2021-Q01 HKDSE', refEn: 'Ref: 2021-Q01 HKDSE',
              zh: {
                title: `基本原理求分式函數 $f(x) = \\frac{${a}}{${denStr}}$ 的導數`,
                statement: `<p>設 $f(x) = \\frac{${a}}{${denStr}}$。從基本原理求 $f'(x)$。（4 分）</p>`,
                hint: `<p>先通分計算 $f(x+h)-f(x)$，展開分子提取因子 $h$ 與分母約簡後才取極限 $h \\to 0$。</p>`,
                solution: `<p>$\\displaystyle f'(x) = \\lim_{h\\to 0}\\frac{${-a * b}(2xh+h^2)}{h(${denHStr})(${denStr})} = \\frac{${twoAb}x}{(${denStr})^2}$。</p>`,
                ms: [
                  [`$f'(x) = \\lim_{h\\to 0}\\frac{\\frac{${a}}{${denHStr}} - \\frac{${a}}{${denStr}}}{h}$`, '1M', '正確寫出基本原理定義式'],
                  [`通分整理為 $\\displaystyle \\lim_{h\\to 0}\\frac{${-a * b}(2xh + h^2)}{h(${denHStr})(${denStr})}$`, '1A', ''],
                  [`約去 $h$ 並寫出 $\\displaystyle \\lim_{h\\to 0}\\frac{${-a * b}(2x+h)}{(${denHStr})(${denStr})}$`, '1M', '若跳過約去 $h$ 的極限步驟扣 1M'],
                  [`$= \\frac{${twoAb}x}{(${denStr})^2}$`, '1A', '']
                ]
              },
              en: {
                title: `Differentiate $f(x) = \\frac{${a}}{${denStr}}$ from First Principles`,
                statement: `<p>Let $f(x) = \\frac{${a}}{${denStr}}$. Find $f'(x)$ from first principles. (4 marks)</p>`,
                hint: `<p>Combine the fractions in $f(x+h)-f(x)$, factor out $h$, cancel $h$, and then take $h \\to 0$.</p>`,
                solution: `<p>$\\displaystyle f'(x) = \\lim_{h\\to 0}\\frac{${-a * b}(2xh+h^2)}{h(${denHStr})(${denStr})} = \\frac{${twoAb}x}{(${denStr})^2}$.</p>`,
                ms: [
                  [`$f'(x) = \\lim_{h\\to 0}\\frac{\\frac{${a}}{${denHStr}} - \\frac{${a}}{${denStr}}}{h}$`, '1M', 'Definition of derivative'],
                  [`$\\displaystyle = \\lim_{h\\to 0}\\frac{${-a * b}(2xh + h^2)}{h(${denHStr})(${denStr})}$`, '1A', ''],
                  [`Cancel $h$: $\\displaystyle \\lim_{h\\to 0}\\frac{${-a * b}(2x+h)}{(${denHStr})(${denStr})}$`, '1M', 'Withhold 1M if this limit step is skipped'],
                  [`$= \\frac{${twoAb}x}{(${denStr})^2}$`, '1A', '']
                ]
              }
            });
          } else if (mode === 1) {
            const a = pick([2, 3, 4, 5]);
            const b = pick([1, 2, 3, 5, 7]);
            const simpAns = a % 2 === 0 ? ` = \\frac{${a / 2}}{\\sqrt{${a}x+${b}}}` : '';
            return makeBilingualItem({
              section: 'A', marks: 4, diffKey: 'base',
              refZh: '參考 2016-Q02 / 2022-Q01 HKDSE', refEn: 'Ref: 2016-Q02 / 2022-Q01 HKDSE',
              zh: {
                title: `基本原理求根式函數 $\\sqrt{${a}x+${b}}$ 的導數`,
                statement: `<p>從基本原理求 $\\frac{\\mathrm{d}}{\\mathrm{d}x}\\sqrt{${a}x+${b}}$。（4 分）</p>`,
                hint: `<p>將分子乘以共軛根式有理化後再約去 $h$。</p>`,
                solution: `<p>$\\displaystyle \\lim_{h\\to 0}\\frac{${a}h}{h(\\sqrt{${a}(x+h)+${b}}+\\sqrt{${a}x+${b}})} = \\frac{${a}}{2\\sqrt{${a}x+${b}}}${a % 2 === 0 ? ` = \\frac{${a / 2}}{\\sqrt{${a}x+${b}}}` : ''}$。</p>`,
                ms: [
                  [`$\\lim_{h\\to 0}\\frac{\\sqrt{${a}(x+h)+${b}} - \\sqrt{${a}x+${b}}}{h}$`, '1M', ''],
                  [`分子有理化得 $\\lim_{h\\to 0}\\frac{${a}h}{h\\left(\\sqrt{${a}x+${a}h+${b}} + \\sqrt{${a}x+${b}}\\right)}$`, '1M', '乘以共軛根式'],
                  [`約去 $h$ 得 $\\lim_{h\\to 0}\\frac{${a}}{\\sqrt{${a}x+${a}h+${b}} + \\sqrt{${a}x+${b}}}$`, '1M', '若跳過此步驟扣 1M'],
                  [`$= \\frac{${a}}{2\\sqrt{${a}x+${b}}}${simpAns}$`, '1A', '須約至最簡']
                ]
              },
              en: {
                title: `Differentiate $\\sqrt{${a}x+${b}}$ from First Principles`,
                statement: `<p>Find $\\frac{\\mathrm{d}}{\\mathrm{d}x}\\sqrt{${a}x+${b}}$ from first principles. (4 marks)</p>`,
                hint: `<p>Rationalize the numerator using the conjugate surd before cancelling $h$.</p>`,
                solution: `<p>$\\displaystyle \\lim_{h\\to 0}\\frac{${a}h}{h(\\sqrt{${a}(x+h)+${b}}+\\sqrt{${a}x+${b}})} = \\frac{${a}}{2\\sqrt{${a}x+${b}}}${a % 2 === 0 ? ` = \\frac{${a / 2}}{\\sqrt{${a}x+${b}}}` : ''}$.</p>`,
                ms: [
                  [`$\\lim_{h\\to 0}\\frac{\\sqrt{${a}(x+h)+${b}} - \\sqrt{${a}x+${b}}}{h}$`, '1M', ''],
                  [`Rationalize numerator: $\\lim_{h\\to 0}\\frac{${a}h}{h\\left(\\sqrt{${a}x+${a}h+${b}} + \\sqrt{${a}x+${b}}\\right)}$`, '1M', ''],
                  [`Cancel $h$: $\\lim_{h\\to 0}\\frac{${a}}{\\sqrt{${a}x+${a}h+${b}} + \\sqrt{${a}x+${b}}}$`, '1M', 'Withhold 1M if skipped'],
                  [`$= \\frac{${a}}{2\\sqrt{${a}x+${b}}}${simpAns}$`, '1A', 'Simplify']
                ]
              }
            });
          } else {
            const k = pick([2, 3, 4]);
            const isExp = Math.random() < 0.5;
            if (isExp) {
              return makeBilingualItem({
                section: 'A', marks: 4, diffKey: 'base',
                refZh: '參考 2012-Q01 HKDSE', refEn: 'Ref: 2012-Q01 HKDSE',
                zh: {
                  title: `基本原理求指數函數 $e^{${k}x}$ 的導數`,
                  statement: `<p>從基本原理求 $\\frac{\\mathrm{d}}{\\mathrm{d}x}\\left(e^{${k}x}\\right)$。（4 分）</p>`,
                  hint: `<p>抽出 $e^{${k}x}$ 後利用標準極限 $\\lim_{u\\to 0}\\frac{e^u - 1}{u} = 1$（配湊分母 ${k}h$）。</p>`,
                  solution: `<p>$\\lim_{h\\to 0}\\frac{e^{${k}(x+h)} - e^{${k}x}}{h} = ${k}e^{${k}x}\\lim_{h\\to 0}\\frac{e^{${k}h} - 1}{${k}h} = ${k}e^{${k}x}$。</p>`,
                  ms: [
                    [`$\\lim_{h\\to 0}\\frac{e^{${k}(x+h)} - e^{${k}x}}{h}$`, '1M', ''],
                    [`$= e^{${k}x}\\lim_{h\\to 0}\\frac{e^{${k}h}-1}{h}$`, '1M', '抽公因式'],
                    [`$= ${k}e^{${k}x}\\lim_{h\\to 0}\\frac{e^{${k}h}-1}{${k}h}$`, '1M', `若未顯示 $\\frac{e^{${k}h}-1}{${k}h}$ 扣 1M`],
                    [`$= ${k}e^{${k}x}$`, '1A', '']
                  ]
                },
                en: {
                  title: `Differentiate $e^{${k}x}$ from First Principles`,
                  statement: `<p>Find $\\frac{\\mathrm{d}}{\\mathrm{d}x}\\left(e^{${k}x}\\right)$ from first principles. (4 marks)</p>`,
                  hint: `<p>Factor out $e^{${k}x}$ and apply $\\lim_{u\\to 0}\\frac{e^u - 1}{u} = 1$ with $u = ${k}h$.</p>`,
                  solution: `<p>$\\lim_{h\\to 0}\\frac{e^{${k}(x+h)} - e^{${k}x}}{h} = ${k}e^{${k}x}\\lim_{h\\to 0}\\frac{e^{${k}h} - 1}{${k}h} = ${k}e^{${k}x}$.</p>`,
                  ms: [
                    [`$\\lim_{h\\to 0}\\frac{e^{${k}(x+h)} - e^{${k}x}}{h}$`, '1M', ''],
                    [`$= e^{${k}x}\\lim_{h\\to 0}\\frac{e^{${k}h}-1}{h}$`, '1M', ''],
                    [`$= ${k}e^{${k}x}\\lim_{h\\to 0}\\frac{e^{${k}h}-1}{${k}h}$`, '1M', `Withhold 1M if $\\frac{e^{${k}h}-1}{${k}h}$ is omitted`],
                    [`$= ${k}e^{${k}x}$`, '1A', '']
                  ]
                }
              });
            } else {
              return makeBilingualItem({
                section: 'A', marks: 4, diffKey: 'inter',
                refZh: '參考 2013-Q01 HKDSE', refEn: 'Ref: 2013-Q01 HKDSE',
                zh: {
                  title: `基本原理求三角函數 $\\sin ${k}x$ 的導數`,
                  statement: `<p>從基本原理求 $\\frac{\\mathrm{d}}{\\mathrm{d}x}(\\sin ${k}x)$。（4 分）</p>`,
                  hint: `<p>利用和差化積公式 $\\sin A - \\sin B = 2\\cos\\frac{A+B}{2}\\sin\\frac{A-B}{2}$，再配湊 $\\lim_{\\theta\\to 0}\\frac{\\sin\\theta}{\\theta}=1$。</p>`,
                  solution: `<p>$\\lim_{h\\to 0}\\frac{\\sin(${k}x+${k}h)-\\sin ${k}x}{h} = \\lim_{h\\to 0}\\frac{2\\cos\\left(${k}x + ${fracTex(k, 2)}h\\right)\\sin\\left(${fracTex(k, 2)}h\\right)}{h} = ${k}\\cos ${k}x$。</p>`,
                  ms: [
                    [`$\\lim_{h\\to 0}\\frac{\\sin ${k}(x+h) - \\sin ${k}x}{h}$`, '1M', ''],
                    [`和差化積得 $\\lim_{h\\to 0}\\frac{2\\cos\\left(${k}x + ${fracTex(k, 2)}h\\right)\\sin\\left(${fracTex(k, 2)}h\\right)}{h}$`, '1M', `或展開 $\\sin(${k}x+${k}h)$`],
                    [`配湊 $\\lim_{h\\to 0}\\frac{\\sin\\left(${fracTex(k, 2)}h\\right)}{${fracTex(k, 2)}h} = 1$`, '1M', '若跳過此步驟扣 1M'],
                    [`$= ${k}\\cos ${k}x$`, '1A', '']
                  ]
                },
                en: {
                  title: `Differentiate $\\sin ${k}x$ from First Principles`,
                  statement: `<p>Find $\\frac{\\mathrm{d}}{\\mathrm{d}x}(\\sin ${k}x)$ from first principles. (4 marks)</p>`,
                  hint: `<p>Use the sum-to-product identity $\\sin A - \\sin B = 2\\cos\\frac{A+B}{2}\\sin\\frac{A-B}{2}$ and $\\lim_{\\theta\\to 0}\\frac{\\sin\\theta}{\\theta}=1$.</p>`,
                  solution: `<p>$\\lim_{h\\to 0}\\frac{\\sin(${k}x+${k}h)-\\sin ${k}x}{h} = \\lim_{h\\to 0}\\frac{2\\cos\\left(${k}x + ${fracTex(k, 2)}h\\right)\\sin\\left(${fracTex(k, 2)}h\\right)}{h} = ${k}\\cos ${k}x$.</p>`,
                  ms: [
                    [`$\\lim_{h\\to 0}\\frac{\\sin ${k}(x+h) - \\sin ${k}x}{h}$`, '1M', ''],
                    [`Sum-to-product: $\\lim_{h\\to 0}\\frac{2\\cos\\left(${k}x + ${fracTex(k, 2)}h\\right)\\sin\\left(${fracTex(k, 2)}h\\right)}{h}$`, '1M', ''],
                    [`Use $\\lim_{h\\to 0}\\frac{\\sin\\left(${fracTex(k, 2)}h\\right)}{${fracTex(k, 2)}h} = 1$`, '1M', 'Withhold 1M if skipped'],
                    [`$= ${k}\\cos ${k}x$`, '1A', '']
                  ]
                }
              });
            }
          }
        }
      },
      {
        key: 'diff-higher-implicit',
        name: '高階導數常數關係與隱函數求導',
        nameEn: 'Higher-Order Derivatives & Implicit Differentiation',
        ref: '參考 2015-Q02 / 2024-Q02 HKDSE',
        generate() {
          const isHigher = Math.random() < 0.5;
          if (isHigher) {
            const a = pick([-2, -1, 1, 2]);
            const b = pick([1, 2, 3]);
            const trig = Math.random() < 0.5 ? 'sin' : 'cos';
            const fTex = `e^{${a === 1 ? '' : a === -1 ? '-' : a}x}\\${trig} ${b === 1 ? '' : b}x`;
            const p = -2 * a;
            const q = a * a + b * b;
            const cSin1 = trig === 'sin' ? a : -b;
            const cCos1 = trig === 'sin' ? b : a;
            const cSin2 = a * cSin1 - b * cCos1;
            const cCos2 = a * cCos1 + b * cSin1;
            const bStr = b === 1 ? '' : `${b}`;
            const expPart = `e^{${a === 1 ? '' : a === -1 ? '-' : a}x}`;
            const dyPoly = formatPolyFromTerms([[cSin1, `\\sin ${bStr}x`], [cCos1, `\\cos ${bStr}x`]]);
            const d2yPoly = formatPolyFromTerms([[cSin2, `\\sin ${bStr}x`], [cCos2, `\\cos ${bStr}x`]]);

            return makeBilingualItem({
              section: 'A', marks: 5, diffKey: 'inter',
              refZh: '參考 2015-Q02 HKDSE', refEn: 'Ref: 2015-Q02 HKDSE',
              zh: {
                title: '乘積法則高階導數與微分等式求常數 $(p, q)$',
                statement: `<p>設 $y = ${fTex}$。</p><p>(a) 求 $\\frac{\\mathrm{d}y}{\\mathrm{d}x}$ 及 $\\frac{\\mathrm{d}^2y}{\\mathrm{d}x^2}$。</p><p>(b) 若對所有實數 $x$ 皆有 $\\frac{\\mathrm{d}^2y}{\\mathrm{d}x^2} + p\\frac{\\mathrm{d}y}{\\mathrm{d}x} + qy = 0$，求常數 $p$ 及 $q$ 的值。（5 分）</p>`,
                hint: `<p>(a) 用乘積法則求一階與二階導數；(b) 代入等式並比較 $\\sin ${bStr}x$ 與 $\\cos ${bStr}x$ 係數為零。</p>`,
                solution: `<p><strong>(a)</strong> $\\frac{\\mathrm{d}y}{\\mathrm{d}x} = ${expPart}(${dyPoly})$；$\\frac{\\mathrm{d}^2y}{\\mathrm{d}x^2} = ${expPart}(${d2yPoly})$。</p><p><strong>(b)</strong> 比較係數解得 $p = ${p}$，$q = ${q}$。</p>`,
                ms: [
                  [`(a) $\\frac{\\mathrm{d}y}{\\mathrm{d}x} = ${expPart}(${dyPoly})$`, '1M+1A', '1M 乘積法則及鏈式法則'],
                  [`$\\frac{\\mathrm{d}^2y}{\\mathrm{d}x^2} = ${expPart}(${d2yPoly})$`, '1A', ''],
                  ['(b) 代入等式並比較 $\\sin$ 與 $\\cos$ 係數', '1M', ''],
                  [`解得 $p = ${p},\\ q = ${q}$`, '1A', '兩者皆正確方給分']
                ]
              },
              en: {
                title: 'Higher-Order Derivatives & Differential Identity for $(p, q)$',
                statement: `<p>Let $y = ${fTex}$.</p><p>(a) Find $\\frac{\\mathrm{d}y}{\\mathrm{d}x}$ and $\\frac{\\mathrm{d}^2y}{\\mathrm{d}x^2}$.</p><p>(b) If $\\frac{\\mathrm{d}^2y}{\\mathrm{d}x^2} + p\\frac{\\mathrm{d}y}{\\mathrm{d}x} + qy = 0$ for all real $x$, find the constants $p$ and $q$. (5 marks)</p>`,
                hint: `<p>(a) Apply the product and chain rules twice. (b) Substitute $y, y', y''$, factor out $${expPart}$, and equate coefficients of $\\sin ${bStr}x$ and $\\cos ${bStr}x$ to $0$.</p>`,
                solution: `<p><strong>(a)</strong> $\\frac{\\mathrm{d}y}{\\mathrm{d}x} = ${expPart}(${dyPoly})$ and $\\frac{\\mathrm{d}^2y}{\\mathrm{d}x^2} = ${expPart}(${d2yPoly})$.</p><p><strong>(b)</strong> Equating coefficients gives $p = ${p}$ and $q = ${q}$.</p>`,
                ms: [
                  [`(a) $\\frac{\\mathrm{d}y}{\\mathrm{d}x} = ${expPart}(${dyPoly})$`, '1M+1A', 'Product & chain rules'],
                  [`$\\frac{\\mathrm{d}^2y}{\\mathrm{d}x^2} = ${expPart}(${d2yPoly})$`, '1A', ''],
                  ['(b) Substitute into equation and compare $\\sin$ and $\\cos$ terms', '1M', ''],
                  [`$p = ${p},\\ q = ${q}$`, '1A', 'For both correct']
                ]
              }
            });
          } else {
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
            const g = gcd(numSlope, denSlope);
            const sn = (denSlope < 0 ? -numSlope : numSlope) / g;
            const sd = Math.abs(denSlope) / g;
            const lineRhs = sd * y0 - sn * x0;
            const lineLhs = formatPolyFromTerms([[-sn, 'x'], [sd, 'y']]);
            const curveTex = formatPolyFromTerms([[a, 'x^2'], [b, 'xy'], [c, 'y^2']]);

            return makeBilingualItem({
              section: 'A', marks: 5, diffKey: 'base',
              refZh: '參考 2014-Q04 / 2024-Q07 HKDSE', refEn: 'Ref: 2014-Q04 / 2024-Q07 HKDSE',
              zh: {
                title: '隱函數求導法與曲線切線方程',
                statement: `<p>設曲線 $C$ 的方程為 $${curveTex} = ${d}$。</p><p>(a) 以 $x$ 及 $y$ 表示 $\\frac{\\mathrm{d}y}{\\mathrm{d}x}$。</p><p>(b) 求 $C$ 在點 $(${x0}, ${y0})$ 處的切線方程。（5 分）</p>`,
                hint: `<p>$xy$ 項需用乘積法則，$y^2$ 項需用鏈式法則乘上 $\\frac{\\mathrm{d}y}{\\mathrm{d}x}$。</p>`,
                solution: `<p><strong>(a)</strong> $\\frac{\\mathrm{d}y}{\\mathrm{d}x} = \\frac{-(${2 * a}x ${termTex(b, 'y')})}{${b}x ${termTex(2 * c, 'y')}}$。</p><p><strong>(b)</strong> 斜率為 $${slopeTex}$，切線方程為 $${lineLhs} = ${lineRhs}$。</p>`,
                ms: [
                  [`(a) $${2 * a}x ${termTex(b, 'y')} ${termTex(b, 'x\\frac{\\mathrm{d}y}{\\mathrm{d}x}')} ${termTex(2 * c, 'y\\frac{\\mathrm{d}y}{\\mathrm{d}x}')} = 0$`, '1M+1A', '1M 乘積與鏈式法則'],
                  [`$\\frac{\\mathrm{d}y}{\\mathrm{d}x} = \\frac{-(${2 * a}x ${termTex(b, 'y')})}{${b}x ${termTex(2 * c, 'y')}}$`, '1A', ''],
                  [`(b) 代入 $(${x0}, ${y0})$ 得斜率 $= ${slopeTex}$`, '1M', ''],
                  [`切線方程為 $${lineLhs} = ${lineRhs}$`, '1A', '']
                ]
              },
              en: {
                title: 'Implicit Differentiation & Tangent Equation',
                statement: `<p>The equation of a curve $C$ is $${curveTex} = ${d}$.</p><p>(a) Express $\\frac{\\mathrm{d}y}{\\mathrm{d}x}$ in terms of $x$ and $y$.</p><p>(b) Find the equation of the tangent to $C$ at $(${x0}, ${y0})$. (5 marks)</p>`,
                hint: `<p>Differentiate $xy$ using the product rule and $y^2$ using the chain rule.</p>`,
                solution: `<p><strong>(a)</strong> $\\frac{\\mathrm{d}y}{\\mathrm{d}x} = \\frac{-(${2 * a}x ${termTex(b, 'y')})}{${b}x ${termTex(2 * c, 'y')}}$.</p><p><strong>(b)</strong> Slope $= ${slopeTex}$; tangent equation: $${lineLhs} = ${lineRhs}$.</p>`,
                ms: [
                  [`(a) $${2 * a}x ${termTex(b, 'y')} ${termTex(b, 'x\\frac{\\mathrm{d}y}{\\mathrm{d}x}')} ${termTex(2 * c, 'y\\frac{\\mathrm{d}y}{\\mathrm{d}x}')} = 0$`, '1M+1A', 'Product & chain rules'],
                  [`$\\frac{\\mathrm{d}y}{\\mathrm{d}x} = \\frac{-(${2 * a}x ${termTex(b, 'y')})}{${b}x ${termTex(2 * c, 'y')}}$`, '1A', ''],
                  [`(b) At $(${x0}, ${y0})$, slope $= ${slopeTex}$`, '1M', ''],
                  [`Tangent: $${lineLhs} = ${lineRhs}$`, '1A', '']
                ]
              }
            });
          }
        }
      }
    ],

    'app-diff': [
      {
        key: 'appdiff-curve-sketch',
        name: '漸近線、一階/二階符號檢驗與極值',
        nameEn: 'Asymptotes, Extrema & Inflection Test',
        ref: '參考 2018-Q08 / 2025-Q10 HKDSE',
        generate() {
          const a = pick([1, 2, 3]);
          const q = pick([-2, -1, 1, 2]);
          const p = pick([-2, -1, 0, 1, 2]);
          const B = -(p + q);
          const C = p * q + a * a;
          const numTex = formatPolyFromTerms([[1, 'x^2'], [B, 'x'], [C, '']]);
          const denTex = `x ${constTermTex(-q)}`;
          const obAsym = formatPolyFromTerms([[1, 'x'], [-p, '']]);
          const x1 = q - a;
          const x2 = q + a;
          const y1 = q - p - 2 * a;
          const y2 = q - p + 2 * a;

          return makeBilingualItem({
            section: 'B', marks: 9, diffKey: 'hard',
            refZh: '參考 2018-Q08 / 2025-Q10 HKDSE', refEn: 'Ref: 2018-Q08 / 2025-Q10 HKDSE',
            zh: {
              title: '有理函數漸近線、極值檢驗及拐點判斷',
              statement: `<p>考慮函數 $f(x) = \\frac{${numTex}}{${denTex}}$，其中 $x \\neq ${q}$。</p><p>(a) 求曲線 $y = f(x)$ 的所有漸近線方程。</p><p>(b) 求 $f'(x)$ 及 $f''(x)$。</p><p>(c) 求曲線 $y = f(x)$ 的極大點與極小點，並判斷曲線是否存在拐點。（9 分）</p>`,
              hint: `<p>先改寫為 $${obAsym} + \\frac{${a * a}}{${denTex}}$ 再求漸近線與導數；不可跨越 $x=${q}$ 取符號。</p>`,
              solution: `<p><strong>(a)</strong> 鉛垂漸近線：$x = ${q}$；斜漸近線：$y = ${obAsym}$。</p><p><strong>(b)</strong> $f'(x) = \\frac{(x ${constTermTex(-x1)})(x ${constTermTex(-x2)})}{(${denTex})^2}$；$f''(x) = \\frac{${2 * a * a}}{(${denTex})^3}$。</p><p><strong>(c)</strong> 極大點 $(${x1}, ${y1})$，極小點 $(${x2}, ${y2})$；因 $f''(x) \\neq 0$，曲線<strong>不存在拐點</strong>。</p>`,
              ms: [
                [`(a) 鉛垂漸近線：$x = ${q}$`, '1A', ''],
                [`將 $f(x) = ${obAsym} + \\frac{${a * a}}{${denTex}}$ 並論證 $\\lim_{x\\to\\pm\\infty}\\frac{${a * a}}{${denTex}} = 0$<br>∴ 斜漸近線為 $y = ${obAsym}$`, '1M+1A', ''],
                [`(b) $f'(x) = 1 - \\frac{${a * a}}{(${denTex})^2} = \\frac{(x ${constTermTex(-x1)})(x ${constTermTex(-x2)})}{(${denTex})^2}$`, '1M+1A', '1M 商法則或改寫後求導'],
                [`$f''(x) = \\frac{${2 * a * a}}{(${denTex})^3}$`, '1A', ''],
                [`(c) 令 $f'(x)=0 \\implies x=${x1}$ 或 $${x2}$；展示極值檢驗表或 $f''(${x1})&lt;0, f''(${x2})&gt;0$`, '1M', '未展示測試步驟不得 A 分'],
                [`極大點為 $(${x1}, ${y1})$，極小點為 $(${x2}, ${y2})$`, '1A', ''],
                [`因對所有定義域內 $x \\neq ${q}$ 皆有 $f''(x) \\neq 0$，且 $f(x)$ 在 $x=${q}$ 不連續，故無拐點`, '1A', `切勿把 $x=${q}$ 誤作拐點`]
              ]
            },
            en: {
              title: 'Asymptotes, Turning Points & Point of Inflexion Test',
              statement: `<p>Consider the function $f(x) = \\frac{${numTex}}{${denTex}}$, where $x \\neq ${q}$.</p><p>(a) Find all asymptotes of the graph of $y = f(x)$.</p><p>(b) Find $f'(x)$ and $f''(x)$.</p><p>(c) Find the maximum and minimum points of the graph of $y = f(x)$, and determine whether it has any point of inflexion. (9 marks)</p>`,
              hint: `<p>Rewrite as $f(x) = ${obAsym} + \\frac{${a * a}}{${denTex}}$ first. Never omit checking across the asymptote $x=${q}$.</p>`,
              solution: `<p><strong>(a)</strong> Vertical asymptote: $x = ${q}$; oblique asymptote: $y = ${obAsym}$.</p><p><strong>(b)</strong> $f'(x) = \\frac{(x ${constTermTex(-x1)})(x ${constTermTex(-x2)})}{(${denTex})^2}$ and $f''(x) = \\frac{${2 * a * a}}{(${denTex})^3}$.</p><p><strong>(c)</strong> Maximum point $(${x1}, ${y1})$, minimum point $(${x2}, ${y2})$. Since $f''(x) \\neq 0$ for all $x \\neq ${q}$, there is <strong>no point of inflexion</strong>.</p>`,
              ms: [
                [`(a) Vertical asymptote: $x = ${q}$`, '1A', ''],
                [`Rewrite $f(x) = ${obAsym} + \\frac{${a * a}}{${denTex}}$ and show $\\lim_{x\\to\\pm\\infty}\\frac{${a * a}}{${denTex}} = 0$<br>∴ Oblique asymptote: $y = ${obAsym}$`, '1M+1A', ''],
                [`(b) $f'(x) = \\frac{(x ${constTermTex(-x1)})(x ${constTermTex(-x2)})}{(${denTex})^2}$`, '1M+1A', ''],
                [`$f''(x) = \\frac{${2 * a * a}}{(${denTex})^3}$`, '1A', ''],
                [`(c) $f'(x)=0 \\implies x=${x1}$ or $${x2}$; test sign of $f'(x)$ or $f''(x)$`, '1M', 'Withhold A mark if test omitted'],
                [`Maximum point: $(${x1}, ${y1})$; minimum point: $(${x2}, ${y2})$`, '1A', ''],
                [`Since $f''(x) \\neq 0$ for all $x \\neq ${q}$ and $f$ is undefined at $x=${q}$, there is no point of inflexion`, '1A', `Do not treat $x=${q}$ as a POI`]
              ]
            }
          });
        }
      },
      {
        key: 'appdiff-opt-rate',
        name: '拋物線內接矩形極大值與相關變率',
        nameEn: 'Parabolic Optimization & Related Rates',
        ref: '參考 2018-Q09 / 2025-Q08 HKDSE',
        generate() {
          const a = pick([1, 2]);
          const t = pick([1, 2, 3]);
          const k = 3 * a * t * t;
          const maxArea = 2 * a * t * t * t;
          const r = t === 1 ? 2 : 1;
          const v = pick([2, 3, 4]);
          const rateAns = (k - 3 * a * r * r) * v;
          const aStr = a === 1 ? '' : `${a}`;

          return makeBilingualItem({
            section: 'A', marks: 7, diffKey: 'inter',
            refZh: '參考 2025-Q08 / 2016-Q04 HKDSE', refEn: 'Ref: 2025-Q08 / 2016-Q04 HKDSE',
            zh: {
              title: `拋物線 $y = ${k} - ${aStr}x^2$ 內接矩形最大面積及變率`,
              statement: `<p>在第一象限中，矩形 $OPQR$ 的頂點分別為原點 $O(0,0)$、$P(x,0)$、拋物線 $y = ${k} - ${aStr}x^2$ 上的點 $Q(x,y)$ 及 $R(0,y)$（$x &gt; 0, y &gt; 0$）。</p><p>(a) 設矩形面積為 $A$，求 $A$ 的極大值。（5 分）</p><p>(b) 若 $P$ 沿 $x$ 軸正方向移動，當 $x = ${r}$ 時速率為每秒 $${v}$ 單位，求此時 $A$ 的變化率。（2 分）</p>`,
              hint: `<p>(a) 對 $A(x)=x(${k}-${aStr}x^2)$ 求導並做極大值檢驗；(b) 運用鏈式法則 $\\frac{\\mathrm{d}A}{\\mathrm{d}t} = \\frac{\\mathrm{d}A}{\\mathrm{d}x}\\frac{\\mathrm{d}x}{\\mathrm{d}t}$。</p>`,
              solution: `<p><strong>(a)</strong> $A = ${k}x - ${aStr}x^3$，$A'(x) = ${k} - ${3 * a}x^2 = 0 \\implies x = ${t}$，由 $A''(${t}) &lt; 0$ 得極大值 $${maxArea}$。</p><p><strong>(b)</strong> $\\left.\\frac{\\mathrm{d}A}{\\mathrm{d}t}\\right|_{x=${r}} = (${k} - ${3 * a * r * r})(${v}) = ${rateAns}$ 平方單位／秒。</p>`,
              ms: [
                [`(a) $A = x(${k} - ${aStr}x^2) = ${k}x - ${aStr}x^3$`, '1M', '正確寫出面積函數'],
                [`$\\frac{\\mathrm{d}A}{\\mathrm{d}x} = ${k} - ${3 * a}x^2 = 0 \\implies x = ${t}$（捨去負值）`, '1M+1A', ''],
                [`檢驗當 $x=${t}$ 時 $\\frac{\\mathrm{d}^2A}{\\mathrm{d}x^2} = -${6 * a * t} &lt; 0$（或一階符號表）`, '1M', '必考極值檢驗步驟'],
                [`$A$ 的極大值為 $${maxArea}$`, '1A', ''],
                [`(b) $\\left.\\frac{\\mathrm{d}A}{\\mathrm{d}t}\\right|_{x=${r}} = \\left(${k} - ${3 * a}(${r})^2\\right)(${v}) = ${rateAns}$`, '1M+1A', '1M 鏈式法則']
              ]
            },
            en: {
              title: `Maximum Area of Inscribed Rectangle & Related Rate ($y = ${k} - ${aStr}x^2$)`,
              statement: `<p>In the first quadrant, a rectangle $OPQR$ has vertices $O(0,0)$, $P(x,0)$, $Q(x,y)$ on the parabola $y = ${k} - ${aStr}x^2$, and $R(0,y)$ where $x &gt; 0$ and $y &gt; 0$.</p><p>(a) Let $A$ be the area of rectangle $OPQR$. Find the greatest value of $A$. (5 marks)</p><p>(b) If $P$ moves along the positive $x$-axis at $${v}$ units per second when $x = ${r}$, find the rate of change of $A$ at this instant. (2 marks)</p>`,
              hint: `<p>(a) Differentiate $A(x) = x(${k} - ${aStr}x^2)$ and perform a second-derivative or sign test. (b) Apply $\\frac{\\mathrm{d}A}{\\mathrm{d}t} = \\frac{\\mathrm{d}A}{\\mathrm{d}x}\\frac{\\mathrm{d}x}{\\mathrm{d}t}$.</p>`,
              solution: `<p><strong>(a)</strong> $A = ${k}x - ${aStr}x^3$ gives $A'(x) = ${k} - ${3 * a}x^2 = 0 \\implies x = ${t}$. Since $A''(${t}) &lt; 0$, max area is $${maxArea}$.</p><p><strong>(b)</strong> $\\left.\\frac{\\mathrm{d}A}{\\mathrm{d}t}\\right|_{x=${r}} = (${k} - ${3 * a * r * r})(${v}) = ${rateAns}$ sq. units/s.</p>`,
              ms: [
                [`(a) $A = x(${k} - ${aStr}x^2) = ${k}x - ${aStr}x^3$`, '1M', ''],
                [`$\\frac{\\mathrm{d}A}{\\mathrm{d}x} = ${k} - ${3 * a}x^2 = 0 \\implies x = ${t}$ ($x&gt;0$)`, '1M+1A', ''],
                [`Testing: $\\left.\\frac{\\mathrm{d}^2A}{\\mathrm{d}x^2}\\right|_{x=${t}} = -${6 * a * t} &lt; 0$ (or sign table)`, '1M', 'Extremum test required'],
                [`Greatest area $= ${maxArea}$`, '1A', ''],
                [`(b) $\\left.\\frac{\\mathrm{d}A}{\\mathrm{d}t}\\right|_{x=${r}} = \\left(${k} - ${3 * a}(${r})^2\\right)(${v}) = ${rateAns}$`, '1M+1A', 'Chain rule']
              ]
            }
          });
        }
      }
    ],

    integration: [
      {
        key: 'int-sub-curve',
        name: '根式代換不定積分與切線斜率求曲線',
        nameEn: 'Integration by Substitution & Curve Equation',
        ref: '參考 2018-Q05 / 2025-Q03 HKDSE',
        generate() {
          const a = pick([1, 2]);
          const b = pick([1, 3, 4]);
          let x0 = 0;
          let mRoot = 1;
          if (b === 1) { x0 = 0; mRoot = 1; }
          else if (b === 4) { x0 = 0; mRoot = 2; }
          else if (a === 1 && b === 3) { x0 = 1; mRoot = 2; }
          else { x0 = 2; mRoot = Math.round(Math.sqrt(a * x0 * x0 + b)); }

          const kFactor = 15 * a * a;
          const valAtX0 = 3 * Math.pow(mRoot, 5) - 5 * b * Math.pow(mRoot, 3);
          const C = randInt(-4, 6);
          const y0 = valAtX0 + C;
          const innerTex = `${a === 1 ? '' : a}x^2 + ${b}`;

          return makeBilingualItem({
            section: 'A', marks: 7, diffKey: 'inter',
            refZh: '參考 2018-Q05 HKDSE', refEn: 'Ref: 2018-Q05 HKDSE',
            zh: {
              title: `代換積分 $\\int x^3\\sqrt{${innerTex}}\\,\\mathrm{d}x$ 與求曲線方程`,
              statement: `<p>(a) 求 $\\displaystyle \\int x^3 \\sqrt{${innerTex}}\\,\\mathrm{d}x$。（3 分）</p><p>(b) 曲線 $\\Gamma$ 通過點 $(${x0}, ${y0})$。在 $\\Gamma$ 上任意一點 $(x, y)$ 處，切線的斜率為 $${kFactor}x^3\\sqrt{${innerTex}}$。求 $\\Gamma$ 的方程。（4 分）</p>`,
              hint: `<p>(a) 設 $u = ${innerTex}$；(b) 積分並代入點 $(${x0}, ${y0})$ 求常數 $C$。</p>`,
              solution: `<p><strong>(a)</strong> $\\frac{1}{${5 * a * a}}(${innerTex})^{\\frac{5}{2}} - ${fracTex(b, 3 * a * a)}(${innerTex})^{\\frac{3}{2}} + \\text{常數}$。</p><p><strong>(b)</strong> $y = 3(${innerTex})^{\\frac{5}{2}} - ${5 * b}(${innerTex})^{\\frac{3}{2}} ${constTermTex(C)}$。</p>`,
              ms: [
                [`(a) 令 $u = ${innerTex}$，得 $\\frac{\\mathrm{d}u}{\\mathrm{d}x} = ${2 * a}x$`, '1M', '或三角代換法'],
                [`$\\displaystyle = \\frac{1}{${2 * a * a}}\\int \\left(u^{\\frac{3}{2}} - ${b}u^{\\frac{1}{2}}\\right)\\,\\mathrm{d}u$`, '1M', ''],
                [`$= \\frac{1}{${5 * a * a}}(${innerTex})^{\\frac{5}{2}} - ${fracTex(b, 3 * a * a)}(${innerTex})^{\\frac{3}{2}} + \\text{常數}$`, '1A', '遺漏常數「$+ C$」扣 1A'],
                [`(b) $y = 3(${innerTex})^{\\frac{5}{2}} - ${5 * b}(${innerTex})^{\\frac{3}{2}} + C$`, '1M+1M', '1M 積分；1M 引用 (a)'],
                [`代入 $(${x0}, ${y0})$ 解得 $C = ${C}$`, '1M', ''],
                [`$y = 3(${innerTex})^{\\frac{5}{2}} - ${5 * b}(${innerTex})^{\\frac{3}{2}} ${constTermTex(C)}$`, '1A', '']
              ]
            },
            en: {
              title: `Substitution $\\int x^3\\sqrt{${innerTex}}\\,\\mathrm{d}x$ & Curve Equation`,
              statement: `<p>(a) Find $\\displaystyle \\int x^3 \\sqrt{${innerTex}}\\,\\mathrm{d}x$. (3 marks)</p><p>(b) A curve $\\Gamma$ passes through $(${x0}, ${y0})$. At any point $(x, y)$ on $\\Gamma$, the slope of the tangent is $${kFactor}x^3\\sqrt{${innerTex}}$. Find the equation of $\\Gamma$. (4 marks)</p>`,
              hint: `<p>(a) Let $u = ${innerTex}$ so $\\mathrm{d}u = ${2 * a}x\\,\\mathrm{d}x$. (b) Integrate and substitute $(${x0}, ${y0})$ to determine constant $C$.</p>`,
              solution: `<p><strong>(a)</strong> $\\frac{1}{${5 * a * a}}(${innerTex})^{\\frac{5}{2}} - ${fracTex(b, 3 * a * a)}(${innerTex})^{\\frac{3}{2}} + \\text{constant}$.</p><p><strong>(b)</strong> $y = 3(${innerTex})^{\\frac{5}{2}} - ${5 * b}(${innerTex})^{\\frac{3}{2}} ${constTermTex(C)}$.</p>`,
              ms: [
                [`(a) Let $u = ${innerTex}$, so $\\frac{\\mathrm{d}u}{\\mathrm{d}x} = ${2 * a}x$`, '1M', ''],
                [`$\\displaystyle = \\frac{1}{${2 * a * a}}\\int \\left(u^{\\frac{3}{2}} - ${b}u^{\\frac{1}{2}}\\right)\\,\\mathrm{d}u$`, '1M', ''],
                [`$= \\frac{1}{${5 * a * a}}(${innerTex})^{\\frac{5}{2}} - ${fracTex(b, 3 * a * a)}(${innerTex})^{\\frac{3}{2}} + \\text{constant}$`, '1A', 'Omission of constant deducts 1A'],
                [`(b) $y = 3(${innerTex})^{\\frac{5}{2}} - ${5 * b}(${innerTex})^{\\frac{3}{2}} + C$`, '1M+1M', '1M integration; 1M using (a)'],
                [`Substitute $(${x0}, ${y0})$ to obtain $C = ${C}$`, '1M', ''],
                [`$y = 3(${innerTex})^{\\frac{5}{2}} - ${5 * b}(${innerTex})^{\\frac{3}{2}} ${constTermTex(C)}$`, '1A', '']
              ]
            }
          });
        }
      },
      {
        key: 'int-parts-exp',
        name: '分部積分法 (Integration by Parts) 與遞推求解',
        nameEn: 'Integration by Parts & Particular Integral',
        ref: '參考 2015-Q04 / 2020-Q07 HKDSE',
        generate() {
          const k = pick([-2, -1, 2, 3]);
          const p = pick([1, 2, 3]);
          const q = pick([-4, -2, 1, 3, 5]);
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
          const cTex = fracTex(y0 * den - Bcoef, den);
          const cSignStr = (y0 * den - Bcoef) === 0 ? '' : ((y0 * den - Bcoef) > 0 ? ` + ${cTex}` : ` - ${fracTex(Math.abs(y0 * den - Bcoef), den)}`);

          return makeBilingualItem({
            section: 'A', marks: 6, diffKey: 'base',
            refZh: '參考 2015-Q04 HKDSE', refEn: 'Ref: 2015-Q04 HKDSE',
            zh: {
              title: `分部積分法求 $\\int (${polyTex})${expTex}\\,\\mathrm{d}x$ 與特定解`,
              statement: `<p>(a) 求 $\\displaystyle \\int (${polyTex})${expTex}\\,\\mathrm{d}x$。（3 分）</p><p>(b) 已知 $f'(x) = (${polyTex})${expTex}$ 且 $f(0) = ${y0}$，求 $f(x)$。（3 分）</p>`,
              hint: `<p>選 $u = ${polyTex}$、$\\mathrm{d}v = ${expTex}\\,\\mathrm{d}x$ 套用分部積分公式。</p>`,
              solution: `<p><strong>(a)</strong> $${ansExpr} + C$。</p><p><strong>(b)</strong> 由 $f(0) = ${y0}$ 解得 $C = ${cTex}$，故 $f(x) = ${ansExpr}${cSignStr}$。</p>`,
              ms: [
                [`(a) 分部積分：$\\displaystyle = ${fracTex(1, k)}(${polyTex})${expTex} - \\int ${fracTex(p, k)}${expTex}\\,\\mathrm{d}x$`, '1M+1M', ''],
                [`$= ${ansExpr} + C$`, '1A', '必須包含積分常數'],
                [`(b) $f(x) = ${ansExpr} + C$`, '1M', '引用 (a)'],
                [`代入 $f(0) = ${y0}$ 得 $C = ${cTex}$`, '1M', ''],
                [`$f(x) = ${ansExpr}${cSignStr}$`, '1A', '']
              ]
            },
            en: {
              title: `Integration by Parts for $\\int (${polyTex})${expTex}\\,\\mathrm{d}x$`,
              statement: `<p>(a) Find $\\displaystyle \\int (${polyTex})${expTex}\\,\\mathrm{d}x$. (3 marks)</p><p>(b) Given $f'(x) = (${polyTex})${expTex}$ and $f(0) = ${y0}$, find $f(x)$. (3 marks)</p>`,
              hint: `<p>Choose $u = ${polyTex}$ and $\\mathrm{d}v = ${expTex}\\,\\mathrm{d}x$ and apply integration by parts.</p>`,
              solution: `<p><strong>(a)</strong> $${ansExpr} + C$.</p><p><strong>(b)</strong> Using $f(0) = ${y0}$ gives $C = ${cTex}$, so $f(x) = ${ansExpr}${cSignStr}$.</p>`,
              ms: [
                [`(a) Integration by parts: $\\displaystyle = ${fracTex(1, k)}(${polyTex})${expTex} - \\int ${fracTex(p, k)}${expTex}\\,\\mathrm{d}x$`, '1M+1M', ''],
                [`$= ${ansExpr} + C$`, '1A', 'Constant $C$ required'],
                [`(b) $f(x) = ${ansExpr} + C$`, '1M', 'Using (a)'],
                [`Substitute $f(0) = ${y0}$ to get $C = ${cTex}$`, '1M', ''],
                [`$f(x) = ${ansExpr}${cSignStr}$`, '1A', '']
              ]
            }
          });
        }
      }
    ],

    'definite-int': [
      {
        key: 'defint-area-volume',
        name: '曲線圍成面積與繞 x 軸旋轉體積',
        nameEn: 'Area Bounded by Curves & Volume of Revolution',
        ref: '參考 2016-Q07 / 2025-Q09 HKDSE',
        refEn: 'Ref 2016-Q07 / 2025-Q09 HKDSE',
        generate() {
          const a = pick([1, 2]);
          const c = pick([2, 3, 4]);
          const ac = a * c;
          const areaTex = fracTex(a * c * c * c, 6);
          const volTex = fracTex(2 * a * a * Math.pow(c, 5), 15);
          const aStr = a === 1 ? '' : `${a}`;

          return makeBilingualItem({
            section: 'A',
            marks: 7,
            diffKey: 'base',
            refZh: '參考 2016-Q07 / 2025-Q09 HKDSE',
            refEn: 'Ref 2016-Q07 / 2025-Q09 HKDSE',
            zh: {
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
              ms: [
                [`聯立得交點 $x = 0$ 及 $x = ${c}$`, '1A', '正確積分上下限'],
                [`(a) 面積 $= \\int_0^{${c}} (${ac}x - ${aStr}x^2)\\,\\mathrm{d}x = ${areaTex}$`, '1M+1A', ''],
                [`(b) 體積 $= \\pi \\int_0^{${c}} \\left((${ac}x)^2 - (${aStr}x^2)^2\\right)\\,\\mathrm{d}x$`, '1M+1M', '1M 圓盤相減式（寫 $(y_1 - y_2)^2$ 得 0 分）；1M 積分上下限'],
                [`$= \\pi\\left[${fracTex(ac * ac, 3)}x^3 - ${fracTex(a * a, 5)}x^5\\right]_0^{${c}}$`, '1M', '正確原函數'],
                [`$= ${volTex}\\pi$`, '1A', '漏寫 $\\pi$ 失 A 分']
              ]
            },
            en: {
              title: `Area and Volume of Revolution Between $y=${ac}x$ and $y=${aStr}x^2$`,
              statement: `
                <p>Let $R$ be the bounded region in the first quadrant enclosed by the line $y = ${ac}x$ and the parabola $y = ${aStr}x^2$.</p>
                <svg viewBox="0 0 260 150" width="260" height="150" aria-label="Bounded region R between line and parabola">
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
                <p>(a) Find the area of region $R$. (3 marks)</p>
                <p>(b) Find the volume of the solid of revolution generated by revolving region $R$ about the $x$-axis (give your answer in terms of $\\pi$). (4 marks)</p>
              `,
              hint: `<p>Solve simultaneously for the $x$-coordinates of intersection $x = 0$ and $x = ${c}$. Use the washer formula $\\pi\\int (y_{\\text{upper}}^2 - y_{\\text{lower}}^2)\\,\\mathrm{d}x$, NOT $\\pi\\int (y_{\\text{upper}} - y_{\\text{lower}})^2\\,\\mathrm{d}x$!</p>`,
              solution: `
                <p>Solving $${aStr}x^2 = ${ac}x$ gives intersections $x = 0$ and $x = ${c}$.</p>
                <p><strong>(a)</strong> Area $= \\int_0^{${c}} (${ac}x - ${aStr}x^2)\\,\\mathrm{d}x = \\left[${fracTex(ac, 2)}x^2 - ${fracTex(a, 3)}x^3\\right]_0^{${c}} = ${areaTex}$.</p>
                <p><strong>(b)</strong> Volume $= \\pi\\int_0^{${c}} \\left((${ac}x)^2 - (${aStr}x^2)^2\\right)\\,\\mathrm{d}x = \\pi\\left[${fracTex(ac * ac, 3)}x^3 - ${fracTex(a * a, 5)}x^5\\right]_0^{${c}} = ${volTex}\\pi$.</p>
              `,
              ms: [
                [`Intersection points $x = 0$ and $x = ${c}$`, '1A', 'Correct limits'],
                [`(a) Area $= \\int_0^{${c}} (${ac}x - ${aStr}x^2)\\,\\mathrm{d}x = ${areaTex}$`, '1M+1A', ''],
                [`(b) Volume $= \\pi \\int_0^{${c}} \\left((${ac}x)^2 - (${aStr}x^2)^2\\right)\\,\\mathrm{d}x$`, '1M+1M', '1M washer formula (0 marks for $(y_1-y_2)^2$); 1M limits'],
                [`$= \\pi\\left[${fracTex(ac * ac, 3)}x^3 - ${fracTex(a * a, 5)}x^5\\right]_0^{${c}}$`, '1M', 'Correct primitive'],
                [`$= ${volTex}\\pi$`, '1A', 'Deduct A mark if $\\pi$ omitted']
              ]
            }
          });
        }
      },
      {
        key: 'defint-symmetry',
        name: '對稱代換定積分技巧 (King\'s Property)',
        nameEn: 'Symmetry Substitution in Definite Integrals',
        ref: '參考 2018-Q10 / 2022-Q10 HKDSE',
        refEn: 'Ref 2018-Q10 / 2022-Q10 HKDSE',
        generate() {
          const k = pick([1, 2, 3]);
          const kStr = k === 1 ? '' : `${k}`;
          return makeBilingualItem({
            section: 'B',
            marks: 6,
            diffKey: 'inter',
            refZh: '參考 2018-Q10(b) / 2022-Q10 HKDSE',
            refEn: 'Ref 2018-Q10(b) / 2022-Q10 HKDSE',
            zh: {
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
              ms: [
                ['(a) 設 $u = \\pi - x$，正確變換上下限與 $\\mathrm{d}x = -\\mathrm{d}u$：<br>$\\int_0^\\pi xf(x)\\,\\mathrm{d}x = \\int_0^\\pi (\\pi - u)f(\\pi - u)\\,\\mathrm{d}u = \\pi\\int_0^\\pi f(u)\\,\\mathrm{d}u - \\int_0^\\pi uf(u)\\,\\mathrm{d}u$', '1M', ''],
                ['合併同類項並除 $2$ 完成證明', '1', '須注意啞變數轉換'],
                [`(b) 驗證 $\\sin^2(${k === 1 ? '\\pi - x' : `${k}\\pi - ${k}x`}) = \\sin^2 ${kStr}x$`, '1M', '若跳過條件檢驗，將被扣去此 1M'],
                [`運用 (a) 得 $\\frac{\\pi}{2}\\int_0^\\pi \\sin^2 ${kStr}x\\,\\mathrm{d}x$`, '1M', ''],
                [`運用降冪公式求得 $\\frac{\\pi}{4}\\left[x - \\frac{\\sin ${2 * k}x}{${2 * k}}\\right]_0^\\pi = \\frac{\\pi^2}{4}$`, '1M+1A', '']
              ]
            },
            en: {
              title: `Symmetry Property and Evaluating $\\int_0^\\pi x\\sin^2(${kStr}x)\\,\\mathrm{d}x$`,
              statement: `
                <p>(a) Let $f(x)$ be a continuous function such that $f(\\pi - x) = f(x)$ for all real $x$. Using substitution, prove that</p>
                <p>$$\\int_0^\\pi x f(x)\\,\\mathrm{d}x = \\frac{\\pi}{2}\\int_0^\\pi f(x)\\,\\mathrm{d}x.$$</p>
                <p>(b) Hence, evaluate $\\displaystyle \\int_0^\\pi x\\sin^2(${kStr}x)\\,\\mathrm{d}x$. (6 marks)</p>
              `,
              hint: `<p>(a) Let $u = \\pi - x$ and split the integral into two terms; (b) verify $\\sin^2(${k === 1 ? '\\pi - x' : `${k}(\\pi - x)`}) = \\sin^2 ${kStr}x$ explicitly before applying $\\sin^2\\theta = \\frac{1-\\cos 2\\theta}{2}$.</p>`,
              solution: `
                <p><strong>(a)</strong> Let $u = \\pi - x$, so $\\mathrm{d}x = -\\mathrm{d}u$ and the integral becomes $\\int_\\pi^0 (\\pi - u)f(\\pi - u)(-\\mathrm{d}u) = \\pi\\int_0^\\pi f(u)\\,\\mathrm{d}u - \\int_0^\\pi u f(u)\\,\\mathrm{d}u$. Rearranging gives $2\\int_0^\\pi xf(x)\\,\\mathrm{d}x = \\pi\\int_0^\\pi f(x)\\,\\mathrm{d}x$.</p>
                <p><strong>(b)</strong> Note that $f(x) = \\sin^2 ${kStr}x$ satisfies $f(\\pi - x) = \\sin^2(${k === 1 ? '\\pi - x' : `${k}\\pi - ${k}x`}) = (-1)^2\\sin^2 ${kStr}x = f(x)$.<br>
                By (a), the integral $= \\frac{\\pi}{2}\\int_0^\\pi \\frac{1 - \\cos ${2 * k}x}{2}\\,\\mathrm{d}x = \\frac{\\pi}{4}\\left[x - \\frac{\\sin ${2 * k}x}{${2 * k}}\\right]_0^\\pi = \\frac{\\pi^2}{4}$.</p>
              `,
              ms: [
                ['(a) Let $u = \\pi - x$, change limits and $\\mathrm{d}x = -\\mathrm{d}u$:<br>$\\int_0^\\pi xf(x)\\,\\mathrm{d}x = \\pi\\int_0^\\pi f(u)\\,\\mathrm{d}u - \\int_0^\\pi uf(u)\\,\\mathrm{d}u$', '1M', ''],
                ['Combine like terms and divide by $2$', '1', ''],
                [`(b) Verify $\\sin^2(${k === 1 ? '\\pi - x' : `${k}\\pi - ${k}x`}) = \\sin^2 ${kStr}x$`, '1M', 'Deducted if symmetry condition is not checked'],
                [`Apply (a) to get $\\frac{\\pi}{2}\\int_0^\\pi \\sin^2 ${kStr}x\\,\\mathrm{d}x$`, '1M', ''],
                [`Use half-angle formula to obtain $\\frac{\\pi}{4}\\left[x - \\frac{\\sin ${2 * k}x}{${2 * k}}\\right]_0^\\pi = \\frac{\\pi^2}{4}$`, '1M+1A', '']
              ]
            }
          });
        }
      }
    ],

    matrices: [
      {
        key: 'mat-linear-system',
        name: '含參數三元一次聯立方程組（唯一解／無窮解／無解）',
        nameEn: 'Parametric 3×3 Linear System (Consistency & General Solution)',
        ref: '參考 2018-Q11 / 2025-Q12 HKDSE',
        refEn: 'Ref 2018-Q11 / 2025-Q12 HKDSE',
        generate() {
          const p = pick([1, 2, -1]);
          let r = pick([-2, -1, 1, 2]);
          let s = pick([-1, 1, 2, 3]);
          if (r === s) s = r + 2;
          const c1 = pick([2, 3, 4, 5]);
          const diffC = pick([-3, -2, 2, 3]); // c2 - 2*c1
          const c2 = 2 * c1 + diffC;
          const aCoef2y = 2 * p + 1;
          const zShift = 2 - s;
          const rShift = p - r;
          const eq1 = `x ${termTex(p, 'y')} + z = ${c1}`;
          const eq2 = `2x ${termTex(aCoef2y, 'y')} + (a ${constTermTex(zShift)})z = ${c2}`;
          const eq3 = `x + (a ${constTermTex(rShift)})y + z = b`;
          const rs = r - s;
          const xConst = c1 - p * diffC;
          const xT = p * rs - 1;
          const yConst = diffC;
          const yT = -rs;

          return makeBilingualItem({
            section: 'B',
            marks: 8,
            diffKey: 'hard',
            refZh: '參考 2018-Q11 / 2022-Q08 HKDSE',
            refEn: 'Ref 2018-Q11 / 2022-Q08 HKDSE',
            zh: {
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
              ms: [
                [`(a) 計算行列式 $\\Delta = -(a ${constTermTex(-r)})(a ${constTermTex(-s)})$（或高斯消去化出列階梯形）`, '1M+1A', ''],
                [`$\\Delta \\neq 0 \\implies a \\neq ${r}$ 且 $a \\neq ${s}$`, '1A', '漏去任一條件皆不得分'],
                [`(b)(i) 當 $a=${r}$ 時增廣矩陣化為 $\\begin{pmatrix} 1 & ${p} & 1 & | & ${c1} \\\\ 0 & 1 & ${rs} & | & ${diffC} \\\\ 0 & 0 & 0 & | & b${constTermTex(-c1)} \\end{pmatrix}$`, '1M', '列運算正確'],
                [`相容條件：$b = ${c1}$`, '1A', ''],
                [`通解：$(x, y, z) = (${xConst}${termTex(xT, 't')},\\ ${yConst}${termTex(yT, 't')},\\ t)$，其中 $t \\in \\mathbb{R}$`, '1M+1A', '1M 引入參數 $t$；漏寫 $t\\in\\mathbb{R}$ 扣 1A'],
                [`(b)(ii) 當 $b \\neq ${c1}$ 時方程組不相容，故有 $0$ 個解（無解）`, '1A', '']
              ]
            },
            en: {
              title: 'Consistency & General Solution of Parametric System $(E)$',
              statement: `
                <p>Consider the system of linear equations $(E)$ in real variables $x, y, z$:</p>
                <p>$$(E): \\begin{cases} ${eq1} \\\\ ${eq2} \\\\ ${eq3} \\end{cases}$$</p>
                <p>where $a$ and $b$ are real constants.</p>
                <p>(a) Find the range of values of $a$ for which $(E)$ has a unique solution. (3 marks)</p>
                <p>(b) Suppose $a = ${r}$. (i) If $(E)$ is consistent, find the value of $b$ and solve $(E)$. (ii) When $b \\neq ${c1}$, state the number of solutions of $(E)$. (5 marks)</p>
              `,
              hint: `<p>(a) Compute the coefficient determinant or row-reduce carefully without dividing by zero factors; in (b)(i), state $(x,y,z)$ in terms of $t$ with $t \\in \\mathbb{R}$ explicitly.</p>`,
              solution: `
                <p><strong>(a)</strong> The coefficient determinant is $\\Delta = \\begin{vmatrix} 1 & ${p} & 1 \\\\ 2 & ${aCoef2y} & a${constTermTex(zShift)} \\\\ 1 & a${constTermTex(rShift)} & 1 \\end{vmatrix} = -(a ${constTermTex(-r)})(a ${constTermTex(-s)})$.<br>
                $(E)$ has a unique solution $\\iff \\Delta \\neq 0 \\iff a \\neq ${r}$ and $a \\neq ${s}$.</p>
                <p><strong>(b)(i)</strong> For $a = ${r}$, Gaussian elimination gives<br>
                $\\begin{pmatrix} 1 & ${p} & 1 & \\bigm| & ${c1} \\\\ 0 & 1 & ${rs} & \\bigm| & ${diffC} \\\\ 0 & 0 & 0 & \\bigm| & b ${constTermTex(-c1)} \\end{pmatrix}$.<br>
                Thus $(E)$ is consistent iff $b = ${c1}$, with general solution $(x, y, z) = (${xConst}${termTex(xT, 't')},\\ ${yConst}${termTex(yT, 't')},\\ t)$, where $t \\in \\mathbb{R}$.</p>
                <p><strong>(b)(ii)</strong> When $b \\neq ${c1}$, the last row gives $0 = b - ${c1} \\neq 0$, so $(E)$ has <strong>0 solutions (inconsistent)</strong>.</p>
              `,
              ms: [
                [`(a) Determinant $\\Delta = -(a ${constTermTex(-r)})(a ${constTermTex(-s)})$ (or row echelon form)`, '1M+1A', ''],
                [`$\\Delta \\neq 0 \\implies a \\neq ${r}$ and $a \\neq ${s}$`, '1A', 'Both conditions required'],
                [`(b)(i) For $a=${r}$, augmented matrix reduces to $\\begin{pmatrix} 1 & ${p} & 1 & | & ${c1} \\\\ 0 & 1 & ${rs} & | & ${diffC} \\\\ 0 & 0 & 0 & | & b${constTermTex(-c1)} \\end{pmatrix}$`, '1M', 'Row operations'],
                [`Consistency requires $b = ${c1}$`, '1A', ''],
                [`General solution: $(x, y, z) = (${xConst}${termTex(xT, 't')},\\ ${yConst}${termTex(yT, 't')},\\ t)$, where $t \\in \\mathbb{R}$`, '1M+1A', '1M parameter $t$; deduct 1A if $t\\in\\mathbb{R}$ omitted'],
                [`(b)(ii) For $b \\neq ${c1}$, inconsistent $\\implies$ $0$ solutions`, '1A', '']
              ]
            }
          });
        }
      },
      {
        key: 'mat-diag-power',
        name: '矩陣對角化 $P^{-1}AP = D$ 與高次冪 $A^n$',
        nameEn: 'Matrix Diagonalization $P^{-1}AP = D$ & Computing $A^n$',
        ref: '參考 2014-Q12 / 2024-Q13 HKDSE',
        refEn: 'Ref 2014-Q12 / 2024-Q13 HKDSE',
        generate() {
          const p = pick([-3, -2, 1, 2]);
          const l1 = pick([-1, 1, 2]);
          const l2 = l1 === 2 ? 3 : 2;
          const a11 = l1 * (p + 1) - p * l2;
          const a12 = -p * l1 + p * l2;
          const a21 = l1 * (p + 1) - (p + 1) * l2;
          const a22 = -p * l1 + (p + 1) * l2;

          const powTex = (l, n = 'n') => l === 1 ? '1' : l < 0 ? `(${l})^${n}` : `${l}^${n}`;
          const l1n = powTex(l1);
          const l2n = powTex(l2);
          const e11 = `${p + 1 === 1 ? '' : p + 1 === -1 ? '-' : p + 1}${l1n} ${termTex(-p, l2n)}`;
          const e12 = `${p}(${l2n} - ${l1n})`;
          const e21 = `${p + 1 === 1 ? '' : `${p + 1}`}(${l1n} - ${l2n})`;
          const e22 = `${termTex(-p, l1n, true)} ${p + 1 > 0 ? `+ ${p + 1 === 1 ? '' : p + 1}${l2n}` : `- ${Math.abs(p + 1)}${l2n}`}`;

          return makeBilingualItem({
            section: 'B',
            marks: 8,
            diffKey: 'hard',
            refZh: '參考 2014-Q12 / 2024-Q13 HKDSE',
            refEn: 'Ref 2014-Q12 / 2024-Q13 HKDSE',
            zh: {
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
              ms: [
                [`(a) $P^{-1} = \\begin{pmatrix} ${p + 1} & ${-p} \\\\ -1 & 1 \\end{pmatrix}$`, '1M+1A', '1M $\\frac{1}{\\det P}\\text{adj}(P)$'],
                [`$P^{-1}AP = \\begin{pmatrix} ${p + 1} & ${-p} \\\\ -1 & 1 \\end{pmatrix}\\begin{pmatrix} ${a11} & ${a12} \\\\ ${a21} & ${a22} \\end{pmatrix}\\begin{pmatrix} 1 & ${p} \\\\ 1 & ${p + 1} \\end{pmatrix} = \\begin{pmatrix} ${l1} & 0 \\\\ 0 & ${l2} \\end{pmatrix}$`, '1M+1A', ''],
                [`(b) 指出 $A^n = P D^n P^{-1} = P\\begin{pmatrix} ${l1n} & 0 \\\\ 0 & ${l2n} \\end{pmatrix}P^{-1}$`, '1M+1M', '1M 用 $(PDP^{-1})^n$；1M 寫出 $D^n$ 對角冪'],
                [`乘出最終矩陣：<br>$A^n = \\begin{pmatrix} ${e11} & ${e12} \\\\ ${e21} & ${e22} \\end{pmatrix}$`, '1M+1A', '']
              ]
            },
            en: {
              title: 'Matrix Diagonalization $P^{-1}AP=D$ and Finding $A^n$',
              statement: `
                <p>Let $A = \\begin{pmatrix} ${a11} & ${a12} \\\\ ${a21} & ${a22} \\end{pmatrix}$ and $P = \\begin{pmatrix} 1 & ${p} \\\\ 1 & ${p + 1} \\end{pmatrix}$.</p>
                <p>(a) Find $P^{-1}$ and evaluate $P^{-1}AP$. (4 marks)</p>
                <p>(b) Hence, express $A^n$ in terms of $n$ for any positive integer $n$. (4 marks)</p>
              `,
              hint: `<p>(a) Since $\\det(P) = 1$, invert $P$ via the adjugate matrix and check multiplication order; (b) write $(P^{-1}AP)^n = P^{-1}A^nP = D^n$, then multiply on the left by $P$ and right by $P^{-1}$.</p>`,
              solution: `
                <p><strong>(a)</strong> $\\det(P) = 1(${p + 1}) - ${p}(1) = 1$, so $P^{-1} = \\begin{pmatrix} ${p + 1} & ${-p} \\\\ -1 & 1 \\end{pmatrix}$.<br>
                Hence $P^{-1}AP = \\begin{pmatrix} ${l1} & 0 \\\\ 0 & ${l2} \\end{pmatrix}$.</p>
                <p><strong>(b)</strong> Setting $D = \\begin{pmatrix} ${l1} & 0 \\\\ 0 & ${l2} \\end{pmatrix}$, we have $A^n = PD^nP^{-1} = \\begin{pmatrix} 1 & ${p} \\\\ 1 & ${p + 1} \\end{pmatrix}\\begin{pmatrix} ${l1n} & 0 \\\\ 0 & ${l2n} \\end{pmatrix}\\begin{pmatrix} ${p + 1} & ${-p} \\\\ -1 & 1 \\end{pmatrix} = \\begin{pmatrix} ${e11} & ${e12} \\\\ ${e21} & ${e22} \\end{pmatrix}$.</p>
              `,
              ms: [
                [`(a) $P^{-1} = \\begin{pmatrix} ${p + 1} & ${-p} \\\\ -1 & 1 \\end{pmatrix}$`, '1M+1A', '1M $\\frac{1}{\\det P}\\text{adj}(P)$'],
                [`$P^{-1}AP = \\begin{pmatrix} ${p + 1} & ${-p} \\\\ -1 & 1 \\end{pmatrix}\\begin{pmatrix} ${a11} & ${a12} \\\\ ${a21} & ${a22} \\end{pmatrix}\\begin{pmatrix} 1 & ${p} \\\\ 1 & ${p + 1} \\end{pmatrix} = \\begin{pmatrix} ${l1} & 0 \\\\ 0 & ${l2} \\end{pmatrix}$`, '1M+1A', ''],
                [`(b) State $A^n = P D^n P^{-1} = P\\begin{pmatrix} ${l1n} & 0 \\\\ 0 & ${l2n} \\end{pmatrix}P^{-1}$`, '1M+1M', '1M $(PDP^{-1})^n$; 1M diagonal power $D^n$'],
                [`Multiply out:<br>$A^n = \\begin{pmatrix} ${e11} & ${e12} \\\\ ${e21} & ${e22} \\end{pmatrix}$`, '1M+1A', '']
              ]
            }
          });
        }
      }
    ],

    vectors: [
      {
        key: 'vec-3d-cross-vol',
        name: '3D 向量分點、叉積面積、單位法向量與四面體體積',
        nameEn: '3D Vectors: Section Formula, Cross Product Area & Tetrahedron Volume',
        ref: '參考 2012-Q07 / 2014-Q08 / 2025-Q13 HKDSE',
        refEn: 'Ref 2012-Q07 / 2014-Q08 / 2025-Q13 HKDSE',
        generate() {
          const pairs = [
            [[1, 2, 1], [2, 1, -1], [1, -1, 3]],
            [[2, -1, 1], [1, 2, -2], [3, 1, 2]],
            [[1, -2, 2], [2, 1, -1], [1, 3, 1]],
            [[2, 1, -1], [1, -1, 2], [2, 2, 3]]
          ];
          const [A, B, C] = pick(pairs);
          const m = randInt(1, 3);
          const n = randInt(1, 3);
          const sumMn = m + n;
          const px = n * A[0] + m * B[0];
          const py = n * A[1] + m * B[1];
          const pz = n * A[2] + m * B[2];
          const nx = A[1] * B[2] - A[2] * B[1];
          const ny = A[2] * B[0] - A[0] * B[2];
          const nz = A[0] * B[1] - A[1] * B[0];
          const normSq = nx * nx + ny * ny + nz * nz;
          const normObj = sqrtTex(normSq);
          let areaTex;
          if (normObj.rad === 1) {
            areaTex = fracTex(normObj.out, 2);
          } else if (normObj.out % 2 === 0) {
            const half = normObj.out / 2;
            areaTex = `${half === 1 ? '' : half}\\sqrt{${normObj.rad}}`;
          } else {
            areaTex = `\\frac{${normObj.tex}}{2}`;
          }
          const triple = Math.abs(nx * C[0] + ny * C[1] + nz * C[2]);
          const volTex = fracTex(triple, 6);

          const oaTex = vecTex(A[0], A[1], A[2]);
          const obTex = vecTex(B[0], B[1], B[2]);
          const ocTex = vecTex(C[0], C[1], C[2]);
          const opNumTex = vecTex(px, py, pz);
          const opTex = `\\frac{1}{${sumMn}}(${opNumTex})`;
          const nTex = vecTex(nx, ny, nz);

          return makeBilingualItem({
            section: 'B',
            marks: 8,
            diffKey: 'inter',
            refZh: '參考 2014-Q08 / 2025-Q13 HKDSE',
            refEn: 'Ref 2014-Q08 / 2025-Q13 HKDSE',
            zh: {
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
              ms: [
                [`(a) $\\overrightarrow{OP} = \\frac{${n}(${oaTex}) + ${m}(${obTex})}{${sumMn}} = ${opTex}$`, '1M+1A', '常見錯：交叉權重顛倒'],
                [`(b) $\\overrightarrow{OA} \\times \\overrightarrow{OB} = \\begin{vmatrix} \\mathbf{i} & \\mathbf{j} & \\mathbf{k} \\\\ ${A[0]} & ${A[1]} & ${A[2]} \\\\ ${B[0]} & ${B[1]} & ${B[2]} \\end{vmatrix} = ${nTex}$`, '1M+1A', ''],
                [`$\\triangle OAB$ 面積 $= \\frac{1}{2}|\\overrightarrow{OA} \\times \\overrightarrow{OB}| = \\frac{1}{2}\\sqrt{${normSq}} = ${areaTex}$`, '1A', '漏乘 $\\frac{1}{2}$ 扣分'],
                [`(c) 體積 $= \\frac{1}{6}|(\\overrightarrow{OA} \\times \\overrightarrow{OB}) \\cdot \\overrightarrow{OC}|$`, '1M', '純量三重積公式（必須乘 $\\frac{1}{6}$）'],
                [`$= \\frac{1}{6}|(${nx})(${C[0]}) + (${ny})(${C[1]}) + (${nz})(${C[2]})| = ${volTex}$`, '1M+1A', '']
              ]
            },
            en: {
              title: '3D Section Formula, Cross-Product Triangle Area & Tetrahedron Volume',
              statement: `
                <p>Let $O$ be the origin. The position vectors of points $A$, $B$ and $C$ are $\\overrightarrow{OA} = ${oaTex}$, $\\overrightarrow{OB} = ${obTex}$ and $\\overrightarrow{OC} = ${ocTex}$ respectively.</p>
                <p>(a) Point $P$ lies on segment $AB$ such that $AP : PB = ${m} : ${n}$. Express $\\overrightarrow{OP}$ in terms of $\\mathbf{i}, \\mathbf{j}, \\mathbf{k}$. (2 marks)</p>
                <p>(b) Find $\\overrightarrow{OA} \\times \\overrightarrow{OB}$ and the area of $\\triangle OAB$. (3 marks)</p>
                <p>(c) Find the volume of the tetrahedron $OABC$. (3 marks)</p>
              `,
              hint: `<p>(a) Watch the cross-weights in the section formula: $n\\overrightarrow{OA} + m\\overrightarrow{OB}$; (b) area $= \\frac{1}{2}|\\overrightarrow{OA} \\times \\overrightarrow{OB}|$; (c) tetrahedron volume $= \\frac{1}{6}|(\\overrightarrow{OA} \\times \\overrightarrow{OB}) \\cdot \\overrightarrow{OC}|$.</p>`,
              solution: `
                <p><strong>(a)</strong> $\\overrightarrow{OP} = \\frac{${n}\\overrightarrow{OA} + ${m}\\overrightarrow{OB}}{${sumMn}} = ${opTex}$.</p>
                <p><strong>(b)</strong> $\\overrightarrow{OA} \\times \\overrightarrow{OB} = ${nTex}$, so area $= \\frac{1}{2}\\sqrt{(${nx})^2+(${ny})^2+(${nz})^2} = ${areaTex}$.</p>
                <p><strong>(c)</strong> Volume $= \\frac{1}{6}|(${nTex}) \\cdot (${ocTex})| = \\frac{${triple}}{6} = ${volTex}$.</p>
              `,
              ms: [
                [`(a) $\\overrightarrow{OP} = \\frac{${n}(${oaTex}) + ${m}(${obTex})}{${sumMn}} = ${opTex}$`, '1M+1A', 'Common error: swapped weights'],
                [`(b) $\\overrightarrow{OA} \\times \\overrightarrow{OB} = \\begin{vmatrix} \\mathbf{i} & \\mathbf{j} & \\mathbf{k} \\\\ ${A[0]} & ${A[1]} & ${A[2]} \\\\ ${B[0]} & ${B[1]} & ${B[2]} \\end{vmatrix} = ${nTex}$`, '1M+1A', ''],
                [`Area of $\\triangle OAB = \\frac{1}{2}|\\overrightarrow{OA} \\times \\overrightarrow{OB}| = \\frac{1}{2}\\sqrt{${normSq}} = ${areaTex}$`, '1A', 'Do not omit $\\frac{1}{2}$'],
                [`(c) Volume $= \\frac{1}{6}|(\\overrightarrow{OA} \\times \\overrightarrow{OB}) \\cdot \\overrightarrow{OC}|$`, '1M', 'Scalar triple product ($\\frac{1}{6}$ factor)'],
                [`$= \\frac{1}{6}|(${nx})(${C[0]}) + (${ny})(${C[1]}) + (${nz})(${C[2]})| = ${volTex}$`, '1M+1A', '']
              ]
            }
          });
        }
      },
      {
        key: 'vec-2d-perp',
        name: '平面幾何向量截點比例與垂直條件',
        nameEn: 'Planar Vector Division Ratio & Perpendicularity',
        ref: '參考 2013-Q10 / 2024-Q01 HKDSE',
        refEn: 'Ref 2013-Q10 / 2024-Q01 HKDSE',
        generate() {
          const la = pick([2, 4, 6]);
          const lb = pick([2, 4, 6]);
          const dotAB = (la * lb) / 2;
          const m = randInt(1, 3);
          const n = randInt(1, 3);
          let la2 = la;
          if (la2 * la2 === dotAB) la2 = la === 2 ? 4 : 2;
          const dot2 = (la2 * lb) / 2;
          const numK = lb * lb - dot2;
          const denK = la2 * la2 - dot2;
          const kTex = fracTex(numK, denK);
          const opNumSq = n * n * la2 * la2 + 2 * m * n * dot2 + m * m * lb * lb;
          const opDenSq = (m + n) * (m + n);
          const opMagSq = fracTex(opNumSq, opDenSq);

          return makeBilingualItem({
            section: 'A',
            marks: 6,
            diffKey: 'inter',
            refZh: '參考 2013-Q10 / 2024-Q12 HKDSE',
            refEn: 'Ref 2013-Q10 / 2024-Q12 HKDSE',
            zh: {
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
              ms: [
                [`(a) $\\mathbf{a}\\cdot\\mathbf{b} = ${la2}\\cdot ${lb}\\cos 60^\\circ = ${dot2}$`, '1A', ''],
                [`$\\overrightarrow{OP} = \\frac{${n}\\mathbf{a} + ${m}\\mathbf{b}}{${m + n}}$`, '1A', ''],
                [`$|\\overrightarrow{OP}|^2 = \\frac{1}{${opDenSq}}(${n}\\mathbf{a} + ${m}\\mathbf{b})\\cdot(${n}\\mathbf{a} + ${m}\\mathbf{b}) = ${opMagSq}$`, '1M+1A', '1M 展開點積平方'],
                [`(b) $(k\\mathbf{a} + \\mathbf{b})\\cdot(\\mathbf{b} - \\mathbf{a}) = 0 \\implies k(${-denK}) + ${numK} = 0$`, '1M', '利用垂直向量點積為 $0$'],
                [`解得 $k = ${kTex}$`, '1A', '']
              ]
            },
            en: {
              title: 'Dot Product, Section Magnitude & Perpendicularity Parameter',
              statement: `
                <p>In $\\triangle OAB$, let $\\overrightarrow{OA} = \\mathbf{a}$ and $\\overrightarrow{OB} = \\mathbf{b}$, where $|\\mathbf{a}| = ${la2}$, $|\\mathbf{b}| = ${lb}$ and $\\angle AOB = 60^\\circ$.</p>
                <p>(a) Point $P$ lies on segment $AB$ such that $AP : PB = ${m} : ${n}$. Express $\\overrightarrow{OP}$ in terms of $\\mathbf{a}$ and $\\mathbf{b}$, and find $|\\overrightarrow{OP}|^2$. (4 marks)</p>
                <p>(b) Let $Q$ be a point such that $\\overrightarrow{OQ} = k\\mathbf{a} + \\mathbf{b}$. If $OQ \\perp AB$, find the real number $k$. (2 marks)</p>
              `,
              hint: `<p>(a) Compute $\\mathbf{a}\\cdot\\mathbf{b} = |\\mathbf{a}||\\mathbf{b}|\\cos 60^\\circ$ first, then use $|\\mathbf{u}|^2 = \\mathbf{u}\\cdot\\mathbf{u}$; (b) set $\\overrightarrow{OQ}\\cdot\\overrightarrow{AB} = 0$ with $\\overrightarrow{AB} = \\mathbf{b} - \\mathbf{a}$.</p>`,
              solution: `
                <p><strong>(a)</strong> $\\mathbf{a}\\cdot\\mathbf{b} = (${la2})(${lb})\\cos 60^\\circ = ${dot2}$.<br>
                $\\overrightarrow{OP} = \\frac{${n}\\mathbf{a} + ${m}\\mathbf{b}}{${m + n}}$, so $|\\overrightarrow{OP}|^2 = \\frac{${n * n}|\\mathbf{a}|^2 + ${2 * m * n}(\\mathbf{a}\\cdot\\mathbf{b}) + ${m * m}|\\mathbf{b}|^2}{${opDenSq}} = ${opMagSq}$.</p>
                <p><strong>(b)</strong> $\\overrightarrow{AB} = \\mathbf{b} - \\mathbf{a}$, so $(k\\mathbf{a} + \\mathbf{b})\\cdot(\\mathbf{b} - \\mathbf{a}) = 0$ gives $k(${dot2} - ${la2 * la2}) + (${lb * lb} - ${dot2}) = 0 \\implies k = ${kTex}$.</p>
              `,
              ms: [
                [`(a) $\\mathbf{a}\\cdot\\mathbf{b} = ${la2}\\cdot ${lb}\\cos 60^\\circ = ${dot2}$`, '1A', ''],
                [`$\\overrightarrow{OP} = \\frac{${n}\\mathbf{a} + ${m}\\mathbf{b}}{${m + n}}$`, '1A', ''],
                [`$|\\overrightarrow{OP}|^2 = \\frac{1}{${opDenSq}}(${n}\\mathbf{a} + ${m}\\mathbf{b})\\cdot(${n}\\mathbf{a} + ${m}\\mathbf{b}) = ${opMagSq}$`, '1M+1A', '1M expanding squared norm'],
                [`(b) $(k\\mathbf{a} + \\mathbf{b})\\cdot(\\mathbf{b} - \\mathbf{a}) = 0 \\implies k(${-denK}) + ${numK} = 0$`, '1M', 'Dot product of perpendicular vectors is $0$'],
                [`$k = ${kTex}$`, '1A', '']
              ]
            }
          });
        }
      }
    ]
  };

  let genSeq = 0;

  function listTemplates(topicId, lang = 'zh') {
    const list = TEMPLATES[topicId] || [];
    return list.map(t => ({
      key: t.key,
      name: lang === 'en' ? (t.nameEn || t.name) : t.name,
      ref: lang === 'en' ? (t.refEn || t.ref) : t.ref
    }));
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
    const enData = data.en ? { ...data.en } : null;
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
      markingTip: `參考評分來源：${data.ref || tpl.ref}（M 分為方法分，A 分為答案分，漏寫必要步驟或常數 $C$ 會扣分）。`,
      en: enData
    };
  }

  window.M2QuestionGenerator = {
    listTemplates,
    generateForTopic
  };
})();
