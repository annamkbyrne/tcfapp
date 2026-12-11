# OWASP: password storage (for the Agent Console password)

Source: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html (read 2026-12-11)

## The recommendations, in OWASP's order

1. **Argon2id**: at minimum m = 19 MiB, t = 2, p = 1. Equivalent options: 46 MiB/t1, 12 MiB/t3, 9 MiB/t4, 7 MiB/t5.
2. **If Argon2id isn't available, scrypt**: N = 2^17 (128 MiB), r = 8 (1024 bytes), p = 1. Equivalent options: N = 2^16/p2, 2^15/p3, 2^14/p5, 2^13/p10.
3. bcrypt only for legacy systems: work factor ≥ 10, with a 72-byte input limit.
4. PBKDF2 only when FIPS-140 is required: HMAC-SHA-256 with ≥ 600,000 iterations.
5. A pepper is optional defence in depth. It is stored apart from the hashes, in a secrets vault.

Never use fast hashes (SHA-256, MD5). Every password gets a unique random salt.

## Why Fanm uses scrypt

Node's built-in `crypto` has `scrypt` but not Argon2id, and Netlify Functions should avoid native add-ons. So we use **scrypt with N = 2^17, r = 8, p = 1**, exactly OWASP's first scrypt row. Note that Node's default `maxmem` is 32 MiB, so `maxmem` must be raised (to 256 MiB) for N = 2^17 to run.

## Other points from the cheat sheet

- **Work factor:** "calculating a hash should take less than one second". Too high a factor lets an attacker cause a DoS with login attempts, so put a rate limit and lockout in front of login.
- **Store the parameters with the hash** (a PHC-style string) so the work factor can be raised later and re-hashed on the next login.
- It's fine to say publicly which algorithm is used.
- Accept the full Unicode range and don't reduce entropy before hashing.

## Fanm specifics

- The Console has one admin password. Its scrypt hash (not the password) is `CONSOLE_PASSWORD_HASH`, a Functions-scoped env var.
- Compare with `crypto.timingSafeEqual` (constant time).
- See `examples/01-scrypt-password/`.
