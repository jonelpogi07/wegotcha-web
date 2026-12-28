/** Refuses new passwords that are easy to guess. The server and the app follow the same rule.
 * Imports nothing: node --test runs it directly, and the phone app has the same file. */
const RUNS = ['01234567890', 'abcdefghijklmnopqrstuvwxyz', 'qwertyuiopasdfghjklzxcvbnm']
const COMMON = new Set(
  ('password passwd pssword pssw0rd passw0rd qwerty qwertyuiop asdf asdfgh asdfghjkl '
    + 'zxcvbn zxcvbnm qazwsx q2w3e4r a1b2c3d abc abcd abcde abcdef iloveyou iloveu loveyou admin administrator welcome letmein '
    + 'login user guest test testing hello monkey dragon football basketball sunshine princess superman batman secret master '
    + 'freedom whatever computer internet samsung facebook google gcash wegotcha gigcoin gigcoins philippines pilipinas pinoy '
    + 'pinay mahalkita mahalko mabuhay maganda gwapo pogi jollibee bamban tarlac manila barangay kanto raket').split(' '),
)

const plainText = (s: string) => s.replace(/[^\p{L}\p{Nd}]/gu, '')
const core = (s: string) => plainText(s).replace(/^\p{Nd}+|\p{Nd}+$/gu, '')

/** A short piece repeated, or a straight run along the digits, alphabet or keyboard. */
function patterned(s: string): boolean {
  if ([1, 2, 3, 4].some((size) => s.split('').every((c, i) => c === s[i % size]))) return true
  const reversed = [...s].reverse().join('')
  return RUNS.some((run) => run.includes(s) || run.includes(reversed))
}

export function tooEasy(password: string, personal: (string | null | undefined)[]): boolean {
  const lower = password.toLowerCase()
  const plain = plainText(lower)
  // Again without the symbols, so 12345678! is caught; under 6 left is too little to judge.
  if (patterned(lower) || (plain.length >= 6 && patterned(plain))) return true
  const word = core(lower)
  if (COMMON.has(word)) return true
  return personal.some((value) => {
    if (value == null) return false
    const own = value.toLowerCase().split('@')[0]
    const ownCore = core(own)
    const ownPlain = plainText(own) // for an email that is only numbers
    return (ownCore.length >= 3 && ownCore === word) || (ownPlain.length >= 3 && ownPlain === plain)
  })
}
