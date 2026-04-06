import CryptoJS from 'crypto-js';

/**
 * Builds a 2-leaf Merkle Tree from the given inputs and returns the Merkle Root.
 * @param rawText - The raw claim text (Leaf 1)
 * @param trustScore - The computed trust score
 * @param timestamp - The current timestamp
 * @returns The Merkle Root (Trust Trail ID)
 */
export function generateTrustTrailId(rawText: string, trustScore: number, timestamp: string): string {
  // Leaf 1: Hash of the raw text
  const leaf1 = CryptoJS.SHA256(rawText).toString(CryptoJS.enc.Hex);

  // Leaf 2: Hash of (Trust Score + Timestamp)
  const payload2 = `${trustScore}-${timestamp}`;
  const leaf2 = CryptoJS.SHA256(payload2).toString(CryptoJS.enc.Hex);

  // Root: Hash of (Leaf 1 + Leaf 2)
  const combined = leaf1 + leaf2;
  const root = CryptoJS.SHA256(combined).toString(CryptoJS.enc.Hex);

  return root;
}
