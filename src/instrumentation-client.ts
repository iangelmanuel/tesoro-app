import { config } from "zod"

// Corre en el navegador antes de que la app sea interactiva (convención de
// Next). Zod 4 prueba `new Function` para compilar sus validadores; con la CSP
// sin 'unsafe-eval' (SPEC 58) esa prueba falla y el navegador la reporta como
// violación aunque Zod la atrape. jitless evita la prueba: valida igual, solo
// sin compilar.
config({ jitless: true })
