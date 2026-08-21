const SECRET_SALT = "qr_menu_table_salt_2026";

/**
 * Generates a lightweight alphanumeric hash of a string.
 */
function djb2Hash(str: string): string {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) + str.charCodeAt(i);
  }
  return (hash >>> 0).toString(36);
}

/**
 * Encrypts/obfuscates a table number for a specific restaurant ID.
 * Returns a URL-safe hex string containing the table number and a checksum.
 */
export function encryptTableNumber(tableNum: number, restaurantId: string): string {
  if (!tableNum || isNaN(tableNum)) return "";
  
  // Format: tableNum:hashOf(tableNum + restaurantId + salt)
  const plainText = `${tableNum}:${djb2Hash(tableNum + ":" + restaurantId + ":" + SECRET_SALT)}`;
  
  // Obfuscate using XOR-based shift with characters from restaurantId
  let obfuscated = '';
  const key = restaurantId || "default";
  for (let i = 0; i < plainText.length; i++) {
    const charCode = plainText.charCodeAt(i);
    const keyChar = key.charCodeAt(i % key.length);
    obfuscated += String.fromCharCode(charCode ^ keyChar);
  }
  
  // Convert to hex
  let hex = '';
  for (let i = 0; i < obfuscated.length; i++) {
    hex += obfuscated.charCodeAt(i).toString(16).padStart(2, '0');
  }
  
  return hex;
}

/**
 * Decrypts and validates a cipher text back to a table number.
 * Returns the table number integer if verification succeeds, otherwise null.
 */
export function decryptTableNumber(cipherText: string, restaurantId: string): number | null {
  try {
    if (!cipherText) return null;
    
    // Hex decode
    let obfuscated = '';
    for (let i = 0; i < cipherText.length; i += 2) {
      const part = cipherText.substring(i, i + 2);
      obfuscated += String.fromCharCode(parseInt(part, 16));
    }
    
    // De-obfuscate using XOR
    let plainText = '';
    const key = restaurantId || "default";
    for (let i = 0; i < obfuscated.length; i++) {
      const charCode = obfuscated.charCodeAt(i);
      const keyChar = key.charCodeAt(i % key.length);
      plainText += String.fromCharCode(charCode ^ keyChar);
    }
    
    // Split table and hash
    const parts = plainText.split(':');
    if (parts.length !== 2) return null;
    
    const tableNumStr = parts[0];
    const hash = parts[1];
    const tableNum = parseInt(tableNumStr, 10);
    
    if (isNaN(tableNum)) return null;
    
    // Verify signature
    const expectedHash = djb2Hash(tableNum + ":" + restaurantId + ":" + SECRET_SALT);
    if (hash === expectedHash) {
      return tableNum;
    }
  } catch (e) {
    // Fail silently on invalid cipher text or hex string parsing
  }
  
  return null;
}
