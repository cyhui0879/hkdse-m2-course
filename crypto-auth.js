// M2Vault Client-Side Envelope Cryptography & Authentication Engine
// Uses PBKDF2-HMAC-SHA256 + AES-256-CBC + Encrypt-then-MAC (HMAC-SHA256)
// Pure-JS implementation guarantees identical operation on both https:// and file:// origins.
(function (global) {
  'use strict';

  const SESSION_KEY = 'm2_portal_unlocked_session_v1';
  const USERS_OVERRIDE_KEY = 'm2_portal_users_override_v1';
  const ASSESSMENT_OVERRIDE_KEY = 'm2_portal_assessment_override_v1';
  const FAIL_STATE_KEY = 'm2_portal_auth_fails_v1';
  const VAULT_AAD = 'M2_COURSE_VAULT_V1';
  const ASSESSMENT_AAD = 'M2_ASSESSMENT_V1';

  const textEncoder = new TextEncoder();
  const textDecoder = new TextDecoder('utf-8', { fatal: true });

  // ---------- Byte & Base64 Helpers ----------
  function bytesToBase64(bytes) {
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  }

  function concatBytes() {
    let total = 0;
    for (let i = 0; i < arguments.length; i++) total += arguments[i].length;
    const out = new Uint8Array(total);
    let offset = 0;
    for (let i = 0; i < arguments.length; i++) {
      out.set(arguments[i], offset);
      offset += arguments[i].length;
    }
    return out;
  }

  function constantTimeEqual(a, b) {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
      diff |= a[i] ^ b[i];
    }
    return diff === 0;
  }

  function getRandomBytes(len) {
    const out = new Uint8Array(len);
    if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
      global.crypto.getRandomValues(out);
    } else {
      throw new Error('Secure random generator is unavailable in this browser.');
    }
    return out;
  }

  // ---------- SHA-256 ----------
  const K256 = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  const W_BUF = new Uint32Array(64);

  const H256_INIT = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ]);

  function sha256Compress(state, bytes, offset) {
    const w = W_BUF;
    for (let i = 0; i < 16; i++) {
      const p = offset + i * 4;
      w[i] = ((bytes[p] << 24) | (bytes[p + 1] << 16) | (bytes[p + 2] << 8) | bytes[p + 3]) >>> 0;
    }
    for (let i = 16; i < 64; i++) {
      const x0 = w[i - 15];
      const s0 = ((x0 >>> 7) | (x0 << 25)) ^ ((x0 >>> 18) | (x0 << 14)) ^ (x0 >>> 3);
      const x1 = w[i - 2];
      const s1 = ((x1 >>> 17) | (x1 << 15)) ^ ((x1 >>> 19) | (x1 << 13)) ^ (x1 >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = state[0], b = state[1], c = state[2], d = state[3];
    let e = state[4], f = state[5], g = state[6], h = state[7];
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ ((~e) & g);
      const temp1 = (h + S1 + ch + K256[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }

    state[0] = (state[0] + a) >>> 0; state[1] = (state[1] + b) >>> 0;
    state[2] = (state[2] + c) >>> 0; state[3] = (state[3] + d) >>> 0;
    state[4] = (state[4] + e) >>> 0; state[5] = (state[5] + f) >>> 0;
    state[6] = (state[6] + g) >>> 0; state[7] = (state[7] + h) >>> 0;
  }

  function sha256(msgBytes) {
    const len = msgBytes.length;
    const bitLenHi = Math.floor((len * 8) / 0x100000000);
    const bitLenLo = (len * 8) >>> 0;
    const padLen = ((len + 9 + 63) & ~63);
    const padded = new Uint8Array(padLen);
    padded.set(msgBytes, 0);
    padded[len] = 0x80;
    const dv = new DataView(padded.buffer);
    dv.setUint32(padLen - 8, bitLenHi, false);
    dv.setUint32(padLen - 4, bitLenLo, false);

    const state = new Uint32Array(H256_INIT);
    for (let off = 0; off < padLen; off += 64) {
      sha256Compress(state, padded, off);
    }

    const out = new Uint8Array(32);
    const outDv = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) outDv.setUint32(i * 4, state[i], false);
    return out;
  }

  function hmacSha256(keyBytes, dataBytes) {
    const k = keyBytes.length > 64 ? sha256(keyBytes) : keyBytes;
    const block = new Uint8Array(64);
    block.set(k, 0);

    const ipad = new Uint8Array(64 + dataBytes.length);
    const opad = new Uint8Array(64 + 32);
    for (let i = 0; i < 64; i++) {
      ipad[i] = block[i] ^ 0x36;
      opad[i] = block[i] ^ 0x5c;
    }
    ipad.set(dataBytes, 64);
    opad.set(sha256(ipad), 64);
    return sha256(opad);
  }

  async function pbkdf2Sha256(password, saltBytes, iterations, dkLen) {
    const pwBytes = textEncoder.encode(password);

    // Fast path using WebCrypto on https:// / localhost
    if (global.crypto && global.crypto.subtle) {
      try {
        const keyMaterial = await global.crypto.subtle.importKey(
          'raw', pwBytes, { name: 'PBKDF2' }, false, ['deriveBits']
        );
        const bits = await global.crypto.subtle.deriveBits(
          { name: 'PBKDF2', salt: saltBytes, iterations: iterations, hash: 'SHA-256' },
          keyMaterial,
          dkLen * 8
        );
        return new Uint8Array(bits);
      } catch {
        // Fall through to pure-JS PBKDF2
      }
    }

    // Zero-allocation pure-JS PBKDF2-HMAC-SHA256 with precomputed HMAC midstates (fast on file://)
    const k = pwBytes.length > 64 ? sha256(pwBytes) : pwBytes;
    const ipadBlk = new Uint8Array(64);
    const opadBlk = new Uint8Array(64);
    for (let i = 0; i < 64; i++) {
      const kb = i < k.length ? k[i] : 0;
      ipadBlk[i] = kb ^ 0x36;
      opadBlk[i] = kb ^ 0x5c;
    }
    const ipadMid = new Uint32Array(H256_INIT);
    sha256Compress(ipadMid, ipadBlk, 0);
    const opadMid = new Uint32Array(H256_INIT);
    sha256Compress(opadMid, opadBlk, 0);

    const blk96 = new Uint8Array(64);
    blk96[32] = 0x80;
    blk96[62] = 0x03; // (64 + 32) * 8 = 768 = 0x0300
    blk96[63] = 0x00;

    const st = new Uint32Array(8);
    const blocks = Math.ceil(dkLen / 32);
    const out = new Uint8Array(blocks * 32);
    const saltPlusIdx = new Uint8Array(saltBytes.length + 4);
    saltPlusIdx.set(saltBytes, 0);
    const dv = new DataView(saltPlusIdx.buffer);

    for (let b = 1; b <= blocks; b++) {
      dv.setUint32(saltBytes.length, b, false);
      let u = hmacSha256(pwBytes, saltPlusIdx);
      const t = new Uint8Array(u);
      blk96.set(u, 0);

      for (let i = 1; i < iterations; i++) {
        // Inner: SHA256(ipad || u)
        st.set(ipadMid);
        sha256Compress(st, blk96, 0);
        for (let j = 0; j < 8; j++) {
          const v = st[j];
          blk96[j * 4]     = (v >>> 24) & 0xff;
          blk96[j * 4 + 1] = (v >>> 16) & 0xff;
          blk96[j * 4 + 2] = (v >>> 8) & 0xff;
          blk96[j * 4 + 3] = v & 0xff;
        }
        // Outer: SHA256(opad || innerHash)
        st.set(opadMid);
        sha256Compress(st, blk96, 0);
        for (let j = 0; j < 8; j++) {
          const v = st[j];
          const off = j * 4;
          const b0 = (v >>> 24) & 0xff;
          const b1 = (v >>> 16) & 0xff;
          const b2 = (v >>> 8) & 0xff;
          const b3 = v & 0xff;
          blk96[off]     = b0;
          blk96[off + 1] = b1;
          blk96[off + 2] = b2;
          blk96[off + 3] = b3;
          t[off]     ^= b0;
          t[off + 1] ^= b1;
          t[off + 2] ^= b2;
          t[off + 3] ^= b3;
        }
      }
      out.set(t, (b - 1) * 32);
    }
    return out.subarray(0, dkLen);
  }

  // ---------- AES-256-CBC (Pure JS) ----------
  const SBOX = new Uint8Array([
    0x63,0x7c,0x77,0x7b,0xf2,0x6b,0x6f,0xc5,0x30,0x01,0x67,0x2b,0xfe,0xd7,0xab,0x76,
    0xca,0x82,0xc9,0x7d,0xfa,0x59,0x47,0xf0,0xad,0xd4,0xa2,0xaf,0x9c,0xa4,0x72,0xc0,
    0xb7,0xfd,0x93,0x26,0x36,0x3f,0xf7,0xcc,0x34,0xa5,0xe5,0xf1,0x71,0xd8,0x31,0x15,
    0x04,0xc7,0x23,0xc3,0x18,0x96,0x05,0x9a,0x07,0x12,0x80,0xe2,0xeb,0x27,0xb2,0x75,
    0x09,0x83,0x2c,0x1a,0x1b,0x6e,0x5a,0xa0,0x52,0x3b,0xd6,0xb3,0x29,0xe3,0x2f,0x84,
    0x53,0xd1,0x00,0xed,0x20,0xfc,0xb1,0x5b,0x6a,0xcb,0xbe,0x39,0x4a,0x4c,0x58,0xcf,
    0xd0,0xef,0xaa,0xfb,0x43,0x4d,0x33,0x85,0x45,0xf9,0x02,0x7f,0x50,0x3c,0x9f,0xa8,
    0x51,0xa3,0x40,0x8f,0x92,0x9d,0x38,0xf5,0xbc,0xb6,0xda,0x21,0x10,0xff,0xf3,0xd2,
    0xcd,0x0c,0x13,0xec,0x5f,0x97,0x44,0x17,0xc4,0xa7,0x7e,0x3d,0x64,0x5d,0x19,0x73,
    0x60,0x81,0x4f,0xdc,0x22,0x2a,0x90,0x88,0x46,0xee,0xb8,0x14,0xde,0x5e,0x0b,0xdb,
    0xe0,0x32,0x3a,0x0a,0x49,0x06,0x24,0x5c,0xc2,0xd3,0xac,0x62,0x91,0x95,0xe4,0x79,
    0xe7,0xc8,0x37,0x6d,0x8d,0xd5,0x4e,0xa9,0x6c,0x56,0xf4,0xea,0x65,0x7a,0xae,0x08,
    0xba,0x78,0x25,0x2e,0x1c,0xa6,0xb4,0xc6,0xe8,0xdd,0x74,0x1f,0x4b,0xbd,0x8b,0x8a,
    0x70,0x3e,0xb5,0x66,0x48,0x03,0xf6,0x0e,0x61,0x35,0x57,0xb9,0x86,0xc1,0x1d,0x9e,
    0xe1,0xf8,0x98,0x11,0x69,0xd9,0x8e,0x94,0x9b,0x1e,0x87,0xe9,0xce,0x55,0x28,0xdf,
    0x8c,0xa1,0x89,0x0d,0xbf,0xe6,0x42,0x68,0x41,0x99,0x2d,0x0f,0xb0,0x54,0xbb,0x16
  ]);

  const INV_SBOX = new Uint8Array(256);
  for (let i = 0; i < 256; i++) INV_SBOX[SBOX[i]] = i;

  const RCON = new Uint8Array([0x00, 0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36]);

  function xtime(x) {
    return ((x << 1) ^ ((x & 0x80) ? 0x1b : 0)) & 0xff;
  }

  function gfMul(a, b) {
    let res = 0;
    for (let i = 0; i < 8; i++) {
      if (b & 1) res ^= a;
      a = xtime(a);
      b >>>= 1;
    }
    return res;
  }

  function expandAes256Key(key32) {
    // 60 32-bit words (240 bytes) for 14 rounds
    const w = new Uint8Array(240);
    w.set(key32, 0);
    let rconIdx = 1;
    for (let i = 32; i < 240; i += 4) {
      let t0 = w[i - 4], t1 = w[i - 3], t2 = w[i - 2], t3 = w[i - 1];
      if (i % 32 === 0) {
        const tmp = t0;
        t0 = SBOX[t1] ^ RCON[rconIdx++];
        t1 = SBOX[t2];
        t2 = SBOX[t3];
        t3 = SBOX[tmp];
      } else if (i % 32 === 16) {
        t0 = SBOX[t0]; t1 = SBOX[t1]; t2 = SBOX[t2]; t3 = SBOX[t3];
      }
      w[i]     = w[i - 32] ^ t0;
      w[i + 1] = w[i - 31] ^ t1;
      w[i + 2] = w[i - 30] ^ t2;
      w[i + 3] = w[i - 29] ^ t3;
    }
    return w;
  }

  function aes256EncryptBlock(block, rk) {
    const s = new Uint8Array(block);
    for (let i = 0; i < 16; i++) s[i] ^= rk[i];

    for (let round = 1; round <= 14; round++) {
      // SubBytes
      for (let i = 0; i < 16; i++) s[i] = SBOX[s[i]];
      // ShiftRows
      let tmp = s[1]; s[1] = s[5]; s[5] = s[9]; s[9] = s[13]; s[13] = tmp;
      tmp = s[2]; s[2] = s[10]; s[10] = tmp;
      tmp = s[6]; s[6] = s[14]; s[14] = tmp;
      tmp = s[15]; s[15] = s[11]; s[11] = s[7]; s[7] = s[3]; s[3] = tmp;

      // MixColumns (except final round)
      if (round < 14) {
        for (let c = 0; c < 16; c += 4) {
          const a0 = s[c], a1 = s[c + 1], a2 = s[c + 2], a3 = s[c + 3];
          s[c]     = xtime(a0) ^ (xtime(a1) ^ a1) ^ a2 ^ a3;
          s[c + 1] = a0 ^ xtime(a1) ^ (xtime(a2) ^ a2) ^ a3;
          s[c + 2] = a0 ^ a1 ^ xtime(a2) ^ (xtime(a3) ^ a3);
          s[c + 3] = (xtime(a0) ^ a0) ^ a1 ^ a2 ^ xtime(a3);
        }
      }

      const off = round * 16;
      for (let i = 0; i < 16; i++) s[i] ^= rk[off + i];
    }
    return s;
  }

  function aes256DecryptBlock(block, rk) {
    const s = new Uint8Array(block);
    const off14 = 14 * 16;
    for (let i = 0; i < 16; i++) s[i] ^= rk[off14 + i];

    for (let round = 13; round >= 0; round--) {
      // InvShiftRows
      let tmp = s[13]; s[13] = s[9]; s[9] = s[5]; s[5] = s[1]; s[1] = tmp;
      tmp = s[2]; s[2] = s[10]; s[10] = tmp;
      tmp = s[6]; s[6] = s[14]; s[14] = tmp;
      tmp = s[3]; s[3] = s[7]; s[7] = s[11]; s[11] = s[15]; s[15] = tmp;

      // InvSubBytes
      for (let i = 0; i < 16; i++) s[i] = INV_SBOX[s[i]];

      // AddRoundKey
      const off = round * 16;
      for (let i = 0; i < 16; i++) s[i] ^= rk[off + i];

      // InvMixColumns (all rounds > 0)
      if (round > 0) {
        for (let c = 0; c < 16; c += 4) {
          const a0 = s[c], a1 = s[c + 1], a2 = s[c + 2], a3 = s[c + 3];
          s[c]     = gfMul(a0, 14) ^ gfMul(a1, 11) ^ gfMul(a2, 13) ^ gfMul(a3, 9);
          s[c + 1] = gfMul(a0, 9)  ^ gfMul(a1, 14) ^ gfMul(a2, 11) ^ gfMul(a3, 13);
          s[c + 2] = gfMul(a0, 13) ^ gfMul(a1, 9)  ^ gfMul(a2, 14) ^ gfMul(a3, 11);
          s[c + 3] = gfMul(a0, 11) ^ gfMul(a1, 13) ^ gfMul(a2, 9)  ^ gfMul(a3, 14);
        }
      }
    }
    return s;
  }

  function aes256CbcEncrypt(key32, iv16, plainBytes) {
    const padLen = 16 - (plainBytes.length % 16);
    const padded = new Uint8Array(plainBytes.length + padLen);
    padded.set(plainBytes, 0);
    padded.fill(padLen, plainBytes.length);

    const rk = expandAes256Key(key32);
    const out = new Uint8Array(padded.length);
    let prev = iv16;
    const xored = new Uint8Array(16);

    for (let off = 0; off < padded.length; off += 16) {
      for (let i = 0; i < 16; i++) xored[i] = padded[off + i] ^ prev[i];
      const enc = aes256EncryptBlock(xored, rk);
      out.set(enc, off);
      prev = enc;
    }
    return out;
  }

  function aes256CbcDecrypt(key32, iv16, cipherBytes) {
    if (cipherBytes.length === 0 || cipherBytes.length % 16 !== 0) {
      throw new Error('Invalid ciphertext length');
    }
    const rk = expandAes256Key(key32);
    const out = new Uint8Array(cipherBytes.length);
    let prev = iv16;

    for (let off = 0; off < cipherBytes.length; off += 16) {
      const blk = cipherBytes.subarray(off, off + 16);
      const dec = aes256DecryptBlock(blk, rk);
      for (let i = 0; i < 16; i++) out[off + i] = dec[i] ^ prev[i];
      prev = blk;
    }

    const padLen = out[out.length - 1];
    if (padLen < 1 || padLen > 16) {
      throw new Error('Invalid PKCS7 padding');
    }
    for (let i = out.length - padLen; i < out.length; i++) {
      if (out[i] !== padLen) throw new Error('Invalid PKCS7 padding byte');
    }
    return out.subarray(0, out.length - padLen);
  }

  // ---------- High-Level Authenticated Encryption ----------
  function encryptEnvelope(keyMaterial64, plainBytes, aadString) {
    const encKey = keyMaterial64.subarray(0, 32);
    const macKey = keyMaterial64.subarray(32, 64);
    const iv = getRandomBytes(16);
    const ct = aes256CbcEncrypt(encKey, iv, plainBytes);
    const aadBytes = textEncoder.encode(aadString);
    const mac = hmacSha256(macKey, concatBytes(aadBytes, iv, ct));
    return {
      iv: bytesToBase64(iv),
      ct: bytesToBase64(ct),
      mac: bytesToBase64(mac)
    };
  }

  function decryptEnvelope(keyMaterial64, envelope, aadString) {
    const encKey = keyMaterial64.subarray(0, 32);
    const macKey = keyMaterial64.subarray(32, 64);
    const iv = base64ToBytes(envelope.iv);
    const ct = base64ToBytes(envelope.ct);
    const mac = base64ToBytes(envelope.mac);
    const aadBytes = textEncoder.encode(aadString);
    const expectedMac = hmacSha256(macKey, concatBytes(aadBytes, iv, ct));
    if (!constantTimeEqual(mac, expectedMac)) {
      throw new Error('AUTH_FAILED_OR_TAMPERED');
    }
    return aes256CbcDecrypt(encKey, iv, ct);
  }

  // ---------- User Directory & Brute-Force Protection ----------
  function getUserDirectory() {
    try {
      const overrideRaw = global.localStorage.getItem(USERS_OVERRIDE_KEY);
      if (overrideRaw) {
        const parsed = JSON.parse(overrideRaw);
        if (parsed && Array.isArray(parsed.users)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return global.M2_AUTH_USERS || { version: 1, updatedAt: '', users: [] };
  }

  function hasLocalUserOverride() {
    try {
      return Boolean(global.localStorage.getItem(USERS_OVERRIDE_KEY));
    } catch {
      return false;
    }
  }

  function saveLocalUserOverride(directory) {
    directory.updatedAt = new Date().toISOString();
    global.localStorage.setItem(USERS_OVERRIDE_KEY, JSON.stringify(directory));
  }

  function clearLocalUserOverride() {
    global.localStorage.removeItem(USERS_OVERRIDE_KEY);
  }

  function getFailState() {
    try {
      const raw = global.sessionStorage.getItem(FAIL_STATE_KEY);
      return raw ? JSON.parse(raw) : { count: 0, lockedUntil: 0 };
    } catch {
      return { count: 0, lockedUntil: 0 };
    }
  }

  function setFailState(st) {
    try {
      global.sessionStorage.setItem(FAIL_STATE_KEY, JSON.stringify(st));
    } catch {
      // Ignore
    }
  }

  function getLockoutRemainingMs() {
    const st = getFailState();
    return Math.max(0, (st.lockedUntil || 0) - Date.now());
  }

  function isEn() {
    return !!(global.M2_I18N && global.M2_I18N.getLang() === 'en');
  }

  // ---------- Session & Login Flow ----------
  async function unlockWithCredentials(username, password) {
    const remaining = getLockoutRemainingMs();
    if (remaining > 0) {
      const secs = Math.ceil(remaining / 1000);
      throw new Error(isEn()
        ? `Too many login attempts. Please wait ${secs} seconds.`
        : `登入嘗試過多，請等待 ${secs} 秒後再試。`);
    }

    const uname = String(username || '').trim().toLowerCase();
    const pw = String(password || '');
    if (!uname || !pw) {
      throw new Error(isEn()
        ? 'Please enter both username and password.'
        : '請輸入登入帳號與密碼。');
    }

    const dir = getUserDirectory();
    const user = (dir.users || []).find(u => String(u.username || '').toLowerCase() === uname);
    const vaultEnc = global.M2_ENCRYPTED_VAULT;

    if (!vaultEnc || !vaultEnc.ct) {
      throw new Error(isEn()
        ? 'Encrypted course vault is not loaded. Verify data/vault.enc.js.'
        : '系統密文封包尚未載入，請確認 data/vault.enc.js 檔案存在。');
    }

    if (!user || user.enabled === false) {
      recordFailedAttempt();
      if (user && user.enabled === false) {
        throw new Error(isEn()
          ? 'This account has been disabled. Please contact your teacher.'
          : '此帳號已被管理員停用，請聯絡老師。');
      }
      throw new Error(isEn()
        ? 'Invalid username or password.'
        : '帳號或密碼錯誤。');
    }

    try {
      const salt = base64ToBytes(user.salt);
      const iterations = Number(user.iterations) || 60000;
      const kek = await pbkdf2Sha256(pw, salt, iterations, 64);
      const mvk = decryptEnvelope(kek, user.wrappedKey, `M2_USER_KEY_V1:${uname}`);
      if (mvk.length !== 64) throw new Error('Invalid MVK length');

      const vaultBytes = decryptEnvelope(mvk, vaultEnc, vaultEnc.aad || VAULT_AAD);
      const vaultJson = textDecoder.decode(vaultBytes);
      const vaultData = JSON.parse(vaultJson);

      setFailState({ count: 0, lockedUntil: 0 });
      const sessionUser = {
        username: user.username,
        displayName: user.displayName || user.username,
        role: user.role === 'admin' ? 'admin' : 'student'
      };

      // Cache MVK only in tab sessionStorage so page refresh stays unlocked until tab closes or logout
      try {
        global.sessionStorage.setItem(SESSION_KEY, JSON.stringify({
          mvk: bytesToBase64(mvk),
          user: sessionUser,
          unlockedAt: Date.now()
        }));
      } catch {
        // Ignore sessionStorage restrictions
      }

      return { vaultData, sessionUser, mvk };
    } catch {
      recordFailedAttempt();
      throw new Error(isEn()
        ? 'Invalid username or password; unable to decrypt course vault.'
        : '帳號或密碼錯誤，無法解密課程資料。');
    }
  }

  function recordFailedAttempt() {
    const st = getFailState();
    const count = (st.count || 0) + 1;
    let lockedUntil = 0;
    if (count >= 5) {
      lockedUntil = Date.now() + 30000;
    }
    setFailState({ count, lockedUntil });
  }

  function restoreSessionIfUnlocked() {
    try {
      const raw = global.sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      const vaultEnc = global.M2_ENCRYPTED_VAULT;
      if (!parsed || !parsed.mvk || !parsed.user || !vaultEnc) return null;

      // Verify user still exists & enabled
      const dir = getUserDirectory();
      const user = (dir.users || []).find(
        u => String(u.username || '').toLowerCase() === String(parsed.user.username || '').toLowerCase()
      );
      if (!user || user.enabled === false) {
        clearSession();
        return null;
      }

      const mvk = base64ToBytes(parsed.mvk);
      const vaultBytes = decryptEnvelope(mvk, vaultEnc, vaultEnc.aad || VAULT_AAD);
      const vaultData = JSON.parse(textDecoder.decode(vaultBytes));
      return {
        vaultData,
        sessionUser: {
          username: user.username,
          displayName: user.displayName || user.username,
          role: user.role === 'admin' ? 'admin' : 'student'
        },
        mvk
      };
    } catch {
      clearSession();
      return null;
    }
  }

  function clearSession() {
    try {
      global.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore
    }
  }

  // ---------- Admin Credential Provisioning ----------
  async function createWrappedUserRecord(mvk64, username, displayName, role, password, enabled = true) {
    const uname = String(username || '').trim().toLowerCase();
    if (!/^[a-z0-9_.-]{3,32}$/.test(uname)) {
      throw new Error(isEn()
        ? 'Username must be 3–32 lowercase letters, digits, or . _ - characters.'
        : '帳號名稱須為 3–32 位小寫英文、數字或 . _ - 符號。');
    }
    if (String(password || '').length < 6) {
      throw new Error(isEn()
        ? 'Password must be at least 6 characters long.'
        : '密碼長度最少需 6 個字元。');
    }
    const salt = getRandomBytes(16);
    const iterations = 60000;
    const kek = await pbkdf2Sha256(password, salt, iterations, 64);
    const wrappedKey = encryptEnvelope(kek, mvk64, `M2_USER_KEY_V1:${uname}`);
    return {
      username: uname,
      displayName: String(displayName || uname).trim(),
      role: role === 'admin' ? 'admin' : 'student',
      enabled: enabled !== false,
      salt: bytesToBase64(salt),
      iterations,
      wrappedKey
    };
  }

  function serializeAuthUsersJs(directory) {
    const cleanDir = {
      version: 1,
      updatedAt: directory.updatedAt || new Date().toISOString(),
      users: directory.users
    };
    return `// Auto-generated encrypted user key directory (ZERO plaintext passwords or course keys)\nwindow.M2_AUTH_USERS = ${JSON.stringify(cleanDir, null, 2)};\n`;
  }

  // ---------- Assessment Info Envelope & Override Helpers ----------
  function saveLocalAssessmentOverride(dataObj) {
    global.localStorage.setItem(ASSESSMENT_OVERRIDE_KEY, JSON.stringify(dataObj));
  }

  function loadLocalAssessmentOverride() {
    try {
      const raw = global.localStorage.getItem(ASSESSMENT_OVERRIDE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && Array.isArray(parsed.rows) ? parsed : null;
    } catch {
      return null;
    }
  }

  function clearLocalAssessmentOverride() {
    global.localStorage.removeItem(ASSESSMENT_OVERRIDE_KEY);
  }

  function hasLocalAssessmentOverride() {
    return !!loadLocalAssessmentOverride();
  }

  function decryptAssessmentPayload(mvk64, encBundle) {
    const src = encBundle || global.M2_ENCRYPTED_ASSESSMENT;
    if (!src || !src.ct || !mvk64) return null;
    try {
      const plainBytes = decryptEnvelope(mvk64, src, src.aad || ASSESSMENT_AAD);
      return JSON.parse(textDecoder.decode(plainBytes));
    } catch {
      return null;
    }
  }

  function encryptAssessmentPayload(mvk64, dataObj) {
    const plainBytes = textEncoder.encode(JSON.stringify(dataObj));
    const env = encryptEnvelope(mvk64, plainBytes, ASSESSMENT_AAD);
    return {
      version: 1,
      cipher: 'AES-256-CBC+HMAC-SHA256',
      aad: ASSESSMENT_AAD,
      iv: env.iv,
      ct: env.ct,
      mac: env.mac
    };
  }

  function serializeAssessmentJs(encObj) {
    return `// AES-256 Encrypted Assessment Schedule & Syllabus (Zero plaintext content)\nwindow.M2_ENCRYPTED_ASSESSMENT = ${JSON.stringify(encObj, null, 2)};\n`;
  }

  async function fetchFreshEncryptedAssessment(mvk64) {
    if (!mvk64 || (global.location && global.location.protocol === 'file:')) return null;
    try {
      const resp = await fetch(`data/assessment_info.enc.js?t=${Date.now()}`, { cache: 'no-store' });
      if (!resp.ok) return null;
      const text = await resp.text();
      const idx = text.indexOf('{');
      const end = text.lastIndexOf('}');
      if (idx < 0 || end <= idx) return null;
      const parsedEnv = JSON.parse(text.slice(idx, end + 1));
      const data = decryptAssessmentPayload(mvk64, parsedEnv);
      if (data) global.M2_ENCRYPTED_ASSESSMENT = parsedEnv;
      return data;
    } catch {
      return null;
    }
  }

  global.M2Auth = {
    sha256,
    hmacSha256,
    pbkdf2Sha256,
    aes256CbcEncrypt,
    aes256CbcDecrypt,
    encryptEnvelope,
    decryptEnvelope,
    bytesToBase64,
    base64ToBytes,
    unlockWithCredentials,
    restoreSessionIfUnlocked,
    clearSession,
    getUserDirectory,
    saveLocalUserOverride,
    clearLocalUserOverride,
    hasLocalUserOverride,
    createWrappedUserRecord,
    serializeAuthUsersJs,
    decryptAssessmentPayload,
    encryptAssessmentPayload,
    serializeAssessmentJs,
    saveLocalAssessmentOverride,
    loadLocalAssessmentOverride,
    clearLocalAssessmentOverride,
    hasLocalAssessmentOverride,
    fetchFreshEncryptedAssessment,
    getLockoutRemainingMs
  };
})(window);
