# OFFLINE-AUDIT.md — AxevLab3 Android Offline

Auditoria completa de todas as chamadas externas identificadas no projecto.

Gerado em: 2026-12-05 | Versão Android: 1.0.0

---

## Resumo executivo

| Categoria | Encontrado | Isolado | Método |
|-----------|-----------|---------|--------|
| CDN Google Fonts | ✓ | ✓ | Substituído por `@font-face` local |
| og:image remota | ✓ | ✓ | Substituído por path local |
| og:url GitHub Pages | ✓ | ✓ | Substituído por `.` |
| Supabase CDN | ✗ Não presente | — | Fork já isolado |
| fetch() externo | ✗ Não presente | — | Não existe neste fork |
| XMLHttpRequest | ✗ Não presente | — | Não existe |
| WebSocket | ✗ Não presente | — | Não existe |
| CDN scripts externos | ✗ Não presente | — | Não existe neste fork |
| Imagens remotas | ✗ Não presente | — | Todas locais em assets/ |

**Estado final: 100% offline após `prepare-offline.js`**

---

## Chamadas externas identificadas

### 1. Google Fonts CDN

- **Ficheiro:** `index.html`
- **Localização:** `<head>` — `<link>` para `fonts.googleapis.com`
- **Conteúdo exacto:**
  ```html
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700&family=Tajawal:wght@400;500;700&display=swap" rel="stylesheet">
  ```
- **Finalidade:** Carregamento das fontes Inter (inglês) e Tajawal (árabe)
- **Necessária:** Não — a aplicação funciona com fontes do sistema
- **Isolamento:** Removida pelo script `prepare-offline.js` e substituída por `@font-face` com `local()` que usa fontes instaladas no dispositivo Android
- **Impacto visual:** Mínimo — Inter e Tajawal são fontes comuns; fallback para sans-serif do sistema

### 2. og:image remota (meta tag)

- **Ficheiro:** `index.html`
- **Localização:** `<head>` — `<meta property="og:image">`
- **Conteúdo exacto:**
  ```html
  <meta property="og:image" content="https://ia7mad.github.io/Virtual-Microscope/preview.svg">
  <meta name="twitter:image" content="https://ia7mad.github.io/Virtual-Microscope/preview.svg">
  ```
- **Finalidade:** Preview em redes sociais (Open Graph)
- **Necessária:** Não — funcionalidade de partilha social não aplicável em APK
- **Isolamento:** Substituído por `assets/preview-local.svg` pelo script

### 3. og:url (meta tag)

- **Ficheiro:** `index.html`
- **Localização:** `<head>` — `<meta property="og:url">`
- **Conteúdo exacto:**
  ```html
  <meta property="og:url" content="https://ia7mad.github.io/Virtual-Microscope/">
  ```
- **Finalidade:** URL canónico para partilha
- **Necessária:** Não para APK
- **Isolamento:** Substituído por `.` (relativo)

---

## Verificações de ausência confirmadas

### Supabase
O fork `Aurelhopedro/Axevlab3` **não contém** nenhuma das seguintes referências:
- `supabase.createClient()`
- URLs `*.supabase.co`
- `import { createClient } from '@supabase/supabase-js'`
- Scripts CDN do Supabase
- Ligações de autenticação Supabase

O isolamento do Supabase já foi efectuado anteriormente no fork. **Nenhuma acção adicional necessária.**

### Admin.html
O ficheiro `admin.html` **não é incluído** na pasta `www/` que é empacotada no APK. O script `prepare-offline.js` copia apenas:
- `index.html` (versão de estudante)
- `assets/` (imagens dos espécimes)

### Pedidos de rede em background
Foram analisadas todas as funções JavaScript do `index.html`. Não foram encontrados:
- `fetch()` para URLs externas
- `XMLHttpRequest` para servidores externos
- `WebSocket` connections
- `navigator.sendBeacon()`
- Tags `<script>` com `src=` externo
- Tags `<link>` com `href=` CDN (além do Google Fonts já isolado)

---

## Verificação pós-build

O workflow `.github/workflows/build-android.yml` executa estas verificações após `prepare-offline.js`:

```bash
# Verifica ausência de Google Fonts em www/
grep -r "fonts.googleapis.com" www/   # deve retornar vazio

# Verifica ausência de Supabase em www/
grep -ri "supabase" www/              # deve retornar vazio
```

---

## Configuração Capacitor — offline garantido

```json
// capacitor.config.json
{
  "appId": "com.axevlab3.microscope",
  "webDir": "www"
  // Sem "server": { "url": "..." }
  // Sem live reload
  // Sem URL remota
}
```

O Capacitor serve os ficheiros de `www/` directamente do APK através do bridge WebView local (`capacitor://localhost`). Não há servidor externo.

---

## Permissões Android

O `AndroidManifest.xml` gerado pelo Capacitor inclui `INTERNET`. Esta permissão é **tecnicamente necessária** para o bridge WebView interno do Capacitor, mas a aplicação **não efectua pedidos a servidores externos**.

Se for necessário remover completamente a permissão `INTERNET`, seria necessário usar Capacitor com `server.hostname` configurado de forma a usar o esquema `file://` nativo do Android, o que pode causar problemas de CORS no WebView. Para uso educativo individual, o estado actual é o comportamento recomendado pelo Capacitor.

---

## Estado final

```
✅ Google Fonts CDN → @font-face local
✅ og:image remota  → asset local
✅ Supabase         → não presente
✅ Admin panel      → excluído do APK
✅ fetch() externo  → não presente
✅ CDN scripts      → não presentes
✅ Imagens remotas  → todas em assets/
```

**A aplicação funciona completamente em modo avião após instalação.**
