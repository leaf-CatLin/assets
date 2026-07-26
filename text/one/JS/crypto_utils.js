/**
 * 加密工具 - AES-GCM 请求/响应参数加密（客户端）
 * 与 forum/api/crypto_utils.py 完全兼容
 *
 * 使用 Web Crypto API（window.crypto.subtle），无需第三方库
 *
 * 用法:
 *   // 加密请求参数
 *   const encData = await encryptRequest({ title: 'Hello', content: 'World' });
 *   fetch('/api/posts/create', {
 *     method: 'POST',
 *     headers: { 'Content-Type': 'application/json' },
 *     body: JSON.stringify({ encrypted: encData })
 *   });
 *
 *   // 解密响应
 *   const resp = await fetch('/api/...');
 *   const respData = await resp.json();
 *   if (respData.encrypted) {
 *     const decrypted = await decryptResponse(respData.encrypted);
 *   }
 */

const CRYPTO_SALT = new TextEncoder().encode('forum_key_v1');
const CRYPTO_ITERATIONS = 100000;
const CRYPTO_KEY_LENGTH = 256; // 位
const AUTH_SALT = '120615';    // 与 config.py 保持一致

/**
 * 从 AUTH_SALT 派生 AES-GCM 256 位密钥（PBKDF2）
 * 与 Python 端 _derive_key() 兼容
 */
async function _deriveKey() {
    const keyMaterial = await window.crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(AUTH_SALT),
        { name: 'PBKDF2' },
        false,
        ['deriveKey']
    );
    return window.crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt: CRYPTO_SALT,
            iterations: CRYPTO_ITERATIONS,
            hash: 'SHA-256',
        },
        keyMaterial,
        { name: 'AES-GCM', length: CRYPTO_KEY_LENGTH },
        false,
        ['encrypt', 'decrypt']
    );
}

/**
 * ArrayBuffer 转 Base64 字符串
 */
function _arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

/**
 * Base64 字符串转 ArrayBuffer
 */
function _base64ToArrayBuffer(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
}

/**
 * 加密字符串（内部）
 * 格式: base64(nonce(12B) + ciphertext_with_tag)
 * 与 Python _encrypt() 兼容
 */
async function _encrypt(plaintext) {
    const key = await _deriveKey();
    const nonce = window.crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(plaintext);
    const ciphertext = await window.crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: nonce },
        key,
        encoded
    );
    // 拼接 nonce + ciphertext
    const combined = new Uint8Array(nonce.length + new Uint8Array(ciphertext).length);
    combined.set(nonce, 0);
    combined.set(new Uint8Array(ciphertext), nonce.length);
    return _arrayBufferToBase64(combined.buffer);
}

/**
 * 解密字符串（内部）
 * 与 Python _decrypt() 兼容
 */
async function _decrypt(encrypted) {
    const key = await _deriveKey();
    const combined = new Uint8Array(_base64ToArrayBuffer(encrypted));
    if (combined.length < 13) {
        throw new Error('密文数据长度不足，格式无效');
    }
    const nonce = combined.slice(0, 12);
    const ciphertext = combined.slice(12);
    const decrypted = await window.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: nonce },
        key,
        ciphertext
    );
    return new TextDecoder().decode(decrypted);
}

/**
 * 加密请求参数（对象 → Base64 密文）
 * 与 Python encrypt_request() 兼容
 */
async function encryptRequest(data) {
    if (typeof data !== 'object' || data === null || Array.isArray(data)) {
        throw new Error('encryptRequest 要求对象类型');
    }
    const plaintext = JSON.stringify(data);
    return _encrypt(plaintext);
}

/**
 * 解密请求参数（Base64 密文 → 对象）
 * 与 Python decrypt_request() 兼容
 */
async function decryptRequest(encrypted) {
    if (typeof encrypted !== 'string' || !encrypted.trim()) {
        throw new Error('解密输入必须是非空字符串');
    }
    const plaintext = await _decrypt(encrypted);
    const data = JSON.parse(plaintext);
    if (typeof data !== 'object' || data === null || Array.isArray(data)) {
        throw new Error('解密后的数据不是对象类型');
    }
    return data;
}

/**
 * 加密响应数据
 * 与 Python encrypt_response() 兼容
 */
async function encryptResponse(data) {
    const plaintext = JSON.stringify(data);
    return _encrypt(plaintext);
}

/**
 * 解密响应数据
 * 与 Python decrypt_response() 兼容
 */
async function decryptResponse(encrypted) {
    if (typeof encrypted !== 'string' || !encrypted.trim()) {
        throw new Error('解密输入必须是非空字符串');
    }
    const plaintext = await _decrypt(encrypted);
    return JSON.parse(plaintext);
}

/**
 * 辅助: 发送加密请求并解密响应
 * 
 * @param {string} url - API 地址
 * @param {object} params - 请求参数（将自动加密）
 * @param {object} fetchOptions - 额外的 fetch 选项
 * @returns {Promise<object>} 解密后的响应数据
 */
async function encryptedRequest(url, params, fetchOptions = {}) {
    const encryptedData = await encryptRequest(params);
    const response = await fetch(url, {
        method: fetchOptions.method || 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...(fetchOptions.headers || {}),
        },
        body: JSON.stringify({ encrypted: encryptedData }),
        ...fetchOptions,
    });
    if (!response.ok) {
        throw new Error(`请求失败: ${response.status} ${response.statusText}`);
    }
    const responseData = await response.json();
    if (responseData.encrypted) {
        return decryptResponse(responseData.encrypted);
    }
    // 未加密的 fallback
    return responseData;
}
