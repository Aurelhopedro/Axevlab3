# ANDROID-BUILD.md — AxevLab3

Guia completo de build Android para o projecto AxevLab3 Virtual Microscope.

---

## Arquitectura offline

```
Repositório (GitHub)
│
├── index.html          ← Aplicação original (preservada)
├── assets/             ← Imagens dos espécimes (8 principais + 4 casos)
│   └── cases/
├── package.json        ← Capacitor 6.2.0
├── capacitor.config.json
├── scripts/
│   ├── prepare-offline.js  ← Gera www/ sem chamadas externas
│   └── offline-audit.js    ← Detecta referências de rede
│
└── www/                ← Gerado automaticamente (Capacitor webDir)
    ├── index.html      ← Versão offline (Google Fonts removido)
    └── assets/         ← Cópia local de todos os espécimes
        └── cases/
```

O APK final é gerado pelo workflow:

```
GitHub Actions
│
├── Checkout
├── Node.js 20
├── Java 17 (Temurin)
├── Android SDK 34
├── npm ci
├── Verificação de assets
├── offline-audit.js
├── prepare-offline.js  → www/
├── npx cap sync android → android/
├── gradlew assembleDebug → app-debug.apk
└── Upload: AxevLab3-Offline-Android (artifact)
```

---

## Versões fixadas

| Componente | Versão |
|-----------|--------|
| Node.js | 20 LTS |
| Java | 17 (Temurin) |
| Capacitor | 6.2.0 |
| @capacitor/android | 6.2.0 |
| @capacitor/core | 6.2.0 |
| @capacitor/cli | 6.2.0 |
| Android SDK | 34 |
| Android Build Tools | 34.0.0 |

---

## Como executar o build

### Via GitHub Actions (recomendado)

1. Aceder ao repositório no GitHub
2. Clicar em **Actions**
3. Seleccionar **Build Android APK — AxevLab3 Offline**
4. Clicar em **Run workflow** → **Run workflow**
5. Aguardar ≈15–25 minutos
6. Descarregar o artefacto **AxevLab3-Offline-Android**
7. Instalar `AxevLab3-debug.apk` no telefone Android

### Via linha de comandos (local)

Pré-requisitos:
- Node.js 20+
- Java 17+
- Android SDK com API 34
- ANDROID_HOME configurado

```bash
# Clonar o repositório
git clone https://github.com/Aurelhopedro/Axevlab3.git
cd Axevlab3

# Instalar dependências Capacitor
npm ci

# Preparar www/ offline
node scripts/prepare-offline.js

# Sincronizar com Android
npx cap sync android

# Compilar APK debug
cd android
./gradlew assembleDebug

# APK em:
# android/app/build/outputs/apk/debug/app-debug.apk
```

---

## Configuração offline verificada

### Sem chamadas externas
- Google Fonts CDN → `@font-face local()` (fontes do sistema)
- og:image remota → path local
- Supabase → não presente neste fork
- Admin panel → excluído do www/

### Capacitor serve localmente
O Capacitor usa o esquema `capacitor://localhost` para servir os ficheiros de `www/` directamente do APK. Nenhuma ligação de rede é estabelecida para carregar a aplicação.

### Funcionalidades preservadas
Todas as funcionalidades originais estão preservadas:
- Objectivas 10x, 40x, 100x
- Focagem macrométrica e micrométrica
- Regulação de iluminação
- Deslocação da lâmina por toque
- Identificação de estruturas (marcadores)
- Barra de escala
- Mini-mapa
- Sons (Web Audio API)
- Interface bilingue EN/AR
- Todos os 12 espécimes incluídos

---

## Ficheiros criados por este projecto

| Ficheiro | Descrição |
|---------|-----------|
| `package.json` | Configuração npm com Capacitor 6.2.0 |
| `capacitor.config.json` | Configuração Capacitor offline |
| `scripts/prepare-offline.js` | Gera www/ sem dependências externas |
| `scripts/offline-audit.js` | Auditoria de chamadas de rede |
| `.github/workflows/build-android.yml` | Workflow de build automático |
| `OFFLINE-AUDIT.md` | Relatório de auditoria offline |
| `LICENSE-AUDIT.md` | Relatório de licenças |
| `ANDROID-BUILD.md` | Este documento |

---

## Ficheiros modificados

| Ficheiro | Modificação |
|---------|-------------|
| `index.html` | **Não modificado no repositório.** A versão offline é gerada em `www/index.html` pelo script. O original é preservado. |

---

## Permissões Android

O APK solicita apenas:
- `INTERNET` — necessária para o bridge WebView interno do Capacitor (não para ligações externas)

Não solicita:
- `CAMERA`
- `RECORD_AUDIO`
- `ACCESS_FINE_LOCATION`
- `READ_EXTERNAL_STORAGE`
- `WRITE_EXTERNAL_STORAGE`

---

## Troubleshooting

### "Gradle build failed"
- Verificar que Java 17 está instalado
- Executar `./gradlew --version` para confirmar
- Verificar JAVA_HOME

### "cap sync failed"
- Confirmar que `www/index.html` existe (executar `prepare-offline.js` primeiro)
- Verificar que `capacitor.config.json` tem `"webDir": "www"`

### "Asset not found no APK"
- Confirmar que `assets/` está em `www/assets/` após `prepare-offline.js`
- Verificar que `npx cap sync android` foi executado depois do script

### "APK não instala no telefone"
- Activar "Fontes desconhecidas" / "Instalar aplicações desconhecidas" nas definições Android
- O APK é uma build debug — normal para uso pessoal

---

## Localização do APK final

Após build no GitHub Actions:
- Secção **Artifacts** do workflow run
- Nome: **AxevLab3-Offline-Android**
- Ficheiro: `AxevLab3-debug.apk`
- Retenção: 30 dias
